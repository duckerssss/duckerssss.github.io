{
const D = window.DATA, U = D.user, B = document.body.dataset.base || '';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LC = { C: '#555555', Zig: '#ec915c', Go: '#00add8', TypeScript: '#3178c6', Swift: '#f05138', 'Objective-C': '#438eff', Makefile: '#427819', Rust: '#dea584', Slint: '#2379f4', JavaScript: '#f1e05a', Python: '#3572a5', CSS: '#663399', HTML: '#e34c26', Shell: '#89e051', Markdown: '#083fa1', TOML: '#9c4221', Config: '#8a8a8a', Text: '#9a9a9a', Other: '#9a9a9a' };
const num = n => Number(n).toLocaleString('en');
const kb = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const sum = a => a.reduce((x, y) => x + y, 0);
const plural = (n, w) => num(n) + ' ' + w + (n === 1 ? '' : 's');
const ago = iso => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'just now';
  const u = [[60, 'min'], [3600, 'h'], [86400, 'd'], [2592000, 'mo'], [31536000, 'y']];
  let k = 0; while (k < u.length - 1 && s >= u[k + 1][0]) k++;
  return Math.floor(s / u[k][0]) + ' ' + u[k][1] + ' ago';
};
const day = iso => new Date(iso).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 1400); };
const copy = t => navigator.clipboard.writeText(t).then(() => toast('copied'), () => toast('copy failed'));
const locOf = r => sum(Object.values(r.loc));

/* text scramble: letters resolve left to right */
const G = '!<>-_\\/[]{}=+*^?#01';
function scramble(el, dur = 650) {
  if (calm || !el) return;
  const txt = el.dataset.t || (el.dataset.t = el.textContent), n = txt.length, t0 = performance.now();
  cancelAnimationFrame(el._r);
  const f = t => {
    const p = Math.min(1, (t - t0) / dur), k = Math.floor(p * n);
    let o = txt.slice(0, k);
    for (let i = k; i < n; i++) o += txt[i] === ' ' ? ' ' : G[Math.random() * G.length | 0];
    el.textContent = o;
    if (p < 1) el._r = requestAnimationFrame(f);
  };
  el._r = requestAnimationFrame(f);
}

/* block-character wave under the top bar */
function wave() {
  const el = $('.wave'); if (!el) return;
  const ch = '▁▂▃▄▅▆▇█';
  let t = 0, w = 0;
  const size = () => { const m = document.createElement('span'); m.textContent = '█'.repeat(20); el.append(m); w = Math.ceil(el.clientWidth / (m.offsetWidth / 20)) + 2; m.remove(); };
  const draw = () => {
    let s = '';
    for (let i = 0; i < w; i++) { const v = Math.sin(i * .18 + t) * .5 + Math.sin(i * .05 - t * .6) * .5; s += ch[Math.max(0, Math.min(7, Math.round((v + 1) * 3.5)))]; }
    el.textContent = s;
  };
  const wro = new ResizeObserver(() => { size(); draw(); }); wro.observe(el);
  if (!calm) setInterval(() => { if (!document.hidden) { t += .22; draw(); } }, 90);
}

function topbar(active) {
  $('#top').innerHTML = `<div class="wrap"><a class="me" href="${B}./"><img src="${B}og/avatar.png" alt="" width="28" height="28"><span>duckers</span><i>/${esc(U)}</i></a>
  <nav>${D.repos.map(r => `<a href="${B}${esc(r.name)}/"${r.name === active ? ' aria-current="page"' : ''}>${esc(r.name)}</a>`).join('')}<a href="https://github.com/${esc(U)}">github ↗</a></nav></div><div class="wave" aria-hidden="true"></div>`;
  wave();
}

function blocks(loc, w = 28) {
  const t = locOf({ loc }) || 1; let used = 0;
  const e = Object.entries(loc).sort((a, b) => b[1] - a[1]);
  return e.map(([l, v], i) => { let n = i === e.length - 1 ? w - used : Math.round(v / t * w); n = Math.max(0, Math.min(n, w - used)); used += n; return `<span style="color:${LC[l] || '#999'}">${'█'.repeat(n)}</span>`; }).join('');
}

/* ───────── home ───────── */
function home() {
  topbar();
  const R = D.repos;
  const loc = sum(R.map(locOf)), files = sum(R.map(r => r.files.length)), commits = sum(R.map(r => r.commits.length));
  const last = R.map(r => r.pushed).sort().at(-1);
  const lang = {}; R.forEach(r => Object.entries(r.loc).forEach(([k, v]) => lang[k] = (lang[k] || 0) + v));
  const top = Object.entries(lang).sort((a, b) => b[1] - a[1])[0];
  $('#stats').innerHTML = [[R.length, 'repositories'], [num(loc), 'lines of code'], [num(files), 'files'], [Math.round(top[1] / loc * 100) + '%', top[0].toLowerCase()], [ago(last), 'last push']]
    .map(([b, s]) => `<div><b>${esc(b)}</b>${esc(s)}</div>`).join('');
  $('#list').innerHTML = R.map((r, i) => `<article class="row" style="animation-delay:${.15 + i * .09}s">
    <div><h2><span>→</span> <b class="nm">${esc(r.name)}</b></h2></div>
    <div><p class="d">${esc(r.desc || firstLine(r.readme))}</p><div class="blk" aria-label="language mix">${blocks(r.loc)}</div></div>
    <div class="m"><span><b>${num(locOf(r))}</b> lines · ${plural(r.files.length, 'file')}</span><span>${Object.keys(r.loc).sort((a, b) => r.loc[b] - r.loc[a]).slice(0, 3).map(esc).join(' · ').toLowerCase()}</span><span>${plural(r.commits.length, 'commit')} · ${esc(r.license || 'no license')}</span><span>updated ${ago(r.pushed)}</span></div>
    <a class="cover" href="${esc(r.name)}/" aria-label="Open ${esc(r.name)}"></a></article>`).join('');
  $$('.row').forEach(row => row.addEventListener('mouseenter', () => scramble($('.nm', row), 450)));
  $('#built').textContent = 'snapshot ' + day(D.built);
  scramble($('#name'), 900);
  typeTerm();
}
const firstLine = md => { const ls = md.split('\n').map(l => l.trim()); const en = ls.find(l => /^\*\*EN:\*\*/.test(l)); return (en || ls.find(l => l && !/^(#|```|>|\*\*|-|\|)/.test(l)) || '').replace(/^\*\*EN:\*\*\s*/, '').replace(/[*_`]/g, ''); };
function typeTerm() {
  const el = $('#cmd'); if (!el) return;
  const full = el.textContent; if (calm) return;
  el.textContent = ''; let i = 0;
  const step = () => { el.textContent = full.slice(0, ++i); if (i < full.length) setTimeout(step, 40 + Math.random() * 70); };
  setTimeout(step, 500);
}

/* ───────── repo page ───────── */
function repoPage(name) {
  const r = D.repos.find(x => x.name === name);
  topbar(name);
  document.title = name + ' · duckers';
  const fmap = new Map(r.files.map(f => [f.p, f]));
  const root = { nm: '', p: '', d: new Map(), f: [] };
  for (const f of r.files) {
    const parts = f.p.split('/'); let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (!cur.d.has(k)) cur.d.set(k, { nm: k, p: parts.slice(0, i + 1).join('/'), d: new Map(), f: [] });
      cur = cur.d.get(k);
    }
    cur.f.push(Object.assign({}, f, { nm: parts.at(-1) }));
  }
  const dirStat = n => { let l = 0, s = 0, c = n.f.length; n.f.forEach(f => { l += f.n || 0; s += f.s; }); n.d.forEach(d => { const x = dirStat(d); l += x.l; s += x.s; c += x.c; }); return n.st = { l, s, c }; };
  dirStat(root);
  const dirs = n => [...n.d.values()].sort((a, b) => a.nm.localeCompare(b.nm));
  const fls = n => [...n.f].sort((a, b) => a.nm.localeCompare(b.nm));
  const findDir = p => { if (!p) return root; let cur = root; for (const k of p.split('/')) { cur = cur.d.get(k); if (!cur) return null; } return cur; };
  const rawUrl = p => `https://raw.githubusercontent.com/${U}/${r.name}/${r.branch}/${p.split('/').map(encodeURIComponent).join('/')}`;
  const ghUrl = (p, kind = 'blob') => `https://github.com/${U}/${r.name}/${kind}/${r.branch}/${p}`;
  const open = new Set();
  const cache = new Map();
  const nsym = sum(r.files.map(f => (f.y || []).length));

  const tabs = [['code', 'code', ''], ['structure', 'structure', ''], ['commits', 'commits', r.commits.length], ['releases', 'releases', r.releases.length], ['deps', 'dependencies', r.deps.length]];
  $('#app').innerHTML = `<div class="wrap">
   <header class="rhead"><h1><a href="${B}./">${esc(U)}</a><span class="mut">/</span><span id="rn">${esc(r.name)}</span><span class="badge">public</span>${r.releases[0] ? `<span class="badge">${esc(r.releases[0].tag)}</span>` : ''}</h1>
   <p class="desc">${esc(r.desc || firstLine(r.readme))}</p>
   <nav class="tabs" aria-label="Repository">${tabs.map(([h, l, c]) => `<a href="#${h}" data-tab="${h}">${l}${c !== '' ? `<i>${c}</i>` : ''}</a>`).join('')}</nav></header>
   <div class="grid"><main id="view"></main><aside id="about"></aside></div></div>`;
  scramble($('#rn'), 700);

  /* about sidebar */
  const gb = r.langs, gt = sum(Object.values(gb)) || 1;
  $('#about').innerHTML = `<section><h3>about</h3><p>${esc(r.desc || firstLine(r.readme))}</p></section>
   <section><h3>languages</h3><div class="lbar">${Object.entries(gb).map(([l, v]) => `<i style="width:${v / gt * 100}%;background:${LC[l] || '#999'}" title="${esc(l)}"></i>`).join('')}</div>
   <div class="leg">${Object.entries(gb).map(([l, v]) => `<span style="--d:${LC[l] || '#999'}">${esc(l)} ${(v / gt * 100).toFixed(v / gt < .01 ? 1 : 0)}%</span>`).join('')}</div></section>
   <section><h3>numbers</h3><dl>
    <dt>lines of code</dt><dd>${num(locOf(r))}</dd><dt>files</dt><dd>${num(r.files.length)}</dd><dt>symbols</dt><dd>${num(nsym)}</dd>
    <dt>dependencies</dt><dd>${r.deps.length}</dd><dt>commits</dt><dd>${r.commits.length}</dd><dt>size</dt><dd>${kb(root.st.s)}</dd>
    <dt>stars · forks</dt><dd>${r.stars} · ${r.forks}</dd><dt>open issues</dt><dd>${r.issues}</dd></dl></section>
   <section><h3>meta</h3><dl><dt>license</dt><dd>${esc(r.license || 'none')}</dd><dt>branch</dt><dd>${esc(r.branch)}</dd><dt>created</dt><dd>${day(r.created)}</dd><dt>last push</dt><dd>${ago(r.pushed)}</dd></dl></section>
   <section><h3>links</h3><p><a href="https://github.com/${U}/${esc(r.name)}">github.com/${esc(U)}/${esc(r.name)} ↗</a></p><p><a href="https://github.com/${U}/${esc(r.name)}/issues">issues ↗</a></p></section>`;

  /* toolbar: branch, go to file, clone */
  const toolbar = () => `<div class="bar"><span class="btn" title="default branch">⎇ ${esc(r.branch)}</span>
   <div class="find"><input id="q" type="search" placeholder="go to file" autocomplete="off" aria-label="Go to file"><kbd>t</kbd><div class="pop" id="qp" hidden></div></div>
   <div class="clone"><button class="btn pri" id="cb" aria-expanded="false">clone ▾</button><div class="pop" id="cp" hidden>
    ${[['https', `https://github.com/${U}/${r.name}.git`], ['ssh', `git@github.com:${U}/${r.name}.git`], ['github cli', `gh repo clone ${U}/${r.name}`]].map(([l, v]) => `<label>${l}</label><div class="cp"><code>${esc(v)}</code><button class="btn" data-copy="${esc(v)}">copy</button></div>`).join('')}
    <label>archive</label><a class="btn" href="https://github.com/${U}/${esc(r.name)}/archive/refs/heads/${esc(r.branch)}.zip">download zip</a></div></div></div>`;

  function bindToolbar() {
    const q = $('#q'), qp = $('#qp'); let sel = 0, hits = [];
    const fuzzy = (s, p) => { let i = 0, sc = 0, out = '', last = -2; const lo = s.toLowerCase(); for (let j = 0; j < s.length; j++) { if (i < p.length && lo[j] === p[i]) { out += `<em>${esc(s[j])}</em>`; sc += j === last + 1 ? 3 : 1; last = j; i++; } else out += esc(s[j]); } return i === p.length ? { sc: sc - s.length * .01, h: out } : null; };
    const show = () => {
      const p = q.value.trim().toLowerCase();
      if (!p) { qp.hidden = true; return; }
      hits = r.files.map(f => ({ f, m: fuzzy(f.p, p) })).filter(x => x.m).sort((a, b) => b.m.sc - a.m.sc).slice(0, 12);
      sel = Math.min(sel, Math.max(0, hits.length - 1));
      qp.innerHTML = hits.length ? hits.map((x, i) => `<a href="#/${esc(x.f.p)}" class="${i === sel ? 'on' : ''}">${x.m.h}</a>`).join('') : '<div class="empty">no match</div>';
      qp.hidden = false;
    };
    q.addEventListener('input', () => { sel = 0; show(); });
    q.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, hits.length - 1); show(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); show(); e.preventDefault(); }
      else if (e.key === 'Enter' && hits[sel]) { location.hash = '/' + hits[sel].f.p; q.value = ''; qp.hidden = true; }
      else if (e.key === 'Escape') { q.value = ''; qp.hidden = true; q.blur(); }
    });
    q.addEventListener('blur', () => setTimeout(() => qp.hidden = true, 150));
    const cb = $('#cb'), cp = $('#cp');
    cb.addEventListener('click', () => { cp.hidden = !cp.hidden; cb.setAttribute('aria-expanded', !cp.hidden); });
    document.addEventListener('click', e => { if (!e.target.closest('.clone')) { cp.hidden = true; cb.setAttribute('aria-expanded', 'false'); } });
  }

  /* file tree */
  const treeHtml = (n, cur) => `<ul>${dirs(n).map(d => `<li><button data-dir="${esc(d.p)}" aria-expanded="${open.has(d.p)}"><span class="g">${open.has(d.p) ? '▾' : '▸'}</span>${esc(d.nm)}</button>${open.has(d.p) ? treeHtml(d, cur) : ''}</li>`).join('')}${fls(n).map(f => `<li><a href="#/${esc(f.p)}"${f.p === cur ? ' aria-current="true"' : ''}><span class="g">·</span>${esc(f.nm)}</a></li>`).join('')}</ul>`;
  const drawTree = cur => { const t = $('#tree'); if (t) t.innerHTML = treeHtml(root, cur); };

  const crumb = p => {
    const parts = p ? p.split('/') : [];
    return `<div class="crumb"><a href="#code">${esc(r.name)}</a>${parts.map((k, i) => `<span class="mut">/</span>${i === parts.length - 1 ? `<b>${esc(k)}</b>` : `<a href="#/${esc(parts.slice(0, i + 1).join('/'))}">${esc(k)}</a>`}`).join('')}</div>`;
  };

  function viewCode(path, line) {
    const file = fmap.get(path), dir = file ? null : findDir(path);
    if (!file && !dir) { $('#view').innerHTML = `<div class="empty">not found: ${esc(path)}</div>`; return; }
    const parts = path ? path.split('/') : [];
    for (let i = 1; i <= parts.length - (file ? 1 : 0); i++) open.add(parts.slice(0, i).join('/'));
    $('#view').innerHTML = toolbar() + `<div class="code"><nav class="tree" id="tree" aria-label="Files"></nav><div id="pane">${crumb(path)}</div></div>`;
    bindToolbar(); drawTree(file ? path : null);
    $('#tree').addEventListener('click', e => { const b = e.target.closest('button[data-dir]'); if (!b) return; const p = b.dataset.dir; open.has(p) ? open.delete(p) : open.add(p); drawTree(file ? path : null); });
    if (file) viewFile(file, line); else viewDir(dir);
  }

  function viewDir(n) {
    const lc = r.commits[0];
    const rows = (n.p ? `<tr><td class="nm"><a href="${n.p.includes('/') ? '#/' + esc(n.p.split('/').slice(0, -1).join('/')) : '#code'}"><span class="g">↰</span>..</a></td><td class="dc"></td><td class="r"></td><td class="r"></td></tr>` : '')
      + dirs(n).map(d => `<tr><td class="nm"><a href="#/${esc(d.p)}"><span class="g">▸</span><b>${esc(d.nm)}/</b></a></td><td class="dc">${plural(d.st.c, 'file')}</td><td class="r">${num(d.st.l)}</td><td class="r">${kb(d.st.s)}</td></tr>`).join('')
      + fls(n).map(f => `<tr><td class="nm"><a href="#/${esc(f.p)}"><span class="g">·</span>${esc(f.nm)}</a></td><td class="dc" title="${esc(f.d || '')}">${esc(f.d || '')}</td><td class="r">${f.n != null && !f.b ? num(f.n) : ''}</td><td class="r">${kb(f.s)}</td></tr>`).join('');
    const readme = n.f.find(f => /^readme\.md$/i.test(f.nm));
    $('#pane').insertAdjacentHTML('beforeend', `<div class="box"><header><span class="sp"><b>${esc(lc.a)}</b> <span class="mut">${esc(lc.m)}</span></span><a class="mut" href="https://github.com/${U}/${esc(r.name)}/commit/${esc(lc.h)}"><code>${esc(lc.h.slice(0, 7))}</code></a><span class="mut">${ago(lc.d)}</span><a href="#commits">${plural(r.commits.length, 'commit')}</a></header>
     <table class="ls"><tbody>${rows}</tbody></table></div>${readme ? `<div class="box" style="margin-top:20px"><header><b class="sp">${esc(readme.p)}</b><a class="mut" href="#/${esc(readme.p)}">view file</a></header><div class="md" id="rd"><p class="mut">loading…</p></div></div>` : ''}`);
    if (readme) load(readme.p).then(t => { const el = $('#rd'); if (el) { el.innerHTML = md(t, readme.p); bindMd(el); } }, () => { const el = $('#rd'); if (el) el.innerHTML = fail(readme.p); });
  }

  const fail = p => `<div class="empty">could not load this file here. <a href="${esc(ghUrl(p))}">open it on GitHub ↗</a></div>`;
  function load(p) {
    if (cache.has(p)) return Promise.resolve(cache.get(p));
    if (p === 'README.md' && r.readme) { cache.set(p, r.readme); return Promise.resolve(r.readme); }
    return fetch(rawUrl(p)).then(x => { if (!x.ok) throw new Error(x.status); return x.text(); }).then(t => (cache.set(p, t), t));
  }

  const HL = { rs: 'rust', js: 'javascript', py: 'python', css: 'css', html: 'xml', sh: 'bash', toml: 'ini', lock: 'ini', conf: 'ini', desktop: 'ini', md: 'markdown', json: 'json', yml: 'yaml', yaml: 'yaml' };
  function splitHL(html) {
    const out = []; const stack = []; let cur = ''; const re = /(<span[^>]*>)|(<\/span>)|(\n)|([^<\n]+)/g; let m;
    while ((m = re.exec(html))) {
      if (m[1]) { stack.push(m[1]); cur += m[1]; }
      else if (m[2]) { stack.pop(); cur += m[2]; }
      else if (m[3]) { cur += '</span>'.repeat(stack.length); out.push(cur); cur = stack.join(''); }
      else cur += m[4];
    }
    out.push(cur); return out;
  }

  function viewFile(f, line) {
    const fname = f.p.split('/').pop(), ext = fname.includes('.') ? fname.split('.').pop().toLowerCase() : '';
    const isMd = ext === 'md';
    let mode = isMd ? 'preview' : 'code';
    $('#pane').insertAdjacentHTML('beforeend', `<div class="fview"><div class="box"><header><span class="sp">${f.b ? 'binary' : num(f.n || 0) + ' lines'} · ${kb(f.s)} · ${esc(f.l.toLowerCase())}</span>
      ${isMd ? '<button class="btn" id="mt">code</button>' : ''}<a class="btn" href="${esc(rawUrl(f.p))}">raw</a><button class="btn" id="cpy">copy</button><a class="btn" href="${esc(ghUrl(f.p))}">github ↗</a></header>
      ${f.d ? `<div class="fdoc">${esc(f.d)}</div>` : ''}<div id="body"><p class="empty">loading…</p></div></div>
      ${f.y && f.y.length ? `<nav class="outline" aria-label="Symbols"><h3 class="mut" style="font-size:13px;font-weight:500;margin:0 0 8px">symbols · ${f.y.length}</h3><input id="of" type="search" placeholder="filter" aria-label="Filter symbols"><div id="ol"></div></nav>` : ''}</div>`);
    if (f.b) { $('#body').innerHTML = `<div class="empty">binary file. <a href="${esc(ghUrl(f.p))}">open on GitHub ↗</a></div>`; return; }
    const ol = $('#ol');
    const drawOl = (flt = '') => { if (ol) ol.innerHTML = f.y.filter(([, n]) => n.toLowerCase().includes(flt.toLowerCase())).map(([k, n]) => `<a href="#" data-k="${esc(k)}" data-n="${esc(n)}"><i>${esc(k)}</i>${esc(n)}</a>`).join(''); };
    drawOl(); $('#of')?.addEventListener('input', e => drawOl(e.target.value));
    load(f.p).then(text => {
      const lines = text.replace(/\n$/, '').split('\n');
      const hl = (line) => { const tr = $(`#L${line}`); if (!tr) return; $$('.src tr.hl').forEach(x => x.classList.remove('hl')); tr.classList.add('hl'); tr.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); };
      const drawCode = () => {
        let rows;
        const lang = HL[ext];
        if (window.hljs && lang && hljs.getLanguage(lang) && text.length < 400000) rows = splitHL(hljs.highlight(text.replace(/\n$/, ''), { language: lang, ignoreIllegals: true }).value);
        else rows = lines.map(esc);
        $('#body').innerHTML = `<div class="src"><table><tbody>${rows.map((h, i) => `<tr id="L${i + 1}"${i > 80 ? ' style="animation:none"' : ''}><td class="ln" data-l="${i + 1}">${i + 1}</td><td>${h || ' '}</td></tr>`).join('')}</tbody></table></div>`;
        $('#body').addEventListener('click', e => { const td = e.target.closest('td.ln'); if (!td) return; const l = td.dataset.l; history.replaceState(null, '', `#/${f.p}:L${l}`); hl(l); });
        if (line) setTimeout(() => hl(line), 30);
      };
      const drawMd = () => { $('#body').innerHTML = `<div class="md">${md(text, f.p)}</div>`; bindMd($('#body')); };
      mode === 'preview' ? drawMd() : drawCode();
      $('#mt')?.addEventListener('click', e => { mode = mode === 'preview' ? 'code' : 'preview'; e.target.textContent = mode === 'preview' ? 'code' : 'preview'; mode === 'preview' ? drawMd() : drawCode(); });
      $('#cpy').addEventListener('click', () => copy(text));
      ol?.addEventListener('click', e => {
        const a = e.target.closest('a'); if (!a) return; e.preventDefault();
        if (mode !== 'code') { mode = 'code'; drawCode(); }
        const re = new RegExp(`\\b${a.dataset.k.replace(/\s+/g, '\\s+')}\\s+(?:<[^>]*>\\s*)?${a.dataset.n.replace(/[$.*+?^()[\]{}|\\]/g, '\\$&')}\\b`);
        const i = lines.findIndex(l => re.test(l)); if (i >= 0) { history.replaceState(null, '', `#/${f.p}:L${i + 1}`); hl(i + 1); }
      });
    }, () => { $('#body').innerHTML = fail(f.p); });
  }

  /* markdown */
  const resolve = (base, rel) => { const out = base.split('/').slice(0, -1); for (const k of rel.split('/')) { if (k === '..') out.pop(); else if (k && k !== '.') out.push(k); } return out.join('/'); };
  const slug = s => s.toLowerCase().trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-');
  function md(text, at) {
    if (!window.marked || !window.DOMPurify) return `<pre>${esc(text)}</pre>`;
    const tpl = document.createElement('template');
    tpl.innerHTML = DOMPurify.sanitize(marked.parse(text, { gfm: true }));
    tpl.content.querySelectorAll('h1,h2,h3,h4').forEach(h => h.id = 'md-' + slug(h.textContent));
    tpl.content.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href');
      if (/^[a-z]+:/i.test(h)) return;
      if (h.startsWith('#')) { a.dataset.jump = 'md-' + h.slice(1); return; }
      const [p, frag] = h.split('#'), res = resolve(at, decodeURIComponent(p));
      a.href = fmap.has(res) || findDir(res) ? '#/' + res : ghUrl(res);
      if (frag && fmap.has(res)) a.href += '';
    });
    tpl.content.querySelectorAll('img[src]').forEach(i => { const s = i.getAttribute('src'); if (!/^[a-z]+:/i.test(s)) i.src = rawUrl(resolve(at, s)); });
    tpl.content.querySelectorAll('pre code').forEach(c => { if (window.hljs) { const m = (c.className.match(/language-(\w+)/) || [])[1]; if (m && hljs.getLanguage(m)) c.innerHTML = hljs.highlight(c.textContent, { language: m, ignoreIllegals: true }).value; } });
    const d = document.createElement('div'); d.append(tpl.content); return d.innerHTML;
  }
  const bindMd = el => el.addEventListener('click', e => { const a = e.target.closest('a[data-jump]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.jump)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });

  /* structure */
  function viewStructure() {
    const code = r.files.filter(f => r.loc[f.l] != null);
    const big = [...code].sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 8);
    const kinds = {}; r.files.forEach(f => (f.y || []).forEach(([k]) => kinds[k] = (kinds[k] || 0) + 1));
    const folders = [...dirs(root).map(d => [d.nm + '/', d.st.l, '#/' + d.p]), ['(root files)', sum(root.f.map(f => f.n || 0)), '#code']].sort((a, b) => b[1] - a[1]);
    const bars = (rows, max, pre = 0) => `<div class="bars">${rows.map(([l, v, href, c], i) => `<div class="b"><span>${href ? `<a href="${esc(href)}">${esc(l)}</a>` : esc(l)}</span><i style="width:${Math.max(.5, v / max * 100)}%;animation-delay:${pre + i * .05}s${c ? ';--d:' + c : ''}"></i><em>${num(v)}</em></div>`).join('')}</div>`;
    const lang = Object.entries(r.loc).sort((a, b) => b[1] - a[1]);
    const tree = [];
    const walk = (n, pre) => {
      const items = [...dirs(n).map(d => ['d', d]), ...fls(n).map(f => ['f', f])];
      items.forEach(([t, x], i) => {
        const lastI = i === items.length - 1, br = pre + (lastI ? '└── ' : '├── ');
        if (t === 'd') { tree.push(`<div class="ln"><span class="pre">${br}</span><span class="dir"><a href="#/${esc(x.p)}">${esc(x.nm)}/</a></span><span class="sy">${plural(x.st.c, 'file')} · ${num(x.st.l)} lines</span></div>`); walk(x, pre + (lastI ? '    ' : '│   ')); }
        else {
          const ks = {}; (x.y || []).forEach(([k]) => ks[k] = (ks[k] || 0) + 1);
          tree.push(`<div class="ln"><span class="pre">${br}</span><span class="fn"><a href="#/${esc(x.p)}">${esc(x.nm)}</a></span><span class="sy">${x.b ? 'binary' : num(x.n || 0)}${Object.keys(ks).length ? ' · ' + Object.entries(ks).map(([k, v]) => `<b>${esc(k)}</b>×${v}`).join(' ') : ''}</span>${x.d ? `<span class="doc">— ${esc(x.d)}</span>` : ''}</div>`);
        }
      });
    };
    walk(root, '');
    $('#view').innerHTML = `<div class="sec"><h3>at a glance</h3><div class="chips">
      <span><b>lines</b> ${num(locOf(r))}</span><span><b>files</b> ${r.files.length}</span><span><b>code files</b> ${code.length}</span><span><b>symbols</b> ${num(nsym)}</span>
      ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span><b>${esc(k)}</b> ${num(v)}</span>`).join('')}<span><b>deps</b> ${r.deps.length}</span></div></div>
     <div class="sec"><h3>lines by language</h3>${bars(lang.map(([l, v]) => [l, v, '', LC[l]]), lang[0][1])}</div>
     <div class="sec"><h3>lines by folder</h3>${bars(folders, folders[0][1] || 1, .2)}</div>
     <div class="sec"><h3>largest files</h3>${bars(big.map(f => [f.p, f.n || 0, '#/' + f.p, LC[f.l]]), big[0]?.n || 1, .4)}</div>
     <div class="sec"><h3>tree</h3><div class="box"><div class="st" style="padding:14px"><div class="ln"><span class="dir">${esc(r.name)}/</span></div>${tree.join('')}</div></div></div>`;
    $$('.st .ln').forEach((l, i) => l.style.animationDelay = Math.min(i * .012, .8) + 's');
  }

  function viewCommits() {
    const draw = (q = '') => {
      const hits = r.commits.filter(c => (c.m + c.h).toLowerCase().includes(q.toLowerCase()));
      const groups = {}; hits.forEach(c => (groups[day(c.d)] ||= []).push(c));
      $('#cl').innerHTML = hits.length ? Object.entries(groups).map(([d, cs]) => `<div class="day">commits on ${esc(d)}</div><div class="box">${cs.map(c => `<div class="cm"><div><p>${esc(c.m)}</p><small>${esc(c.a)} committed ${ago(c.d)}</small></div><div><a href="https://github.com/${U}/${esc(r.name)}/commit/${esc(c.h)}"><code>${esc(c.h.slice(0, 7))}</code></a> <button class="btn" data-copy="${esc(c.h)}" aria-label="Copy full sha">⧉</button></div></div>`).join('')}</div>`).join('') : '<div class="empty">no commits match</div>';
    };
    $('#view').innerHTML = `<div class="bar"><div class="find"><input id="cf" type="search" placeholder="filter commits" aria-label="Filter commits"></div><span class="mut">${plural(r.commits.length, 'commit')} on ${esc(r.branch)}</span></div><div id="cl"></div>`;
    draw(); $('#cf').addEventListener('input', e => draw(e.target.value));
  }

  function viewReleases() {
    $('#view').innerHTML = r.releases.length ? `<div class="box">${r.releases.map((x, i) => `<div class="rel"><h2>${esc(x.name || x.tag)}</h2><p class="mut" style="margin:0 0 12px">${esc(x.tag)} · ${day(x.date)} · ${ago(x.date)}${i === 0 ? ' · <b style="color:var(--acc)">latest</b>' : ''}${x.pre ? ' · pre-release' : ''}</p>${x.body ? `<div class="md">${md(x.body, '')}</div>` : ''}
      <table class="ls" style="margin-top:12px;border:1px solid var(--line);border-radius:8px"><tbody>${x.assets.map(([n, s, u]) => `<tr><td class="nm"><a href="${esc(u)}"><span class="g">↓</span>${esc(n)}</a></td><td class="r">${kb(s)}</td></tr>`).join('')}
      <tr><td class="nm"><a href="https://github.com/${U}/${esc(r.name)}/archive/refs/tags/${esc(x.tag)}.zip"><span class="g">↓</span>source code (zip)</a></td><td class="r"></td></tr></tbody></table></div>`).join('')}</div>` : '<div class="box empty">no releases yet</div>';
  }

  function viewDeps() {
    const link = d => d[2] === 'pip' ? `https://pypi.org/project/${encodeURIComponent(d[0].replace(/\[.*/, ''))}/` : `https://crates.io/crates/${encodeURIComponent(d[0])}`;
    const draw = (q = '') => { $('#dl').innerHTML = r.deps.filter(d => d[0].toLowerCase().includes(q.toLowerCase())).map(d => `<tr><td><a href="${esc(link(d))}">${esc(d[0])}</a></td><td>${esc(d[1] || '·')}</td><td class="mut">${esc(d[3])}</td></tr>`).join(''); };
    $('#view').innerHTML = r.deps.length ? `<div class="bar"><div class="find"><input id="df" type="search" placeholder="filter dependencies" aria-label="Filter dependencies"></div><span class="mut">${r.deps.length} direct</span></div><div class="box" style="overflow-x:auto"><table class="dep"><thead><tr><th>name</th><th>version</th><th>declared in</th></tr></thead><tbody id="dl"></tbody></table></div>` : '<div class="box empty">no dependencies found</div>';
    if (r.deps.length) { draw(); $('#df').addEventListener('input', e => draw(e.target.value)); }
  }

  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let tab = 'code';
    $('.grid').classList.toggle('wide', h.startsWith('/') && fmap.has(h.slice(1).replace(/:L\d+$/, '')));
    if (h.startsWith('/')) { const m = h.slice(1).match(/^(.*?)(?::L(\d+))?$/); viewCode(m[1], m[2]); }
    else if (h === 'structure') { tab = h; viewStructure(); }
    else if (h === 'commits') { tab = h; viewCommits(); }
    else if (h === 'releases') { tab = h; viewReleases(); }
    else if (h === 'deps') { tab = h; viewDeps(); }
    else viewCode('');
    $$('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab));
    if (!h.includes(':L')) window.scrollTo({ top: Math.min(window.scrollY, $('.tabs').offsetTop - 60) });
  }
  addEventListener('hashchange', route);
  route();

  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 't') { e.preventDefault(); if (!$('#q')) location.hash = 'code'; setTimeout(() => $('#q')?.focus(), 0); }
  });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy); });
document.body.dataset.repo ? repoPage(document.body.dataset.repo) : home();
}
