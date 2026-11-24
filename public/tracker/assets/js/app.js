/* NIO Cyclone Tracker — boot, page routing (#explorer … #about, or a cyclone such as #sidr-2007) and search */
(function (SL) {
  'use strict';
  const PAGES = ['explorer', 'compare', 'enso', 'climatology', 'about'];
  const inited = {}, dirty = {};
  const current = () => { const p = (location.hash || '').replace('#', ''); return PAGES.includes(p) ? p : 'explorer'; };
  // redraw the open page now, the others when they are next opened
  function refreshAll() { const cur = current();
    Object.keys(inited).forEach(p => { if (p === cur) { const pg = SL.pages[p]; pg && pg.refresh && pg.refresh(); } else dirty[p] = true; }); }
  SL.setTheme = name => { SL.applyTheme(name); SL.saveTheme(name); themeButton(); refreshAll(); };
  function themeButton() { const b = SL.$('themeBtn'); if (!b) return; const dark = SL.THEMENAME === 'dark';
    b.innerHTML = dark ? '<span aria-hidden="true">☀</span> Light' : '<span aria-hidden="true">☾</span> Dark';
    b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); b.title = b.getAttribute('aria-label'); }
  // land depressions (formed over land, never reached CS): one setting shared by ENSO and Climatology
  SL.setLand = on => { SL.opt.land = !!on; document.querySelectorAll('.landseg button').forEach(x => x.classList.toggle('on', x.dataset.v === (on ? '1' : '0')));
    ['enso', 'climatology'].forEach(p => { dirty[p] = true; }); const cur = current(); if (dirty[cur] && inited[cur]) { dirty[cur] = false; SL.pages[cur].refresh(); } };

  // About page: team profiles from data/team.json
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const initials = n => String(n || '?').split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^(dr|md|mr|ms|prof)\.?$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  SL.pages.about = {
    init() {
      const team = Array.isArray(SL.team) ? SL.team : [];
      SL.$('teamGrid').innerHTML = team.length ? team.map(m => {
        const links = [m.email && `<a href="mailto:${esc(m.email)}">Email</a>`, ...(m.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`)].filter(Boolean).join('');
        return `<div class="member"><div class="ph" data-i="${esc(initials(m.name))}">${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy">` : esc(initials(m.name))}</div>
          <div class="nm">${esc(m.name)}</div>${m.role ? `<div class="rl">${esc(m.role)}</div>` : ''}${m.affiliation ? `<div class="af">${esc(m.affiliation)}</div>` : ''}${links ? `<div class="lk">${links}</div>` : ''}</div>`;
      }).join('') : '<p class="hint">Add team members in data/team.json.</p>';
      downloads();
      // photo missing -> show initials
      SL.$('teamGrid').querySelectorAll('.ph img').forEach(img => img.addEventListener('error', () => { const ph = img.parentNode; ph.textContent = ph.dataset.i; }));
    }
  };

  // About: download table (data/downloads/manifest.json) and citation
  async function downloads() {
    const m = SL.meta || {}, cfg = SL.config || {}, upd = niceDate(m.built) || '–';
    let man = null;
    try { const r = await fetch('data/downloads/manifest.json', { cache: 'no-cache' }); if (r.ok) man = await r.json(); } catch (e) { /* none */ }
    const kb = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' KB';
    SL.$('dlTab').innerHTML = '<tr><th>File</th><th>Contents</th><th>Size</th><th></th></tr>' + (man ? man.files.map(f =>
      `<tr><td>${f.title}<br><small style="color:var(--muted);font-weight:400">${f.file}</small></td><td>${f.desc}</td><td style="white-space:nowrap">${kb(f.bytes)}</td>
        <td><a class="btn sm" href="data/downloads/${f.file}" download>Download</a></td></tr>`).join('') : '<tr><td colspan="4">No download files yet.</td></tr>');
    const url = (cfg.siteUrl && !/YOUR-USERNAME/.test(cfg.siteUrl)) ? cfg.siteUrl : location.href.split('#')[0];
    const d = new Date(), acc = `${d.getUTCDate()} ${SL.MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    const cite = `${cfg.citeAuthors || 'NIO Cyclone Tracker Team'} (${(m.built || '').slice(0, 4) || d.getUTCFullYear()}). NIO Cyclone Tracker: Bay of Bengal tropical cyclone database, 1982–${m.last || ''} (data version ${upd}). ${cfg.doi ? 'https://doi.org/' + cfg.doi : url}. Accessed ${acc}.`;
    SL.$('citeSite').textContent = cite; SL.$('citeCopy').onclick = () => SL.copy(cite, 'Citation copied');
  }

  function route() {
    let p = (location.hash || '').replace('#', ''), storm = null;
    // a cyclone can be opened by its address (mocha-2023) or its IBTrACS ID (2023129N08091)
    if (!PAGES.includes(p)) { storm = (SL.bySlug && SL.bySlug.get(p)) || (SL.byId && SL.byId.get(p.toUpperCase())); if (p && !storm) SL.toast('That cyclone is not in the Bay of Bengal archive'); p = 'explorer'; }
    document.querySelectorAll('.page').forEach(e => e.classList.toggle('on', e.id === 'page-' + p));
    document.querySelectorAll('nav.tabs a').forEach(a => a.classList.toggle('on', a.dataset.page === p));
    SL.hideTip();
    if (storm) SL.pages.explorer.open(storm.id);
    // tell the landing page which view is open (highlights its menu and updates its address)
    if (SL.embedded) try { window.parent.postMessage({ type: 'nio-route', page: p, slug: storm ? storm.slug : null }, location.origin); } catch (e) {}
    const pg = SL.pages[p];
    if (pg) { if (!inited[p]) { inited[p] = true; dirty[p] = false; pg.init(); } else if (dirty[p] && pg.refresh) { dirty[p] = false; pg.refresh(); } else if (pg.show && !storm) pg.show(); }
    if (!storm) scrollTo(0, 0);
  }
  // open a cyclone in the explorer from anywhere
  SL.go = id => { const s = SL.byId.get(id); if (!s) return; if (location.hash === '#' + s.slug) route(); else location.hash = s.slug; };

  // header search: name, year or "name year"
  function search() {
    const q = SL.$('q'), box = SL.$('qres'); let hits = [], sel = 0;
    const find = t => { t = t.trim().toLowerCase(); if (!t) return [];
      const yr = (t.match(/\b(19[89]\d|20\d\d)\b/) || [])[1], word = t.replace(/\b(19|20)\d\d\b/, '').trim();
      return SL.storms.filter(s => (!yr || String(s.year) === yr) && (!word || s.name.toLowerCase().includes(word)))
        .sort((a, b) => (b.name.toLowerCase().startsWith(word) - a.name.toLowerCase().startsWith(word)) || (b.r - a.r) || (b.form - a.form)).slice(0, 12); };
    const draw = () => { box.style.display = hits.length || q.value.trim() ? 'block' : 'none';
      box.innerHTML = hits.length ? hits.map((s, i) => `<div class="qi ${i === sel ? 'on' : ''}" data-id="${s.id}"><div><b>${s.name}</b> ${s.year}</div>${SL.catTag(s.cat)}<small>${SL.MON[s.month - 1]}${s.lf ? ' · ' + s.lf : ''}</small></div>`).join('')
        : '<div class="qi none">No cyclone found. Try a name (Sidr) or a year (2007).</div>';
      box.querySelectorAll('.qi[data-id]').forEach(el => el.onmousedown = e => { e.preventDefault(); pick(el.dataset.id); }); };
    const pick = id => { q.value = ''; hits = []; box.style.display = 'none'; q.blur(); SL.go(id); };
    q.addEventListener('input', () => { hits = find(q.value); sel = 0; draw(); });
    q.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, hits.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && hits[sel]) pick(hits[sel].id); else if (e.key === 'Escape') { q.value = ''; box.style.display = 'none'; } });
    q.addEventListener('blur', () => setTimeout(() => { box.style.display = 'none'; }, 150));
    q.addEventListener('focus', () => { if (q.value.trim()) draw(); });
    document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
  }
  function niceDate(s) { // "2026-11-21 15:56 UTC" -> "21 Nov 2026"
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${+m[3]} ${SL.MON[+m[2] - 1]} ${m[1]}` : '';
  }
  async function boot() {
    SL.applyTheme(document.documentElement.getAttribute('data-theme') || SL.savedTheme()); themeButton();
    SL.$('themeBtn').onclick = () => SL.setTheme(SL.THEMENAME === 'dark' ? 'light' : 'dark');
    if (window.self !== window.top) document.body.classList.add('embed');
    try {
      await SL.load();
      SL._base = await SL.basemap('50m');
    } catch (e) {
      SL.$('boot').innerHTML = 'Could not load the data files. If you opened <code>index.html</code> directly from disk, serve the folder instead ' +
        '(for example <code>python -m http.server</code>) or open the GitHub Pages address.<br><small>' + e.message + '</small>';
      return;
    }
    SL.$('boot').remove();
    const m = SL.meta || {}, upd = niceDate(m.built);
    SL.$('metaLine').textContent = `Bay of Bengal · ${m.first || 1982}–${m.last || ''}${upd ? ' · Updated ' + upd : ''}`;
    SL.$('aboutMeta').textContent = `Last updated on: ${upd || '–'}`;
    SL.initExport(); search();
    const nl = SL.landCount(); document.querySelectorAll('.landseg button[data-v="0"]').forEach(b => { b.textContent = `Exclude (${nl})`; });
    const cfg = SL.config || {};
    if (cfg.feedbackUrl) document.querySelectorAll('.feedback').forEach(a => { a.href = cfg.feedbackUrl; a.style.display = ''; });
    window.addEventListener('hashchange', route);
    // messages from the landing page: theme switch and navigation
    window.addEventListener('message', ev => {
      if (ev.origin !== location.origin || !ev.data) return;
      if (ev.data.type === 'nio-theme' && ev.data.theme !== SL.THEMENAME) SL.setTheme(ev.data.theme);
      if (ev.data.type === 'nio-go' && ev.data.view && location.hash !== '#' + ev.data.view) location.replace('#' + ev.data.view); // no extra history entry
    });
    route();
  }
  document.addEventListener('DOMContentLoaded', boot);
})(window.SL);
