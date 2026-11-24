/* NIO Cyclone Tracker — shared constants, themes, data loading and helpers */
window.SL = window.SL || {};
(function (SL) {
  'use strict';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const CATS = ['D', 'DD', 'CS', 'SCS', 'VSCS', 'ESCS', 'SuCS'];
  const CATNAME = { L: 'Low', D: 'Depression', DD: 'Deep Depression', CS: 'Cyclonic Storm', SCS: 'Severe Cyclonic Storm',
    VSCS: 'Very Severe CS', ESCS: 'Extremely Severe CS', SuCS: 'Super Cyclonic Storm', NA: 'Low / no IMD estimate' };
  const CATRANGE = { L: '< 17 kt', D: '17–27 kt', DD: '28–33 kt', CS: '34–47 kt', SCS: '48–63 kt', VSCS: '64–89 kt', ESCS: '90–119 kt', SuCS: '≥120 kt' };
  const RANK = { L: -1, D: 0, DD: 1, CS: 2, SCS: 3, VSCS: 4, ESCS: 5, SuCS: 6, Unknown: -1 };
  const THR = [[34, 'CS'], [48, 'SCS'], [64, 'VSCS'], [90, 'ESCS'], [120, 'SuCS']];
  const H = 3600e3, DAY = 86400e3;

  // class colours: ordered warm ramp, light (weak) -> dark (strong)
  // category colours: cool grey-blue for depressions, then yellow -> orange -> deep orange -> brown for cyclones
  // NA/Low = pale (reads as hollow), D = light blue, DD = mid blue, then yellow -> orange -> brown for cyclones
  const CATCOL = { NA: '#E4E8ED', L: '#E4E8ED', D: '#9DBCE0', DD: '#4F86CC', CS: '#F2C230', SCS: '#EDA100', VSCS: '#EB6834', ESCS: '#C8461B', SuCS: '#7E2A12' };
  // publication: distinct marker shape per class (readable in grey-scale print)
  const PUBMARK = { NA: ['circle', '#FFFFFF', 22], L: ['circle', '#FFFFFF', 22], D: ['circle', '#D9D9D9', 26], DD: ['square', '#BDBDBD', 24],
    CS: ['triangle', '#FDAE61', 34], SCS: ['triangleDown', '#F46D43', 34], VSCS: ['diamond', '#D73027', 30],
    ESCS: ['pentagon', '#A50026', 40], SuCS: ['star', '#4D0013', 52] };
  // class groups used in climatology stacks
  const GROUPS = [
    { key: 'D', label: 'D / DD', test: r => r <= 1, scr: '#AEBBCB', pub: '#D9D9D9' },
    { key: 'CS', label: 'CS', test: r => r === 2, scr: '#F2C230', pub: '#FDAE61' },
    { key: 'SCS', label: 'SCS', test: r => r === 3, scr: '#EB6834', pub: '#F46D43' },
    { key: 'VSCS', label: 'VSCS+', test: r => r >= 4, scr: '#9E3416', pub: '#A50026' }];

  const SANS = 'Lato, system-ui, -apple-system, "Segoe UI", sans-serif';
  const THEME = {
    screen: { pub: false, bg: '#FFFFFF', sea: '#E8F0F9', land: '#FBFAF7', landHi: '#F3EFE6', coast: '#8796A8', border: '#AAB4C0', grat: '#D3DEEA', bd: '#7B8692',
      ink: '#1B2430', ink2: '#4A5563', muted: '#7A8494', grid: '#EDF0F4', axis: '#C9D0D9', font: SANS, fs: 11.5, halo: '#FFFFFF', mark: 'rgba(27,36,48,.45)', cursor: '#1B2430',
      track: '#3B4757', A: '#2A78D6', B: '#EB6834', grey: 'rgba(122,132,148,.20)', thr: '#7A8494', thrLine: '#E2E6EC', ri: 'rgba(237,161,0,.13)', riTxt: '#A86F00',
      en: '#EB6834', ln: '#2A78D6', nt: '#AEBBCB', lfLine: '#EB6834', focus: 'rgba(27,36,48,.35)', empty: '#F3F5F8', seq0: '#DCE8F7', seq1: '#1F5FBF' },
    pub: { pub: true, bg: '#FFFFFF', sea: '#FFFFFF', land: '#EBEBEB', coast: '#000000', border: '#6E6E6E', bd: '#000000',
      ink: '#000000', ink2: '#222222', muted: '#555555', grid: '#BFBFBF', axis: '#000000',
      font: '"Times New Roman", Times, "Liberation Serif", "Nimbus Roman", serif', fs: 12,
      track: '#000000', A: '#000000', B: '#C0392B', grey: 'rgba(0,0,0,.12)', thr: '#777777', ri: 'rgba(0,0,0,.08)',
      en: '#C0392B', ln: '#2166AC', nt: '#9E9E9E', lfLine: '#000000' }
  };
  const CITIES = [['Dhaka', 90.41, 23.81], ['Chattogram', 91.8, 22.34], ["Cox's Bazar", 91.98, 21.43], 
    ['Kolkata', 88.36, 22.57], ['Bhubaneswar', 85.82, 20.3], ['Visakhapatnam', 83.3, 17.69],
    ['Chennai', 80.27, 13.08], ['Sittwe', 92.9, 20.15], ['Yangon', 96.16, 16.84], ['Port Blair', 92.73, 11.62],
    ['Colombo', 79.86, 6.93], ['Machilipatnam', 81.14, 16.17]];

  const pad = n => String(n).padStart(2, '0');
  const fmtT = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
  const fmtTY = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
  const fmtDay = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]}`; };
  const fmtFull = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`; };
  const fmtHM = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
  const fmtDH = ms => { const d = new Date(ms); return `${pad(d.getUTCDate())}/${pad(d.getUTCHours())}`; };
  const kmh = kt => Math.round(kt * 1.852);

  // ------------------------------------------------------------------ light / dark screen themes
  // Colour meaning is the same in both: blue = selected / cyclone A / La Niña, orange = cyclone B / El Niño / landfall,
  // yellow = rapid intensification. Only surfaces, text and lines change. Journal figures (THEME.pub) never change.
  const SCREEN = {
    light: { ...THEME.screen, aTxt: '#1F5FBF', bTxt: '#B84E1E', other: '#7A8494', run: '#1B2430', naStack: '#D5DAE1',
      cellStroke: '#FFFFFF', cellTxt: '#1B2430', heat0: '#FDF1D6', heat1: '#C8461B', seasPre: '#EB6834', seasMon: '#1BAF7A', seasPost: '#2A78D6', seasWin: '#EDA100' },
    dark: { pub: false, bg: '#161A21', sea: '#111A24', land: '#252C35', landHi: '#2E3641', coast: '#7A8796', border: '#5A6572', grat: 'rgba(255,255,255,.07)', bd: '#9AA6B4',
      ink: '#E9ECEF', ink2: '#B4BCC6', muted: '#808A97', grid: '#232A33', axis: '#3A424D', font: THEME.screen.font, fs: 11.5, halo: '#161A21', mark: 'rgba(255,255,255,.55)', cursor: '#FFFFFF',
      track: '#D9DEE4', A: '#4C9BFF', B: '#F28A55', grey: 'rgba(205,210,216,.15)', thr: '#808A97', thrLine: '#2C333D', ri: 'rgba(245,184,0,.13)', riTxt: '#F5C94A',
      en: '#F28A55', ln: '#4C9BFF', nt: '#6E7887', lfLine: '#F28A55', focus: 'rgba(255,255,255,.45)', empty: '#1C2129', seq0: '#1E2C40', seq1: '#5FA8FF',
      aTxt: '#8EC0FF', bTxt: '#F7B08A', other: '#9AA4B1', run: '#E9ECEF', naStack: '#3A424D',
      cellStroke: '#161A21', cellTxt: '#E9ECEF', heat0: '#3A2A1C', heat1: '#F28A55', seasPre: '#F28A55', seasMon: '#34D399', seasPost: '#4C9BFF', seasWin: '#F5C94A' } };
  const CATCOLS = { light: { ...CATCOL },
    dark: { NA: '#3E4652', L: '#3E4652', D: '#7FA6D6', DD: '#3F7FD8', CS: '#F5CE3E', SCS: '#F2A516', VSCS: '#F07A3F', ESCS: '#E0482B', SuCS: '#B8241C' } };
  const GROUPCOLS = { light: GROUPS.map(g => g.scr), dark: ['#7FA6D6', '#F5CE3E', '#F07A3F', '#E0482B'] };
  SL.THEMENAME = 'light';
  SL.applyTheme = name => {
    name = name === 'dark' ? 'dark' : 'light'; SL.THEMENAME = name;
    Object.assign(THEME.screen, SCREEN[name]); Object.assign(CATCOL, CATCOLS[name]);
    // inside the landing page use its font (Inter) so the two read as one site
    if (document.documentElement.classList.contains('embed')) THEME.screen.font = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
    GROUPS.forEach((g, i) => { g.scr = GROUPCOLS[name][i]; });
    if (SL.PALETTE) SL.PALETTE.screen = SL.PALETTES[name];
    document.documentElement.setAttribute('data-theme', name);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = name === 'dark' ? '#0B0D11' : '#1F5FBF';
  };
  SL.savedTheme = () => { try { const t = localStorage.getItem('nio_theme'); if (t === 'dark' || t === 'light') return t; } catch (e) {}
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
  SL.saveTheme = t => { try { localStorage.setItem('nio_theme', t); } catch (e) {} };
  Object.assign(THEME.screen, SCREEN.light);

  Object.assign(SL, { MON, CATS, CATNAME, CATRANGE, RANK, THR, H, DAY, CATCOL, PUBMARK, GROUPS, THEME, CITIES,
    pad, fmtT, fmtTY, fmtFull, fmtHM, fmtDay, fmtDH, kmh });

  // ------------------------------------------------------------------ storm helpers
  // point: [t, lat, lon, imdW, imdP, jtW, jtP, cls, landfall, lfCountry]
  SL.W = (p, ag) => ag === 'J' ? p[5] : p[3];
  SL.P = (p, ag) => ag === 'J' ? p[6] : p[4];
  // value of a point for the chosen agency; falls back to the other agency (fb=true) when missing
  SL.val = (p, ag, k) => {
    const iI = k === 'w' ? 3 : 4, iJ = k === 'w' ? 5 : 6;
    const [i1, n1, i2, n2] = ag === 'J' ? [iJ, 'JTWC', iI, 'IMD'] : [iI, 'IMD', iJ, 'JTWC'];
    if (p[i1] != null) return { v: p[i1], src: n1, fb: false };
    if (p[i2] != null) return { v: p[i2], src: n2, fb: true };
    return { v: null, src: '', fb: false };
  };
  SL.catOf = v => v == null ? null : v >= 120 ? 'SuCS' : v >= 90 ? 'ESCS' : v >= 64 ? 'VSCS' : v >= 48 ? 'SCS' : v >= 34 ? 'CS' : v >= 28 ? 'DD' : v >= 17 ? 'D' : 'L';
  // IMD class at a point; estimated from JTWC x 0.93 when IMD has no value
  SL.ptCat = p => p[7] ? { c: p[7], est: false } : p[5] != null ? { c: SL.catOf(p[5] * 0.93), est: true } : null;
  SL.mapCat = p => { const c = SL.ptCat(p); return c && c.c !== 'L' ? c.c : 'NA'; };
  // category shown as dark text with a coloured dot (yellow text is unreadable on white)
  SL.catTag = c => c ? `<span class="cat"><i style="background:${CATCOL[c] || CATCOL.NA}"></i>${c}</span>` : '–';
  // land depressions: formed over land and never reached Cyclonic Storm (excluded from statistics unless switched on)
  SL.opt = { land: false };
  SL.isLand = s => !!s.land && (RANK[s.cat] ?? -1) < 2;
  SL.keep = s => SL.opt.land || !SL.isLand(s);
  SL.landCount = () => SL.storms.filter(SL.isLand).length;
  SL.label = s => `${s.name} (${s.year})`;
  SL.rank = s => RANK[s.cat] ?? -1;
  SL.lfPoint = s => s.pts.find(p => p[8]);
  SL.peakIdx = (s, ag) => { let b = -1, bi = 0; s.pts.forEach((p, i) => { const w = SL.W(p, ag); if (w != null && w > b) { b = w; bi = i; } }); return bi; };
  SL.ref = (s, align, ag) => {
    if (align === 'gen') return s.form;
    if (align === 'peak') return s.pts[SL.peakIdx(s, ag)][0];
    if (align === 'lf') { const p = SL.lfPoint(s); return p ? p[0] : null; }
    return 0;
  };
  SL.riSpans = (s, ag) => {
    const m = new Map(s.pts.map(p => [p[0], SL.W(p, ag)])), out = [];
    s.pts.forEach(p => { const w = SL.W(p, ag), w0 = m.get(p[0] - 24 * H); if (w != null && w0 != null && w - w0 >= 30) out.push([p[0] - 24 * H, p[0]]); });
    if (!out.length) return [];
    const mg = [out[0].slice()];
    out.slice(1).forEach(([a, b]) => { const L = mg[mg.length - 1]; if (a <= L[1]) L[1] = Math.max(L[1], b); else mg.push([a, b]); });
    return mg;
  };
  SL.hav = (a, b) => { // km between [lat,lon]
    const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  SL.trackStats = s => {
    let L = 0; for (let i = 1; i < s.pts.length; i++) L += SL.hav([s.pts[i - 1][1], s.pts[i - 1][2]], [s.pts[i][1], s.pts[i][2]]);
    const t0 = s.pts[0][0], t1 = s.pts[s.pts.length - 1][0], hrs = (t1 - t0) / H;
    const a = s.pts[0], b = s.pts[s.pts.length - 1];
    const brg = (() => { const r = Math.PI / 180, y = Math.sin((b[2] - a[2]) * r) * Math.cos(b[1] * r),
      x = Math.cos(a[1] * r) * Math.sin(b[1] * r) - Math.sin(a[1] * r) * Math.cos(b[1] * r) * Math.cos((b[2] - a[2]) * r);
      return (Math.atan2(y, x) / r + 360) % 360; })();
    const straight = SL.hav([a[1], a[2]], [b[1], b[2]]);
    return { length: L, hours: hrs, speed: hrs ? L / hrs : null, heading: brg, straight, sinuosity: straight ? L / straight : null };
  };
  SL.dirName = d => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(d / 22.5) % 16];

  // ENSO: phase/ONI at the 3-month season centred on a month (1-12)
  SL.ensoAt = (year, month) => {
    const row = SL.enso && SL.enso.table[String(year)];
    const c = row && row[month - 1];
    return c ? { oni: c[0], ph: c[1] } : { oni: null, ph: null };
  };
  SL.PHNAME = { EN: 'El Niño', LN: 'La Niña', N: 'Neutral' };

  // ------------------------------------------------------------------ data
  SL.load = async () => {
    const get = async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
    const opt = (f, d) => get(f).catch(() => d);
    const [storms, enso, meta, team, config, impacts] = await Promise.all([get('data/storms.json'), get('data/enso.json'), opt('data/meta.json', {}),
      opt('data/team.json', []), opt('data/config.json', {}), opt('data/impacts.json', {})]);
    storms.forEach(s => { s.r = SL.rank(s); s.pts.forEach(p => { p[0] = +p[0]; }); });
    SL.storms = storms; SL.enso = enso; SL.meta = meta; SL.team = team;
    SL.config = config || {}; SL.impacts = impacts || {};
    const seen = {};   // storms are in formation order; a repeated name in one year gets -2, -3 …
    storms.forEach(s => { const b = SL.slugOf(s); seen[b] = (seen[b] || 0) + 1; s.slug = seen[b] > 1 ? `${b}-${seen[b]}` : b; });
    SL.bySlug = new Map(storms.map(s => [s.slug, s]));
    SL.byId = new Map(storms.map(s => [s.id, s]));
    return storms;
  };

  // ------------------------------------------------------------------ coastlines
  // Basemap object: { land: FeatureCollection (fill), coast: MultiLineString, borders: MultiLineString, source }
  const loadScript = src => new Promise((ok, fail) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = fail; document.head.appendChild(e); });
  function rewind(fc) { // d3 needs exterior rings clockwise on the sphere
    const fix = poly => poly.map((ring, k) => { const a = d3.geoArea({ type: 'Polygon', coordinates: [ring] });
      return (k === 0 ? a > 2 * Math.PI : a < 2 * Math.PI) ? ring.slice().reverse() : ring; });
    fc.features.forEach(f => { const g = f.geometry; if (!g) return;
      if (g.type === 'Polygon') g.coordinates = fix(g.coordinates); else if (g.type === 'MultiPolygon') g.coordinates = g.coordinates.map(fix); });
    return fc;
  }
  function decodeEcharts(json) { // ECharts 4 compressed GeoJSON
    if (!json.UTF8Encoding) return json;
    const sc = json.UTF8Scale || 1024;
    const dec = (s, off) => { const out = []; let px = off[0], py = off[1];
      for (let i = 0; i < s.length; i += 2) { let x = s.charCodeAt(i) - 64, y = s.charCodeAt(i + 1) - 64;
        x = (x >> 1) ^ (-(x & 1)); y = (y >> 1) ^ (-(y & 1)); x += px; y += py; px = x; py = y; out.push([x / sc, y / sc]); }
      return out; };
    json.features.forEach(f => { const g = f.geometry, eo = g.encodeOffsets;
      if (g.type === 'Polygon') g.coordinates = g.coordinates.map((r, i) => dec(r, eo[i]));
      else if (g.type === 'MultiPolygon') g.coordinates = g.coordinates.map((p, i) => p.map((r, j) => dec(r, eo[i][j]))); });
    json.UTF8Encoding = false; return json;
  }
  const REGION = [55, 115, -10, 40];
  const inRegion = f => { const [[x0, y0], [x1, y1]] = d3.geoBounds(f); return x1 >= REGION[0] && x0 <= REGION[1] && y1 >= REGION[2] && y0 <= REGION[3]; };
  const ringsAsLines = fc => ({ type: 'MultiLineString', coordinates: fc.features.flatMap(f => { const g = f.geometry; if (!g) return [];
    return g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []; }) });
  function fromTopo(topo, source) {
    const obj = topo.objects.countries || topo.objects[Object.keys(topo.objects)[0]];
    const land = topojson.feature(topo, obj); land.features = land.features.filter(inRegion);
    return { land: rewind(land), coast: topojson.mesh(topo, obj, (a, b) => a === b), borders: topojson.mesh(topo, obj, (a, b) => a !== b), source };
  }
  const baseCache = {};
  SL.basemap = (res = '50m') => baseCache[res] || (baseCache[res] = (async () => {
    // 1) the site's own file (Natural Earth 1:10m, built by scripts/build_data.py)
    try { const r = await fetch('data/basemap.json'); if (r.ok) { const b = await r.json();
      b.land = rewind(b.land); SL.baseSource = b.source || 'Natural Earth 1:10m'; return b; } } catch (e) { /* fall through */ }
    // 2) Natural Earth via the world-atlas package on jsDelivr
    try { const r = await fetch(`https://cdn.jsdelivr.net/npm/world-atlas@2/countries-${res}.json`); if (!r.ok) throw 0;
      const b = fromTopo(await r.json(), `Natural Earth 1:${res} (world-atlas)`); SL.baseSource = b.source; return b; } catch (e) { /* fall through */ }
    // 3) same data as an ES module (works where fetch is blocked but module scripts are allowed)
    try { const m = await import(`https://cdn.jsdelivr.net/npm/world-atlas@2/countries-${res}.json/+esm`);
      const b = fromTopo(m.default || m, `Natural Earth 1:${res} (world-atlas)`); SL.baseSource = b.source; return b; } catch (e) { /* fall through */ }
    // 4) low-resolution ECharts world outline (last resort)
    try { if (!window.echarts) await loadScript('https://cdn.jsdelivr.net/npm/echarts@4.9.0/dist/echarts.min.js');
      if (!echarts.getMap('world')) await loadScript('https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/js/world.js');
      const fc = rewind(decodeEcharts(JSON.parse(JSON.stringify(echarts.getMap('world').geoJson))));
      fc.features = fc.features.filter(inRegion);
      SL.baseSource = 'ECharts world outline (low resolution)';
      return { land: fc, coast: ringsAsLines(fc), borders: null, source: SL.baseSource };
    } catch (e) { SL.baseSource = 'none'; return { land: { type: 'FeatureCollection', features: [] }, coast: null, borders: null, source: 'none' }; }
  })());

  // jet colour map (matplotlib), t in [0,1]
  SL.jet = t => { t = Math.max(0, Math.min(1, t));
    const r = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 3))), g = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 2))), b = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 1)));
    return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`; };
  // pressure colour scale like matplotlib 'jet_r': low pressure dark red, high pressure dark blue
  SL.presScale = (storms, ag) => {
    const v = storms.flatMap(s => s.pts.map(p => SL.P(p, ag))).filter(x => x != null);
    const lo = v.length ? Math.floor(d3.min(v) / 5) * 5 : 940, hi = v.length ? Math.ceil(d3.max(v) / 5) * 5 : 1000;
    const f = p => p == null ? null : SL.jet(1 - (p - lo) / ((hi - lo) || 1));
    f.domain = [lo, hi]; return f;
  };
  // distinct colours for many tracks
  // distinct colours for many tracks — fixed order (validated categorical slots first)
  SL.PALETTE = { screen: ['#2A78D6', '#EB6834', '#1BAF7A', '#EDA100', '#E87BA4', '#008300', '#6250D6', '#1F5FBF', '#C8461B', '#5FA8E8', '#9E3416', '#7A8494', '#0E8F8F', '#B58900', '#8E44AD', '#3B4757', '#D35400', '#2E86C1', '#A04000', '#566573'],
    pub: ['#1F77B4', '#D62728', '#2CA02C', '#FF7F0E', '#9467BD', '#8C564B', '#E377C2', '#17BECF', '#BCBD22', '#7F7F7F', '#000000', '#AEC7E8', '#FF9896', '#98DF8A', '#FFBB78', '#C5B0D5', '#C49C94', '#F7B6D2', '#9EDAE5', '#DBDB8D'] };
  SL.PALETTES = { light: ['#2A78D6', '#EB6834', '#1BAF7A', '#EDA100', '#E87BA4', '#008300', '#6250D6', '#1F5FBF', '#C8461B', '#5FA8E8', '#9E3416', '#7A8494', '#0E8F8F', '#B58900', '#8E44AD', '#3B4757', '#D35400', '#2E86C1', '#A04000', '#566573'],
    dark: ['#4C9BFF', '#F28A55', '#34D399', '#F5C94A', '#F472B6', '#A3E635', '#A78BFA', '#60A5FA', '#FB923C', '#22D3EE', '#F87171', '#9AA4B1', '#2DD4BF', '#FCD34D', '#C084FC', '#E5E7EB', '#FDBA74', '#93C5FD', '#FCA5A5', '#86EFAC'] };

  // ------------------------------------------------------------------ UI helpers
  SL.$ = id => document.getElementById(id);
  SL.toast = t => { const e = SL.$('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(SL._tt); SL._tt = setTimeout(() => e.style.opacity = 0, 1800); };
  SL.seg = (id, onChange) => {
    const btns = [...document.querySelectorAll(`#${id} button`)];
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.classList.toggle('on', x === b)); onChange(b.dataset.v); }));
    return { get: () => (btns.find(b => b.classList.contains('on')) || btns[0]).dataset.v,
      set: v => btns.forEach(x => x.classList.toggle('on', x.dataset.v === String(v))) };
  };
  SL.fillStormSelect = (sel, minRank, keepId) => {
    const cur = keepId || sel.value; sel.innerHTML = '';
    const list = SL.storms.filter(s => s.r >= minRank).slice().sort((a, b) => b.form - a.form);
    const years = [...new Set(list.map(s => s.year))];
    years.forEach(y => { const g = document.createElement('optgroup'); g.label = y;
      list.filter(s => s.year === y).forEach(s => { const o = document.createElement('option'); o.value = s.id;
        o.textContent = `${s.name} · ${s.cat} · ${MON[s.month - 1]}`; g.appendChild(o); });
      sel.appendChild(g); });
    if (list.some(s => s.id === cur)) sel.value = cur;
    return list;
  };
  // sub-tabs: buttons [data-sub] inside #id switch the .subpage with the same data-sub inside the page
  SL.subtabs = (id, onShow) => {
    const bar = SL.$(id), page = bar.closest('.page'), btns = [...bar.querySelectorAll('button')];
    const set = v => { btns.forEach(b => b.classList.toggle('on', b.dataset.sub === v));
      page.querySelectorAll('.subpage').forEach(e => e.classList.toggle('on', e.dataset.sub === v)); SL.hideTip(); onShow && onShow(v); };
    btns.forEach(b => b.addEventListener('click', () => set(b.dataset.sub)));
    return { set, get: () => (btns.find(b => b.classList.contains('on')) || btns[0]).dataset.sub };
  };
  // height so that an element reaches the bottom of the window (desktop two-column layout only)
  SL.fitH = (el, reserve, min, max, fallback) => {
    if (innerWidth <= 1050) return fallback;
    const top = el.getBoundingClientRect().top + scrollY;
    return Math.max(min, Math.min(max, Math.round(innerHeight - top - reserve)));
  };
  SL.findStorm = (name, year) => SL.storms.find(s => s.name.toLowerCase() === name.toLowerCase() && s.year === year);
  const tip = () => SL.$('tip');
  SL.showTip = (html, ev) => { const t = tip(); t.innerHTML = html; t.style.display = 'block';
    const w = t.offsetWidth, h = t.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
    t.style.left = x + 'px'; t.style.top = y + 'px'; };
  SL.hideTip = () => { tip().style.display = 'none'; };
  SL.pointTip = (s, p, ag = 'I') => {
    const w = SL.val(p, ag, 'w'), pr = SL.val(p, ag, 'p'), c = SL.ptCat(p);
    const src = w.src && pr.src && w.src !== pr.src ? ` <span class="src">${w.src} / ${pr.src}</span>` : (w.src || pr.src ? ` <span class="src">${w.src || pr.src}</span>` : '');
    return `<div class="h">${s.name} (${s.year})</div><div class="tt">${fmtFull(p[0])}</div>` +
      `<div><b>${w.v ?? '–'}</b> kt · <b>${pr.v ?? '–'}</b> hPa${src}</div>` +
      `<div>${c ? `${SL.catTag(c.c)} ${CATNAME[c.c]}${c.est ? ' <span class="src">est.</span>' : ''}` : '–'}</div>`;
  };
  SL.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  SL.stormCSV = s => {
    const rows = ['time_utc,lat,lon,imd_wind_kt,imd_pres_hpa,jtwc_wind_kt,jtwc_pres_hpa,imd_class,landfall,landfall_country'];
    s.pts.forEach(p => rows.push([new Date(p[0]).toISOString().slice(0, 16).replace('T', ' '), p[1], p[2], p[3] ?? '', p[4] ?? '',
      p[5] ?? '', p[6] ?? '', p[7] ?? '', p[8], p[9] ?? ''].join(',')));
    return rows.join('\n');
  };
  // permanent address of a cyclone: #sidr-2007, #unnamed-22-sep-2026
  SL.slugOf = s => `${s.name}-${s.year}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  SL.embedded = document.documentElement.classList.contains('embed');
  // share links point at the landing page when the tracker is shown inside it
  SL.linkOf = s => SL.embedded ? new URL('../#/archive/' + s.slug, location.href).href : location.href.split('#')[0] + '#' + s.slug;
  SL.copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); SL.toast(ok || 'Copied'); } catch (e) { SL.toast(text); } };
  SL.fileName = s => `${s.name.replace(/[^A-Za-z0-9]+/g, '_')}_${s.year}`;
})(window.SL);
