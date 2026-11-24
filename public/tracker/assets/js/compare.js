/* NIO Cyclone Tracker — compare two cyclones (tracks, intensity, statistics) */
(function (SL) {
  'use strict';
  const st = { a: null, b: null, ag: 'I', align: 'gen', min: 2 };
  let map, windM, presM, apis = {}, xA = [], xB = [];
  const $ = SL.$;

  function refs() {
    let al = st.align, ra = SL.ref(st.a, al, st.ag), rb = SL.ref(st.b, al, st.ag);
    if (ra == null || rb == null) { SL.toast('Both cyclones need a landfall — aligned on formation'); al = 'gen'; segAlign.set('gen'); st.align = 'gen';
      ra = SL.ref(st.a, al, st.ag); rb = SL.ref(st.b, al, st.ag); }
    return [ra, rb];
  }
  const series = (s, r, k, ag) => s.pts.map((p, i) => [(p[0] - r) / SL.H, k === 'w' ? SL.W(p, ag) : SL.P(p, ag), i]);
  function xDomain(ra, rb) {
    const all = [...st.a.pts.map(p => (p[0] - ra) / SL.H), ...st.b.pts.map(p => (p[0] - rb) / SL.H)];
    return [Math.floor((d3.min(all) - 6) / 24) * 24, Math.ceil((d3.max(all) + 6) / 24) * 24];
  }
  function presDomain() {
    const v = [st.a, st.b].flatMap(s => s.pts.flatMap(p => [SL.P(p, st.ag)])).filter(x => x != null);
    return v.length ? [Math.floor((d3.min(v) - 4) / 10) * 10, Math.ceil((d3.max(v) + 2) / 5) * 5] : [960, 1010];
  }
  const alignName = () => ({ gen: 'Hours from formation', peak: 'Hours from peak intensity', lf: 'Hours from landfall' })[st.align];

  function renderTS() {
    const [ra, rb] = refs(), th = SL.THEME.screen, xd = xDomain(ra, rb);
    xA = st.a.pts.map(p => (p[0] - ra) / SL.H); xB = st.b.pts.map(p => (p[0] - rb) / SL.H);
    const lfA = SL.lfPoint(st.a), lfB = SL.lfPoint(st.b);
    const vl = [...(lfA ? [{ x: (lfA[0] - ra) / SL.H, label: 'A landfall', color: th.A }] : []), ...(lfB ? [{ x: (lfB[0] - rb) / SL.H, label: 'B landfall', color: th.B }] : [])];
    const draw = k => (svg, w, h) => {
      const api = SL.drawSeries(svg.append('g'), w, h, { theme: 'screen', kind: k === 'w' ? 'wind' : 'pres', xType: 'hours', xDomain: xd, thresholds: k === 'w',
        series: [{ pts: series(st.b, rb, k, st.ag), color: th.B }, { pts: series(st.a, ra, k, st.ag), color: th.A }], vlines: vl, showX: k !== 'w',
        yLabel: k === 'w' ? 'Max sustained wind (kt)' : 'Central pressure (hPa)', yDomain: k === 'w' ? null : presDomain() });
      api.root.append('rect').attr('width', api.iw).attr('height', api.ih).attr('fill', 'transparent')
        .on('mousemove', ev => { const [mx] = d3.pointer(ev); hover(api.x.invert(mx), ev); })
        .on('mouseleave', () => { SL.hideTip(); apis.w.setFocus(null); apis.p.setFocus(null); });
      apis[k] = api; return api;
    };
    windM.set(draw('w')); presM.set(draw('p'));
    $('cmSub').innerHTML = `<span><i style="border-color:var(--a)"></i>A · ${SL.label(st.a)}</span><span><i style="border-color:var(--b)"></i>B · ${SL.label(st.b)}</span>` +
      `<span style="color:var(--muted)">${st.ag === 'I' ? 'IMD 3-min wind' : 'JTWC 1-min wind'} · ${alignName().toLowerCase()}</span>`;
  }
  function near(xs, xv) { let bi = -1, bd = 4; xs.forEach((v, i) => { const d = Math.abs(v - xv); if (d < bd) { bd = d; bi = i; } }); return bi; }
  function hover(xv, ev) {
    const ia = near(xA, xv), ib = near(xB, xv), th = SL.THEME.screen;
    const pa = ia >= 0 ? st.a.pts[ia] : null, pb = ib >= 0 ? st.b.pts[ib] : null;
    apis.w.setFocus(xv, [pa && { x: xA[ia], v: SL.W(pa, st.ag), color: th.A }, pb && { x: xB[ib], v: SL.W(pb, st.ag), color: th.B }].filter(Boolean));
    apis.p.setFocus(xv, [pa && { x: xA[ia], v: SL.P(pa, st.ag), color: th.A }, pb && { x: xB[ib], v: SL.P(pb, st.ag), color: th.B }].filter(Boolean));
    const row = (lab, p, col) => { if (!p) return ''; const w = SL.val(p, st.ag, 'w'), pr = SL.val(p, st.ag, 'p'), c = SL.ptCat(p);
      return `<tr><td style="color:${col};font-weight:700">${lab}</td><td>${SL.fmtHM(p[0])} · <b>${w.v ?? '–'}</b> kt${w.fb ? ' <span class="src">' + w.src + '</span>' : ''} · <b>${pr.v ?? '–'}</b> hPa${pr.fb ? ' <span class="src">' + pr.src + '</span>' : ''} · ${c ? c.c : '–'}</td></tr>`; };
    SL.showTip(`<div class="h">${xv > 0 ? '+' : ''}${Math.round(xv)} h</div><table>${row('A ' + st.a.name, pa, th.A)}${row('B ' + st.b.name, pb, th.B)}</table>`, ev);
    map.cursor(pa || pb);
  }
  function tables() {
    const a = st.a, b = st.b, ta = SL.trackStats(a), tb = SL.trackStats(b);
    const la = SL.lfPoint(a), lb = SL.lfPoint(b), ea = SL.ensoAt(a.year, a.month), eb = SL.ensoAt(b.year, b.month);
    const r = (k, va, vb) => `<tr><td>${k}</td><td class="a">${va}</td><td class="b">${vb}</td></tr>`;
    const head = `<tr><th></th><th style="color:var(--a)">A · ${a.name} ${a.year}</th><th style="color:var(--b)">B · ${b.name} (${b.year})</th></tr>`;
    const d = v => v == null ? '–' : v;
    $('cmTabI').innerHTML = head +
      r('Peak category', a.cat, b.cat) + r('Peak wind IMD (kt)', d(a.pkI), d(b.pkI)) + r('Peak wind JTWC (kt)', d(a.pkJ), d(b.pkJ)) +
      r('Lowest pressure IMD (hPa)', d(a.mpI), d(b.mpI)) + r('Lowest pressure JTWC (hPa)', d(a.mpJ), d(b.mpJ)) +
      r('Max 24-h intensification IMD (kt)', d(a.dv24), d(b.dv24)) + r('Rapid intensification', a.ri ? 'Yes' : 'No', b.ri ? 'Yes' : 'No') +
      r('ACE, JTWC (10⁴ kt²)', d(a.ace), d(b.ace)) +
      r('ENSO at formation', ea.ph ? `${SL.PHNAME[ea.ph]} (${ea.oni > 0 ? '+' : ''}${ea.oni})` : '–', eb.ph ? `${SL.PHNAME[eb.ph]} (${eb.oni > 0 ? '+' : ''}${eb.oni})` : '–');
    const pos = p => `${p[1].toFixed(1)}°N ${p[2].toFixed(1)}°E`;
    const sep = (p, q) => (p && q) ? Math.round(SL.hav([p[1], p[2]], [q[1], q[2]])).toLocaleString() + ' km' : '–';
    const ga = a.pts.find(p => p[0] >= a.form) || a.pts[0], gb = b.pts.find(p => p[0] >= b.form) || b.pts[0];
    $('cmTabT').innerHTML = head +
      r('Formation', `${SL.fmtDay(a.form)} ${a.year} · ${pos(ga)}`, `${SL.fmtDay(b.form)} ${b.year} · ${pos(gb)}`) +
      r('Landfall', la ? `${la[9] || '–'} · ${SL.fmtHM(la[0])} UTC` : 'None', lb ? `${lb[9] || '–'} · ${SL.fmtHM(lb[0])} UTC` : 'None') +
      r('Landfall position', la ? pos(la) : '–', lb ? pos(lb) : '–') +
      r('Track length (km)', Math.round(ta.length).toLocaleString(), Math.round(tb.length).toLocaleString()) +
      r('Track duration (days)', (ta.hours / 24).toFixed(1), (tb.hours / 24).toFixed(1)) +
      r('Mean translation speed (km/h)', ta.speed ? ta.speed.toFixed(1) : '–', tb.speed ? tb.speed.toFixed(1) : '–') +
      r('Overall heading (start → end)', `${Math.round(ta.heading)}° ${SL.dirName(ta.heading)}`, `${Math.round(tb.heading)}° ${SL.dirName(tb.heading)}`) +
      r('Sinuosity (track / straight line)', ta.sinuosity ? ta.sinuosity.toFixed(2) : '–', tb.sinuosity ? tb.sinuosity.toFixed(2) : '–') +
      `<tr><td>Formation separation</td><td colspan="2" style="text-align:center">${sep(ga, gb)}</td></tr>` +
      `<tr><td>Landfall separation</td><td colspan="2" style="text-align:center">${sep(la, lb)}</td></tr>`;
  }
  async function render() {
    $('cmA').value = st.a.id; $('cmB').value = st.b.id;
    const base = await SL.basemap('50m'), th = SL.THEME.screen;
    map.update({ bbox: SL.bboxOf([st.a, st.b]), base,
      tracks: [{ s: st.b, color: th.B, ring: th.B, labelSide: 1, labelColor: th.bTxt, tag: 'B' }, { s: st.a, color: th.A, ring: th.A, labelSide: -1, labelColor: th.aTxt, tag: 'A' }],
      onHover: (tr, i, ev) => { SL.showTip(SL.pointTip(tr.s, tr.s.pts[i], st.ag), ev); map.cursor(tr.s.pts[i]); }, onLeave: () => SL.hideTip() });
    $('cmLegend').innerHTML = `<span><i class="ln" style="border-color:var(--a)"></i>A · ${SL.label(st.a)}</span><span><i class="ln" style="border-color:var(--b)"></i>B · ${SL.label(st.b)}</span>` +
      SL.CATS.map(c => `<span><i class="sw" style="background:${SL.CATCOL[c]}"></i>${c}</span>`).join('') + '<span><i class="sw" style="background:transparent;border:2px solid var(--ink)"></i>Landfall</span>';
    renderTS(); tables();
  }

  // ---------------------------------------------------------------- publication figures
  const PUB = { A: { color: '#000', marker: 'circle', markerSize: 9 }, B: { color: '#C0392B', dash: '4,2', marker: 'square', markerSize: 8, markerFill: '#fff' } };
  function pubTS(g, W, H, th, k, o) {
    const [ra, rb] = refs(), lfA = SL.lfPoint(st.a), lfB = SL.lfPoint(st.b);
    const ag = st.ag === 'I' ? 'IMD' : 'JTWC';
    return SL.drawSeries(g, W, H, { theme: th, kind: k === 'w' ? 'wind' : 'pres', xType: 'hours', xDomain: xDomain(ra, rb), thresholds: k === 'w',
      series: [{ pts: series(st.a, ra, k, st.ag), ...PUB.A }, { pts: series(st.b, rb, k, st.ag), ...PUB.B }],
      vlines: [...(lfA ? [{ x: (lfA[0] - ra) / SL.H, label: 'A', color: '#000' }] : []), ...(lfB ? [{ x: (lfB[0] - rb) / SL.H, label: 'B', color: '#C0392B' }] : [])],
      showX: o.showX !== false, xLabel: alignName(), panel: o.panel, yDomain: k === 'w' ? null : presDomain(),
      yLabel: k === 'w' ? `Maximum sustained wind (kt), ${ag}` : `Central pressure (hPa), ${ag}`,
      legend: o.legend === false ? null : [{ name: `A: ${SL.label(st.a)}`, ...PUB.A }, { name: `B: ${SL.label(st.b)}`, ...PUB.B }],
      legendPos: k === 'w' ? 'tl' : 'bl' });
  }
  function pubTracks(g, W, th, panel) {
    return SL.figTrack(g, W, th, { base: SL._baseHi || SL._base, bbox: SL.bboxOf([st.a, st.b]), panel, ag: st.ag,
      title: panel ? null : `${SL.label(st.a)} and ${SL.label(st.b)} tracks (${st.ag === 'J' ? 'JTWC' : 'IMD'})`,
      tracks: [{ s: st.a, tag: 'A' }, { s: st.b, tag: 'B', marker: 'square', dash: '4,2' }],
      notes: [{ marker: 'circle', label: `A: ${SL.label(st.a)}` }, { marker: 'square', dash: '4,2', label: `B: ${SL.label(st.b)}` }] });
  }
  function registerFigures() {
    const nm = suf => () => `${SL.fileName(st.a)}_vs_${SL.fileName(st.b)}_${suf}`;
    SL.FIG['cm-track'] = { title: 'Track comparison map', width: '3.5', name: nm('tracks'), build: (svg, W, th) => pubTracks(svg.append('g'), W, th) };
    SL.FIG['cm-wind'] = { title: 'Wind comparison', width: '3.5', name: nm('wind'), build: (svg, W, th) => { const H = Math.round(W * 0.62); pubTS(svg.append('g'), W, H, th, 'w', {}); return H; } };
    SL.FIG['cm-pres'] = { title: 'Pressure comparison', width: '3.5', name: nm('pressure'), build: (svg, W, th) => { const H = Math.round(W * 0.62); pubTS(svg.append('g'), W, H, th, 'p', {}); return H; } };
    SL.FIG['cm-all'] = { title: 'Combined comparison figure', width: '7.2', name: nm('combined'),
      build: (svg, W, th) => { const wl = Math.round(W * 0.45), gap = 14, wr = W - wl - gap;
        const h = pubTracks(svg.append('g'), wl, th, '(a)'), hh = Math.max(h, 300), h1 = Math.round(hh * 0.47);
        pubTS(svg.append('g').attr('transform', `translate(${wl + gap},0)`), wr, h1, th, 'w', { panel: '(b)', showX: false });
        pubTS(svg.append('g').attr('transform', `translate(${wl + gap},${h1})`), wr, hh - h1, th, 'p', { panel: '(c)', legend: false });
        return hh; } };
  }

  let segAlign;
  SL.pages.compare = {
    init() {
      map = SL.mapWidget('cmMap', (w, def) => SL.fitH($('cmMap'), 84, 320, 760, def));
      const tot = () => SL.fitH($('cmWind'), 30, 330, 760, 480);
      windM = SL.mount('cmWind', () => Math.round(tot() * 0.48), () => {}); presM = SL.mount('cmPres', () => tot() - Math.round(tot() * 0.48), () => {});
      const fill = () => { SL.fillStormSelect($('cmA'), st.min, st.a && st.a.id); SL.fillStormSelect($('cmB'), st.min, st.b && st.b.id); };
      SL.seg('cmMin', v => { st.min = +v; fill(); });
      SL.seg('cmAg', v => { st.ag = v; renderTS(); });
      segAlign = SL.seg('cmAlign', v => { st.align = v; renderTS(); });
      $('cmA').onchange = e => { st.a = SL.byId.get(e.target.value); render(); };
      $('cmB').onchange = e => { st.b = SL.byId.get(e.target.value); render(); };
      $('cmSwap').onclick = () => { [st.a, st.b] = [st.b, st.a]; render(); };
      registerFigures();
      st.a = SL.findStorm('Mocha', 2023) || SL.storms[SL.storms.length - 1];
      st.b = SL.findStorm('Sidr', 2007) || SL.storms[0];
      fill(); this.ready = render();
    },
    refresh() { if (map) render(); },
    show() { if (map && map.opts) map.update(map.opts, false); windM && windM.render(); presM && presM.render(); }
  };
})(window.SL);
