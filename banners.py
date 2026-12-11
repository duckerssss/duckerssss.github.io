#!/usr/bin/env python3
"""Render 1200x630 share banners (og/*.png) from data.js with headless Chromium.

Usage: python3 banners.py   (after build.py)
"""
import html, json, subprocess, tempfile
from pathlib import Path

ROOT = Path(__file__).parent
OG = ROOT / "og"
D = json.loads((ROOT / "data.js").read_text()[len("window.DATA="):].rstrip().rstrip(";"))
LC = {"Rust": "#dea584", "Slint": "#2379f4", "JavaScript": "#f1e05a", "Python": "#3572a5",
      "CSS": "#663399", "HTML": "#e34c26", "Shell": "#89e051"}
SITE = f"{D['user']}.github.io"

CSS = """
@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;700;800&display=swap');
*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:#f3f2ee;color:#121212;font-family:'Geist Mono',monospace;display:grid;grid-template-columns:1fr 380px;position:relative}
.l{padding:64px 0 56px 72px;display:flex;flex-direction:column}
.who{font-size:26px;color:#6d6c66}
h1{font-size:var(--fs,96px);line-height:1;letter-spacing:-.05em;margin:18px 0 0;font-weight:800;white-space:nowrap}
.cur{display:inline-block;width:.5em;height:.78em;background:#2340ff;margin-left:.06em;vertical-align:-.04em}
p{font-size:27px;line-height:1.45;color:#3d3c38;margin:26px 0 0;max-width:30ch}
.st{margin-top:auto;display:flex;gap:44px;font-size:19px;color:#6d6c66}
.st b{display:block;font-size:38px;color:#121212;letter-spacing:-.03em}
.bar{display:flex;height:12px;border-radius:99px;overflow:hidden;gap:3px;margin-top:26px;width:640px}
.r{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;border-left:2px solid #dad8d0}
.av{width:270px;height:270px;border-radius:50%;background:#fff6c9;border:3px solid #121212;display:grid;place-items:center;overflow:hidden}
.av img{width:250px;height:250px;margin-top:22px}
.url{font-size:22px;color:#2340ff;font-weight:500;text-align:center;line-height:1.4}
.wave{position:absolute;left:0;right:0;top:0;height:14px;color:#8296ff;font-size:14px;line-height:1;white-space:nowrap;overflow:hidden;letter-spacing:-1px}
"""


def wave():
    import math
    ch = "▁▂▃▄▅▆▇█"
    return "".join(ch[max(0, min(7, round((math.sin(i * .18) * .5 + math.sin(i * .05) * .5 + 1) * 3.5)))] for i in range(160))


def page(title, who, desc, stats, loc, url, fs=96):
    tot = sum(loc.values()) or 1
    bar = "".join(f'<i style="width:{v / tot * 100}%;background:{LC.get(k, "#999")}"></i>' for k, v in sorted(loc.items(), key=lambda x: -x[1]))
    st = "".join(f"<div><b>{html.escape(str(a))}</b>{html.escape(b)}</div>" for a, b in stats)
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="wave">{wave()}</div>
<div class="l"><div class="who">{html.escape(who)}</div><h1 style="--fs:{fs}px">{html.escape(title)}<span class="cur"></span></h1>
<p>{html.escape(desc)}</p><div class="bar">{bar}</div><div class="st">{st}</div></div>
<div class="r"><div class="av"><img src="{(OG / 'avatar.png').as_uri()}"></div><div class="url">{html.escape(url).replace("/", "<br>/", 1)}</div></div></body></html>"""


def shoot(doc, out):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(doc)
    subprocess.run(["chromium", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    "--virtual-time-budget=4000", "--window-size=1200,630", f"--screenshot={out}", Path(f.name).as_uri()],
                   check=True, capture_output=True)
    Path(f.name).unlink()


def desc(r):
    if r["desc"]:
        return r["desc"]
    for l in r["readme"].splitlines():
        if l.startswith("**EN:**"):
            return l[7:].strip().split(". ")[0] + "."
    return ""


def main():
    R = D["repos"]
    loc = {}
    for r in R:
        for k, v in r["loc"].items():
            loc[k] = loc.get(k, 0) + v
    shoot(page("duckers", f"github.com/{D['user']}", "Small, fast Linux desktop apps in Rust, and tools that keep your data on your own machine.",
               [(len(R), "repos"), (f"{sum(loc.values()):,}", "lines"), (sum(len(r['files']) for r in R), "files")], loc, SITE, 120), OG / "home.png")
    for r in R:
        n = sum(r["loc"].values())
        top = max(r["loc"], key=r["loc"].get)
        fs = 96 if len(r["name"]) <= 10 else 80
        shoot(page(r["name"], f"{D['user']} /", desc(r),
                   [(f"{n:,}", "lines"), (len(r["files"]), "files"), (top.lower(), "mostly"), (r["license"] or "-", "license")],
                   r["loc"], f"{SITE}/{r['name']}", fs), OG / f"{r['name']}.png")
    print("banners written to", OG)


if __name__ == "__main__":
    main()
