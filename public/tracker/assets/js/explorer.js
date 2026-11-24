/* NIO Cyclone Tracker — Cyclone explorer page */
(function (SL) {
  'use strict';
  const st = { s: null, ag: 'I', align: 'date', grey: '1', min: 2, idx: null, play: null, color: 'cls' };
  let map, windM, presM, apis = {}, xs = [];
  const $ = SL.$;

  function xOf(t, r) { return st.align === 'date' ? t : (t - r) / SL.H; }

  function renderTS() {
    const s = st.s, ag = st.ag, alt = ag === 'I' ? 'J' : 'I';
    let r0 = SL.ref(s, st.align, ag);
    if (r0 == null) { SL.toast('No landfall in the record — showing dates'); st.align = 'date'; segAlign.set('date'); r0 = 0; }
    xs = s.pts.map(p => xOf(p[0], r0));
    const main = k => s.pts.map((p, i) => [xs[i], k === 'w' ? SL.W(p, ag) : SL.P(p, ag), i]);
    const other = k => s.pts.map((p, i) => [xs[i], k === 'w' ? SL.W(p, alt) : SL.P(p, alt), i]);
    const greys = [];
    if (st.align !== 'date' && st.grey === '1') SL.storms.forEach(o => { if (o === s || o.r < 2) return; const r = SL.ref(o, st.align, ag); if (r == null) return;
      greys.push({ w: o.pts.map(p => [(p[0] - r) / SL.H, SL.W(p, ag)]), p: o.pts.map(p => [(p[0] - r) / SL.H, SL.P(p, ag)]) }); });
    let xd;
    if (st.align === 'date') xd = [Math.floor(s.pts[0][0] / SL.DAY) * SL.DAY, Math.ceil(s.pts[s.pts.length - 1][0] / SL.DAY) * SL.DAY];
    else xd = [Math.floor((d3.min(xs) - 12) / 24) * 24, Math.ceil((d3.max(xs) + 12) / 24) * 24];
    const lf = SL.lfPoint(s), vl = lf ? [{ x: xOf(lf[0], r0), label: 'Landfall' }] : [];
    const spans = SL.riSpans(s, ag).map(([a, b]) => [xOf(a, r0), xOf(b, r0)]);
    const th = SL.THEME.screen;
    const draw = (k) => (svg, w, h) => {
      const series = [...greys.map(g => ({ pts: k === 'w' ? g.w : g.p, color: th.grey, grey: true, width: 1 })),
        { pts: other(k), color: SL.THEME.screen.other, width: 1.4, dash: '5,3' },
        { pts: main(k), color: th.A, width: 2.6, area: k === 'w' }];
      const api = SL.drawSeries(svg.append('g'), w, h, { theme: 'screen', kind: k === 'w' ? 'wind' : 'pres', series, xType: st.align === 'date' ? 'time' : 'hours',
        xDomain: xd, thresholds: k === 'w', vlines: vl, spans, spanLabel: null, showX: k !== 'w',
        yLabel: k === 'w' ? 'Max sustained wind (kt)' : 'Central pressure (hPa)',
        yDomain: k === 'w' ? null : presDomain(s, greys) });
      api.root.append('rect').attr('width', api.iw).attr('height', api.ih).attr('fill', 'transparent')
        .on('mousemove', ev => { const [mx] = d3.pointer(ev); hoverX(api.x.invert(mx), ev); })
        .on('mouseleave', () => { SL.hideTip(); });
      apis[k] = api; return api;
    };
    windM.set(draw('w')); presM.set(draw('p'));
    const nm = ag === 'I' ? 'IMD · 3-min wind' : 'JTWC · 1-min wind', on = ag === 'I' ? 'JTWC' : 'IMD';
    $('exKey').innerHTML = `<span><i style="border-color:var(--a)"></i>${nm} (selected)</span><span><i class="dash" style="border-color:#7A8494"></i>${on}</span>` +
      (lf ? '<span><i class="dash" style="border-color:var(--acc);width:0;height:12px;border-top:0;border-left:1.5px dashed var(--acc);vertical-align:-1px"></i>Landfall</span>' : '') +
      (spans.length ? '<span><i style="border:0;width:14px;height:10px;background:rgba(237,161,0,.25);vertical-align:-1px"></i>Rapid intensification</span>' : '') +
      (greys.length ? `<span><i style="border-color:rgba(122,132,148,.4)"></i>${greys.length} other CS+ cyclones</span>` : '');
    $('exGreyCtl').style.display = st.align === 'date' ? 'none' : '';
    if (st.idx != null) setIdx(st.idx, true);
  }
  function presDomain(s, greys) {
    const v = [...s.pts.flatMap(p => [p[4], p[6]]), ...greys.flatMap(g => g.p.map(d => d[1]))].filter(x => x != null);
    if (!v.length) return [960, 1010];
    return [Math.floor((d3.min(v) - 4) / 10) * 10, Math.ceil((d3.max(v) + 2) / 5) * 5];
  }
  function hoverX(xv, ev) {
    let bi = 0, bd = Infinity; xs.forEach((v, i) => { const d = Math.abs(v - xv); if (d < bd) { bd = d; bi = i; } });
    setIdx(bi); SL.showTip(SL.pointTip(st.s, st.s.pts[bi], st.ag), ev);
  }
  function setIdx(i) {
    const s = st.s, p = s.pts[i]; if (!p) return; st.idx = i;
    const w = SL.val(p, st.ag, 'w'), pr = SL.val(p, st.ag, 'p'), c = SL.ptCat(p);
    const tag = r => r.fb ? `<span class="src">${r.src}</span>` : '';
    $('exRT').innerHTML = SL.fmtHM(p[0]);
    $('exRW').innerHTML = w.v == null ? '–' : `${w.v}<small>kt</small>${tag(w)}`;
    $('exRP').innerHTML = pr.v == null ? '–' : `${pr.v}<small>hPa</small>${tag(pr)}`;
    $('exRC').innerHTML = c ? `<span title="${SL.CATNAME[c.c]}">${SL.catTag(c.c)}</span>${c.est ? '<span class="src">est.</span>' : ''}` : '–';
    map.cursor(p);
    const sw = SL.W(p, st.ag), sp = SL.P(p, st.ag);
    if (apis.w) apis.w.setFocus(xs[i], [{ x: xs[i], v: sw, color: SL.THEME.screen.A }]);
    if (apis.p) apis.p.setFocus(xs[i], [{ x: xs[i], v: sp, color: SL.THEME.screen.A }]);
  }
  function facts() {
    const s = st.s, t0 = s.pts[0][0], t1 = s.pts[s.pts.length - 1][0], lf = SL.lfPoint(s);
    const f = (k, v) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    $('exFacts').innerHTML =
      f('Peak category', `${SL.catTag(s.cat)} <small class="nl">${SL.CATNAME[s.cat] || ''}${s.catSrc && s.catSrc !== 'IMD' ? ' (est.)' : ''}${SL.isLand(s) ? ' · formed over land' : ''}</small>`) +
      f('Peak wind · IMD / JTWC', `${s.pkI ?? '–'} / ${s.pkJ ?? '–'} <small>kt</small>`) +
      f('Lowest pressure · IMD / JTWC', `${s.mpI ?? '–'} / ${s.mpJ ?? '–'} <small>hPa</small>`) +
      f('Duration', `${((t1 - t0) / SL.DAY).toFixed(1)} <small>days</small><small class="nl">${SL.fmtDay(t0)} – ${SL.fmtDay(t1)} ${s.year}</small>`) +
      f('Landfall', lf ? `${lf[9] || s.lf || '–'} <small class="nl">${SL.fmtHM(lf[0])} UTC</small>` : 'None') +
      f('Rapid intensification', (s.ri || s.riJ) ? `Yes <small class="nl">${s.dv24 != null ? `+${s.dv24} kt in 24 h (IMD)` : 'JTWC'}</small>` : 'No') + impacts(s);
  }
  // impacts from data/impacts.json (filled by the team, every number with a source)
  function impacts(s) {
    const m = SL.impacts[s.id] || SL.impacts[s.slug]; if (!m) return '';
    const n = v => typeof v === 'number' ? v.toLocaleString() : v;
    const parts = [m.deaths != null && `<b>${n(m.deaths)}</b> deaths`, m.evacuated != null && `<b>${n(m.evacuated)}</b> evacuated`,
      m.surge_m != null && `surge <b>${m.surge_m} m</b>`, m.damage_usd != null && `damage <b>US$ ${n(m.damage_usd)}</b>`].filter(Boolean).join(' · ');
    const src = (m.sources || []).map(x => `<a href="${x.url}" target="_blank" rel="noopener">${x.label}</a>`).join(', ');
    return `<div class="fact" style="grid-column:1/-1"><div class="k">Impacts${m.country ? ' · ' + m.country : ''}</div><div class="v" style="font-size:15px">${parts || '–'}${m.notes ? ` <small>${m.notes}</small>` : ''}</div>${src ? `<div class="hint">Sources: ${src}</div>` : ''}</div>`;
  }
  async function select(id) {
    st.s = SL.byId.get(id) || st.s; const s = st.s;
    if (st.play) togglePlay();
    $('exStorm').value = s.id;
    $('exMapTitle').textContent = `Track of ${SL.label(s)}`;
    await drawMap();
    st.idx = SL.peakIdx(s, st.ag);
    renderTS(); facts(); setIdx(st.idx);
    try { history.replaceState(null, '', '#' + s.slug); } catch (e) {}
    document.title = `${s.name} (${s.year}) · NIO Cyclone Tracker`;
  }
  async function drawMap(keepView) {
    const s = st.s, base = await SL.basemap('50m');
    const scale = SL.presScale([s], st.ag);
    const tr = st.color === 'pres' ? { s, colorBy: p => scale(SL.P(p, st.ag)) } : { s };
    map.update({ bbox: SL.bboxOf([s]), base, tracks: [tr],
      onHover: (t, i, ev) => { setIdx(i); SL.showTip(SL.pointTip(s, s.pts[i], st.ag), ev); }, onLeave: () => SL.hideTip() }, !keepView);
    legend(scale);
  }
  function togglePlay() {
    const b = $('exPlay');
    if (st.play) { clearInterval(st.play); st.play = null; b.textContent = '▶ Play'; return; }
    let i = 0; b.textContent = '❚❚ Pause';
    st.play = setInterval(() => { if (i >= st.s.pts.length) { clearInterval(st.play); st.play = null; b.textContent = '▶ Play'; return; } setIdx(i++); }, 200);
  }
  function legend(scale) {
    const lfk = '<span><i class="sw" style="background:transparent;border:2px solid var(--ink)"></i>Landfall</span>';
    if (st.color === 'pres' && scale) { const [lo, hi] = scale.domain;
      $('exLegend').innerHTML = `<span>Pressure (${st.ag === 'I' ? 'IMD' : 'JTWC'}) <b>${lo}</b> <i style="display:inline-block;width:150px;height:10px;vertical-align:-1px;border-radius:2px;background:linear-gradient(90deg,${d3.range(0, 1.01, .1).map(t => SL.jet(1 - t)).join(',')})"></i> <b>${hi}</b> hPa</span>` + lfk;
      return; }
    $('exLegend').innerHTML = SL.CATS.map(c => `<span title="${SL.CATNAME[c]} · ${SL.CATRANGE[c]}"><i class="sw" style="background:${SL.CATCOL[c]}"></i>${c}</span>`).join('') +
      `<span><i class="sw" style="background:${SL.CATCOL.NA}"></i>Low</span>` + lfk;
  }

  // ---------------------------------------------------------------- publication figures
  function pubSeriesFig(g, W, H, th, kind, o) {
    const s = st.s, I = s.pts.map(p => [p[0], kind === 'w' ? p[3] : p[4]]), J = s.pts.map(p => [p[0], kind === 'w' ? p[5] : p[6]]);
    const xd = [Math.floor(s.pts[0][0] / SL.DAY) * SL.DAY, Math.ceil(s.pts[s.pts.length - 1][0] / SL.DAY) * SL.DAY];
    const lf = SL.lfPoint(s), spans = SL.riSpans(s, 'I');
    const leg = [{ name: 'IMD (3-min)', color: '#000', marker: 'circle', markerSize: 9 },
      { name: 'JTWC (1-min)', color: '#C0392B', dash: '4,2', marker: 'square', markerSize: 8, markerFill: '#fff' }];
    if (spans.length && kind === 'w') leg.push({ name: 'Rapid intensification (IMD)', box: 'rgba(0,0,0,.12)' });
    return SL.drawSeries(g, W, H, { theme: th, kind: kind === 'w' ? 'wind' : 'pres', xType: 'time', xDomain: xd, thresholds: kind === 'w',
      series: [{ pts: I, color: '#000', marker: 'circle', markerSize: 9 }, { pts: J, color: '#C0392B', dash: '4,2', marker: 'square', markerSize: 8, markerFill: '#fff' }],
      vlines: lf ? [{ x: lf[0], label: 'Landfall' }] : [], spans, showX: o.showX !== false, xLabel: 'Date (dd/mm, UTC)',
      yLabel: kind === 'w' ? 'Maximum sustained wind (kt)' : 'Central pressure (hPa)', panel: o.panel,
      legend: o.legend === false ? null : leg, legendPos: kind === 'w' ? 'tl' : 'bl', yDomain: kind === 'w' ? null : presDomain(s, []) });
  }
  function registerFigures() {
    const nm = suf => () => `${SL.fileName(st.s)}_${suf}`;
    SL.FIG['ex-track'] = { title: 'Track map', width: '3.5', name: nm('track'),
      build: (svg, W, th) => SL.figTrack(svg.append('g'), W, th, { base: SL._baseHi || SL._base, bbox: SL.bboxOf([st.s]), tracks: [{ s: st.s }], ag: st.ag,
        title: `Cyclone ${st.s.name} (${st.s.year}) Track (${st.ag === 'J' ? 'JTWC' : 'IMD'})` }) };
    SL.FIG['ex-wind'] = { title: 'Wind time series', width: '3.5', name: nm('wind'),
      build: (svg, W, th) => { const H = Math.round(W * 0.62); pubSeriesFig(svg.append('g'), W, H, th, 'w', {}); return H; } };
    SL.FIG['ex-pres'] = { title: 'Pressure time series', width: '3.5', name: nm('pressure'),
      build: (svg, W, th) => { const H = Math.round(W * 0.62); pubSeriesFig(svg.append('g'), W, H, th, 'p', {}); return H; } };
    SL.FIG['ex-all'] = { title: 'Track, wind and pressure', width: '7.2', name: nm('track_wind_pressure'),
      build: (svg, W, th) => {
        const wl = Math.round(W * 0.45), gap = 14, wr = W - wl - gap;
        const h = SL.figTrack(svg.append('g'), wl, th, { base: SL._baseHi || SL._base, bbox: SL.bboxOf([st.s]), tracks: [{ s: st.s }], panel: '(a)', ag: st.ag });
        const hh = Math.max(h, 300), h1 = Math.round(hh * 0.47);
        pubSeriesFig(svg.append('g').attr('transform', `translate(${wl + gap},0)`), wr, h1, th, 'w', { panel: '(b)', showX: false });
        pubSeriesFig(svg.append('g').attr('transform', `translate(${wl + gap},${h1})`), wr, hh - h1, th, 'p', { panel: '(c)', legend: false });
        return hh; } };
  }

  let segAlign;
  SL.pages = SL.pages || {};
  SL.pages.explorer = {
    init() {
      map = SL.mapWidget('exMap', (w, def) => SL.fitH($('exMap'), 62, 320, 820, def));
      const tot = () => SL.fitH($('exWind'), 30, 330, 820, 480);
      windM = SL.mount('exWind', () => Math.round(tot() * 0.48), () => {}); presM = SL.mount('exPres', () => tot() - Math.round(tot() * 0.48), () => {});
      let lastH = innerHeight;
      addEventListener('resize', () => { if (Math.abs(innerHeight - lastH) > 20 && $('page-explorer').classList.contains('on')) { lastH = innerHeight; map.update(map.opts, false); windM.render(); presM.render(); if (st.idx != null) setIdx(st.idx); } });
      SL.seg('exMin', v => { st.min = +v; SL.fillStormSelect($('exStorm'), st.min, st.s.id); });
      SL.seg('exAg', v => { st.ag = v; renderTS(); if (st.color === 'pres') drawMap(true); });
      SL.seg('exColor', v => { st.color = v; drawMap(true); });
      segAlign = SL.seg('exAlign', v => { st.align = v; renderTS(); });
      SL.seg('exGrey', v => { st.grey = v; renderTS(); });
      $('exStorm').onchange = e => select(e.target.value);
      $('exPlay').onclick = togglePlay;
      $('exLink').onclick = () => SL.copy(SL.linkOf(st.s), 'Link copied: ' + SL.linkOf(st.s));
      $('exCSV').onclick = () => SL.download(new Blob([SL.stormCSV(st.s)], { type: 'text/csv' }), SL.fileName(st.s) + '.csv');
      registerFigures();
      SL.fillStormSelect($('exStorm'), st.min);
      const start = (SL._pending && SL.byId.get(SL._pending)) || SL.findStorm('Mocha', 2023) || SL.storms.filter(s => s.r >= 2).slice(-1)[0];
      SL._pending = null;
      st.s = start; return select(start.id);
    },
    refresh() { if (!map) return; drawMap(true); renderTS(); facts(); if (st.idx != null) setIdx(st.idx); },
    open(id) { if (!id) return; if (!map) { SL._pending = id; return; } select(id); },
    show() { map && map.opts && map.update(map.opts, false); windM && windM.render(); presM && presM.render(); if (st.idx != null) setIdx(st.idx); }
  };
})(window.SL);
