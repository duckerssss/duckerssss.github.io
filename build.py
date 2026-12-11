#!/usr/bin/env python3
"""Snapshot GitHub repos into data.js for the site.

Usage: python3 build.py
Needs: git, gh (logged in). Clones each repo into a temp folder, reads
metadata, file tree, line counts and symbols, and writes data.js.
Nothing in the clones is executed.
"""
import hashlib, json, re, subprocess, tempfile, tomllib
from pathlib import Path

USER = "duckerssss"
REPOS = ["ricepaper", "squadcall", "skolklient"]

# README sentences to drop or reword, keyed by sha256 of the sentence
# (whitespace collapsed), so the text itself never lands in this repo.
EDIT = {
    "9b9f105923b778293bff63245c89b77a858ee9d18bcaa63615f2fb85ade05a5b": "",
    "c9bca5be6c5ae22f5b8551b9416207faf2c81870abc91a884948ce6ba4369068":
        "It has avatars, speaking rings, mute and deafen, camera on/off with a "
        "preview, screen share, and remote video.",
}

# File doc lines to leave out, by sha256.
DROP_DOC = {
    "b48bac36822f52f1ba90d35c5014238fece28e08f6a4c2419779aacbed9a0bf0",
    "0b5776af302f5b6ac9665a724693311ab955fc313de363e1bb7d2a528d842688",
}

LANG = {".rs": "Rust", ".slint": "Slint", ".js": "JavaScript", ".py": "Python",
        ".css": "CSS", ".html": "HTML", ".sh": "Shell", ".md": "Markdown",
        ".toml": "TOML", ".conf": "Config", ".desktop": "Config"}
CODE = {"Rust", "Slint", "JavaScript", "Python", "CSS", "HTML", "Shell"}

SYM = {
    "Rust": re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|mod|type|const|impl)\s+(?:<[^>]*>\s*)?([A-Za-z_]\w*(?:::\w+)*)", re.M),
    "JavaScript": re.compile(r"^\s*export\s+(?:default\s+)?(?:async\s+)?(function|const|class|let)\s+([A-Za-z_$][\w$]*)", re.M),
    "Python": re.compile(r"^(def|class|async def)\s+([A-Za-z_]\w*)", re.M),
    "Slint": re.compile(r"^\s*(?:export\s+)?(component|struct|global|enum)\s+([A-Za-z_][\w-]*)", re.M),
}


def sh(*a, cwd=None):
    return subprocess.run(a, cwd=cwd, check=True, capture_output=True, text=True).stdout


def gh(path):
    return json.loads(sh("gh", "api", path))


def clean_readme(md):
    out = []
    for para in md.split("\n\n"):
        items = re.split(r"\n(?=\s*[-*] )", para)
        new_items = []
        changed = False
        for it in items:
            m = re.match(r"(\s*(?:[-*] )?)", it)
            lead, body = m.group(1), it[m.end():]
            sents = re.split(r"(?<=[.!?])\s+", " ".join(body.split()))
            kept = []
            for s in sents:
                h = hashlib.sha256(s.encode()).hexdigest()
                if h in EDIT:
                    changed = True
                    if EDIT[h]:
                        kept.append(EDIT[h])
                else:
                    kept.append(s)
            new_items.append(lead + " ".join(kept) if changed else it)
        out.append("\n".join(new_items))
    return "\n\n".join(out)


def doc_line(text, lang):
    lines = text.splitlines()
    if lang == "Rust":
        d = [l[3:].strip() for l in lines if l.startswith("//!")]
        return " ".join(d)[:200]
    if lang == "Python":
        m = re.match(r'\s*(?:#.*\n)*\s*[ru]?"""(.*?)(?:"""|\n)', text, re.S)
        return m.group(1).strip()[:200] if m else ""
    if lang in ("JavaScript", "CSS", "Slint"):
        for l in lines[:3]:
            l = l.strip()
            if l.startswith("//"):
                return l[2:].strip()[:200]
            if l.startswith("/*"):
                return l.strip("/* ").strip()[:200]
    return ""


def deps(root):
    out = []
    for f in root.rglob("Cargo.toml"):
        t = tomllib.loads(f.read_text())
        for k in ("dependencies",):
            for name, v in t.get(k, {}).items():
                ver = v if isinstance(v, str) else v.get("version", "git" if "git" in v else "workspace" if v.get("workspace") else "path" if "path" in v else "")
                out.append([name, str(ver).lstrip("="), "cargo", str(f.relative_to(root))])
        for name, v in t.get("workspace", {}).get("dependencies", {}).items():
            ver = v if isinstance(v, str) else v.get("version", "")
            out.append([name, str(ver), "cargo", str(f.relative_to(root))])
    f = root / "pyproject.toml"
    if f.exists():
        for d in tomllib.loads(f.read_text()).get("project", {}).get("dependencies", []):
            m = re.match(r"([\w.\-\[\]]+)\s*(.*)", d)
            out.append([m.group(1), m.group(2), "pip", "pyproject.toml"])
    seen, res = set(), []
    for d in out:
        if d[0] not in seen:
            seen.add(d[0]); res.append(d)
    return res


def repo(name, tmp):
    meta = gh(f"repos/{USER}/{name}")
    root = Path(tmp) / name
    sh("git", "clone", "-q", f"https://github.com/{USER}/{name}.git", str(root))
    branch = meta["default_branch"]
    files = []
    for p in sh("git", "ls-files", cwd=root).splitlines():
        fp = root / p
        lang = LANG.get(fp.suffix, "Text" if fp.suffix in ("", ".txt", ".lock") else "Other")
        size = fp.stat().st_size
        f = {"p": p, "s": size, "l": lang}
        try:
            text = fp.read_text()
            f["n"] = text.count("\n")
            if lang in SYM:
                f["y"] = [[k, v] for k, v in SYM[lang].findall(text)][:80]
            d = doc_line(text, lang)
            if d and hashlib.sha256(d.encode()).hexdigest() not in DROP_DOC:
                f["d"] = d
        except UnicodeDecodeError:
            f["b"] = 1
        files.append(f)
    loc = {}
    for f in files:
        if f["l"] in CODE:
            loc[f["l"]] = loc.get(f["l"], 0) + f.get("n", 0)
    log = sh("git", "log", "--format=%H%x1f%an%x1f%aI%x1f%s", cwd=root).splitlines()
    commits = [dict(zip("hadm", l.split("\x1f"))) for l in log]
    readme = ""
    for c in ("README.md", "readme.md"):
        if (root / c).exists():
            readme = clean_readme((root / c).read_text())
    rels = [{"name": r["name"], "tag": r["tag_name"], "date": r["published_at"], "pre": r["prerelease"],
             "url": r["html_url"], "body": r["body"] or "",
             "assets": [[a["name"], a["size"], a["browser_download_url"]] for a in r["assets"]]}
            for r in gh(f"repos/{USER}/{name}/releases")]
    return {
        "name": name, "desc": meta["description"] or "", "branch": branch,
        "license": (meta.get("license") or {}).get("spdx_id"), "created": meta["created_at"],
        "pushed": meta["pushed_at"], "stars": meta["stargazers_count"], "forks": meta["forks_count"],
        "issues": meta["open_issues_count"], "langs": gh(f"repos/{USER}/{name}/languages"),
        "loc": loc, "files": files, "commits": commits, "readme": readme, "releases": rels,
        "deps": deps(root),
    }


def main():
    with tempfile.TemporaryDirectory() as tmp:
        data = {"user": USER, "built": sh("date", "-u", "+%Y-%m-%dT%H:%M:%SZ").strip(),
                "repos": [repo(r, tmp) for r in REPOS]}
    js = "window.DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    Path(__file__).with_name("data.js").write_text(js)
    print(f"data.js: {len(js)//1024} KB, {sum(len(r['files']) for r in data['repos'])} files")


if __name__ == "__main__":
    main()
