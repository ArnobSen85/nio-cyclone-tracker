/* NIO Cyclone Tracker — month-wise and year-wise climatology + cyclone finder */
(function (SL) {
  'use strict';
  const st = { from: 1982, to: 2026, min: 0, mode: 'tot' };
  const cf = { months: new Set([5, 10, 11]) };   // track finder (years and category come from st)
  let monM, yrM, heatM, lfM, cfMonM, map, genM;
  const $ = SL.$;
  const MINNAME = ['D+', '', 'CS+', 'SCS+', 'VSCS+'];

  const filt = () => SL.storms.filter(s => s.year >= st.from && s.year <= st.to && s.r >= st.min && SL.keep(s));
  const years = () => d3.range(st.from, st.to + 1);
  const groupsFor = min => SL.GROUPS.filter(g => g.key === 'D' ? min <= 1 : g.key === 'CS' ? min <= 2 : g.key === 'SCS' ? min <= 3 : true);

  function compute() {
    const ss = filt(), ys = years(), G = groupsFor(st.min);
    const month = G.map(g => d3.range(12).map(m => ss.filter(s => s.month === m + 1 && g.test(s.r)).length));
    const year = G.map(g => ys.map(y => ss.filter(s => s.year === y && g.test(s.r)).length));
    const tot = ys.map(y => ss.filter(s => s.year === y).length);
    const run = tot.map((_, i) => i < 2 || i > tot.length - 3 ? null : d3.mean(tot.slice(i - 2, i + 3)));
    const heat = ys.map(y => d3.range(12).map(m => ss.filter(s => s.year === y && s.month === m + 1).length));
    const lfc = d3.rollups(ss.filter(s => s.lf), v => v.length,
      s => s.lf.replace('India-Bangladesh border', 'India–Bangladesh border*').replace('Bangladesh-Myanmar border', 'Bangladesh–Myanmar border*')).sort((a, b) => b[1] - a[1]);
    return { ss, ys, G, month, year, tot, run, heat, lfc };
  }
  function facts(c) {
    const n = c.ys.length, ss = c.ss;
    const mtot = d3.range(12).map(m => ss.filter(s => s.month === m + 1).length), mi = d3.maxIndex(mtot);
    const bd = ss.filter(s => /Bangladesh/.test(s.lf)).length;
    const f = (k, v) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    $('clFacts').innerHTML = f('Cyclones', `${ss.length} <small>${MINNAME[st.min]} · ${st.from}–${st.to}</small>`) +
      f('Per year', `${(ss.length / n).toFixed(1)} <small>most: ${d3.max(c.tot)} in ${c.ys[d3.maxIndex(c.tot)]}</small>`) +
      f('Busiest month', `${SL.MON[mi]} <small>${mtot[mi]} cyclones</small>`) +
      f('Landfall in Bangladesh', `${bd} <small>incl. border areas</small>`);
  }
  function list(title, ss, show = true) {
    $('clListCard').style.display = show ? '' : 'none';
    $('clListTitle').textContent = `${title} (${ss.length})`;
    $('clList').innerHTML = '<tr><th>Cyclone</th><th>Formed</th><th>Category</th><th>Peak (kt)</th><th>Landfall</th></tr>' +
      ss.slice().sort((a, b) => b.form - a.form).slice(0, 500).map(s => `<tr class="click" data-id="${s.id}"><td>${s.name}</td><td>${SL.fmtDay(s.form)} ${s.year}</td>
        <td>${SL.catTag(s.cat)}</td><td>${s.pkI ?? s.pkJ ?? '–'}</td><td>${s.lf || '–'}</td></tr>`).join('');
    $('clList').querySelectorAll('tr.click').forEach(tr => tr.onclick = () => { SL.go(tr.dataset.id); });
  }
  function render() {
    const c = compute(), avg = st.mode === 'avg', n = c.ys.length;
    SL._clim = c; facts(c);
    monM.set((svg, W, H) => SL.drawBars(svg.append('g'), W, H, { theme: 'screen', labels: SL.MON, values: true, fmtV: v => avg ? v.toFixed(2) : v,
      stacks: c.G.map((g, k) => ({ values: c.month[k].map(v => avg ? v / n : v), color: g.scr })), yLabel: avg ? 'Systems per year' : 'Number of systems',
      onHover: (i, ev) => SL.showTip(`<div class="h">${SL.MON[i]} · ${st.from}–${st.to}</div>` + c.G.map((g, k) => `${g.label}: ${c.month[k][i]}`).join('<br>') +
        `<br><b>Total ${d3.sum(c.G, (g, k) => c.month[k][i])}</b> (${(d3.sum(c.G, (g, k) => c.month[k][i]) / n).toFixed(2)} per year)`, ev),
      onClick: i => list(`${SL.MON[i]} cyclones, ${st.from}–${st.to}`, c.ss.filter(s => s.month === i + 1)) }));
    yrM.set((svg, W, H) => SL.drawBars(svg.append('g'), W, H, { theme: 'screen', labels: c.ys.map(String), tickEvery: W < 600 ? 5 : n > 30 ? 4 : 2,
      stacks: c.G.map((g, k) => ({ values: c.year[k], color: g.scr })), line: { values: c.run, color: SL.THEME.screen.run }, yLabel: 'Number of systems',
      onHover: (i, ev) => SL.showTip(`<div class="h">${c.ys[i]} · ${c.tot[i]} systems</div>` + c.ss.filter(s => s.year === c.ys[i]).map(s => `${s.name} · ${s.cat} · ${SL.MON[s.month - 1]}`).join('<br>'), ev),
      onClick: i => list(`Cyclones of ${c.ys[i]}`, c.ss.filter(s => s.year === c.ys[i])) }));
    heatM.set((svg, W, H) => SL.drawHeat(svg.append('g'), W, H, { theme: 'screen', rows: c.ys.map(String), cols: SL.MON, values: c.heat,
      onHover: (i, j, ev) => { const ss = c.ss.filter(s => s.year === c.ys[i] && s.month === j + 1);
        SL.showTip(`<div class="h">${SL.MON[j]} ${c.ys[i]} · ${ss.length}</div>` + ss.map(s => `${s.name} · ${s.cat}`).join('<br>'), ev); },
      onClick: (i, j) => list(`${SL.MON[j]} ${c.ys[i]}`, c.ss.filter(s => s.year === c.ys[i] && s.month === j + 1)) }));
    lfM.set((svg, W, H) => SL.drawHBars(svg.append('g'), W, H, { theme: 'screen', labels: c.lfc.map(d => d[0]), values: c.lfc.map(d => d[1]), left: 196 }));
    const leg = c.G.map(g => `<span><i class="bx" style="background:${g.scr}"></i>${g.label}</span>`).join('');
    $('clLeg1').innerHTML = leg;
    $('clLeg2').innerHTML = leg + '<span><i class="ln" style="border-color:#1B2430"></i>5-year running mean</span>';
    $('clListCard').style.display = 'none';
  }
  function csv() {
    const c = compute(), rows = ['year,' + SL.MON.join(',') + ',total'];
    c.ys.forEach((y, i) => rows.push([y, ...c.heat[i], d3.sum(c.heat[i])].join(',')));
    rows.push(['total', ...d3.range(12).map(m => d3.sum(c.heat, r => r[m])), c.ss.length].join(','));
    SL.download(new Blob([rows.join('\n')], { type: 'text/csv' }), `BoB_systems_${MINNAME[st.min].replace('+', 'plus')}_${st.from}-${st.to}_year_month.csv`);
  }

  // ---------------------------------------------------------------- cyclone finder
  const monthText = () => { const m = [...cf.months].sort((a, b) => a - b);
    if (!m.length) return 'no month'; if (m.length === 12) return 'all months';
    return m.map(x => SL.MON[x - 1]).join(', '); };
  const cfStorms = () => SL.storms.filter(s => s.year >= st.from && s.year <= st.to && s.r >= st.min && SL.keep(s) && cf.months.has(s.month)).sort((a, b) => a.form - b.form);
  function chips() {
    $('cfMonths').innerHTML = SL.MON.map((m, i) => `<button data-m="${i + 1}" class="${cf.months.has(i + 1) ? 'on' : ''}">${m}</button>`).join('') +
      '<button data-m="all">All</button><button data-m="none">Clear</button>';
    $('cfMonths').querySelectorAll('button').forEach(b => b.onclick = () => {
      const v = b.dataset.m;
      if (v === 'all') d3.range(1, 13).forEach(m => cf.months.add(m)); else if (v === 'none') cf.months.clear();
      else { const m = +v; cf.months.has(m) ? cf.months.delete(m) : cf.months.add(m); }
      chips(); finder(); });
  }
  async function finder() {
    const ss = cfStorms(), few = ss.length <= 20, pal = SL.PALETTE.screen, G = groupsFor(st.min);
    const col = (s, k) => few ? pal[k % pal.length] : (G.find(g => g.test(s.r)) || SL.GROUPS[0]).scr;
    const nY = st.to - st.from + 1;
    $('cfSub').textContent = `${MINNAME[st.min]} cyclones formed in ${monthText()}, ${st.from}–${st.to}. Choose months below.`;
    const yrs = d3.rollups(ss, v => v, s => s.year).sort((a, b) => b[0] - a[0]);
    const strongest = ss.length ? ss.reduce((a, b) => ((b.pkI ?? 0) > (a.pkI ?? 0) ? b : a)) : null;
    const f = (k, v) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    $('cfFacts').innerHTML = f('Cyclones', `${ss.length} <small>${MINNAME[st.min]}</small>`) +
      f('Per year', `${(ss.length / nY).toFixed(2)} <small>${yrs.length} of ${nY} years had one</small>`) +
      f('Strongest (IMD)', strongest ? `${strongest.name} <small>${strongest.year} · ${strongest.pkI ?? '–'} kt · ${strongest.cat}</small>` : '–') +
      f('Bangladesh landfalls', `${ss.filter(s => /Bangladesh/.test(s.lf)).length} <small>of ${ss.filter(s => s.lf).length} landfalls</small>`);
    // month-wise totals
    const mc = d3.range(12).map(m => ss.filter(s => s.month === m + 1).length);
    cfMonM.set((svg, W, H) => SL.drawBars(svg.append('g'), W, H, { theme: 'screen', labels: SL.MON.map(m => m.slice(0, W < 420 ? 1 : 3)), values: true,
      stacks: G.map(g => ({ values: d3.range(12).map(m => ss.filter(s => s.month === m + 1 && g.test(s.r)).length), color: g.scr })), yLabel: 'Systems',
      onHover: (i, ev) => SL.showTip(`<div class="h">${SL.MON[i]} · ${mc[i]}</div>` + ss.filter(s => s.month === i + 1).map(s => `${s.name} (${s.year}) · ${s.cat}`).join('<br>'), ev) }));
    // year-wise totals with names
    $('cfYears').innerHTML = '<tr><th>Year</th><th>Total</th><th style="text-align:left">Cyclones</th></tr>' +
      (yrs.map(([y, v]) => `<tr><td>${y}</td><td>${v.length}</td><td>${v.map(s => `<a href="#explorer" data-id="${s.id}" style="text-decoration:none"><b>${s.name}</b></a> ${SL.catTag(s.cat)} <span style="color:var(--muted)">${SL.MON[s.month - 1]}</span>`).join(' · ')}</td></tr>`).join('') ||
        '<tr><td colspan="3" style="text-align:left;color:var(--muted)">No cyclones for this selection.</td></tr>');
    $('cfYears').querySelectorAll('a[data-id]').forEach(a => a.onclick = e => { e.preventDefault(); SL.go(a.dataset.id); });
    // map + names below
    const base = await SL.basemap('50m');
    map.update({ bbox: SL.BOB, base, cities: false,
      tracks: ss.map((s, k) => ({ s, markers: few, dates: false, landfall: false, color: col(s, k), ring: few ? col(s, k) : null, width: few ? 1.8 : 1.1, opacity: few ? 0.95 : 0.7, tag: few ? s.name : null })),
      onHover: (tr, i, ev) => SL.showTip(SL.pointTip(tr.s, tr.s.pts[i]), ev), onLeave: () => SL.hideTip() });
    $('cfNames').innerHTML = (few ? '' : G.map(g => `<span><i style="border-color:${g.scr}"></i><b>${g.label}</b></span>`).join('')) +
      ss.map((s, k) => `<span>${few ? `<i style="border-color:${col(s, k)}"></i>` : ''}${s.name} <span style="color:var(--muted)">(${SL.MON[s.month - 1]} ${s.year}, ${s.cat})</span></span>`).join('');
  }
  function cfCSV() {
    const rows = ['name,year,month,formed_utc,imd_class,peak_wind_imd_kt,peak_wind_jtwc_kt,min_pres_imd_hpa,landfall'];
    cfStorms().forEach(s => rows.push([`"${s.name}"`, s.year, SL.MON[s.month - 1], new Date(s.form).toISOString().slice(0, 16).replace('T', ' '), s.cat, s.pkI ?? '', s.pkJ ?? '', s.mpI ?? '', `"${s.lf || ''}"`].join(',')));
    SL.download(new Blob([rows.join('\n')], { type: 'text/csv' }), `BoB_cyclones_${monthText().replace(/[ ,]+/g, '-')}_${st.from}-${st.to}.csv`);
  }

  // ---------------------------------------------------------------- where cyclones form
  const SEAS = { pre: { m: [4, 5, 6], name: 'Pre-monsoon (Apr–Jun)', get c() { return SL.THEME.screen.seasPre; } }, mon: { m: [7, 8, 9], name: 'Monsoon (Jul–Sep)', get c() { return SL.THEME.screen.seasMon; } },
    post: { m: [10, 11, 12], name: 'Post-monsoon (Oct–Dec)', get c() { return SL.THEME.screen.seasPost; } }, win: { m: [1, 2, 3], name: 'Winter (Jan–Mar)', get c() { return SL.THEME.screen.seasWin; } } };
  const gen = { mode: 'pts', seas: 'all' };
  const seasOf = m => Object.keys(SEAS).find(k => SEAS[k].m.includes(m));
  const AREAS = [ // simple boxes, checked in order
    ['Head Bay (north of 18°N)', s => s.glat >= 18],
    ['Andaman Sea (east of 92°E)', s => s.glon >= 92],
    ['Southwest Bay (west of 86°E, south of 14°N)', s => s.glon < 86 && s.glat < 14],
    ['West-central Bay (west of 86°E)', s => s.glon < 86],
    ['Southeast Bay (south of 12°N)', s => s.glat < 12],
    ['Central Bay', () => true]];
  function genesis() {
    const ss = filt().filter(s => s.glat != null && (gen.seas === 'all' || SEAS[gen.seas].m.includes(s.month)));
    $('genSub').textContent = `${ss.length} ${MINNAME[st.min]} systems, ${st.from}–${st.to}${gen.seas === 'all' ? '' : ' · ' + SEAS[gen.seas].name}.`;
    genM.set((svg, W, H) => {
      const api = SL.drawMap(svg.append('g'), W, H, { theme: 'screen', base: SL._base, bbox: SL.BOB, cities: true, tracks: [] });
      const g = api.root.append('g'), th = SL.THEME.screen;
      if (gen.mode === 'grid') {
        const cells = d3.rollups(ss, v => v, s => `${Math.floor(s.glon / 2) * 2},${Math.floor(s.glat / 2) * 2}`), mx = d3.max(cells, c => c[1].length) || 1;
        const col = d3.scaleSequential(d3.interpolateRgb(th.heat0, th.heat1)).domain([1, mx]);
        cells.forEach(([k, v]) => { const [x0, y0] = k.split(',').map(Number), a = api.proj([x0, y0 + 2]), b = api.proj([x0 + 2, y0]);
          g.append('rect').attr('x', a[0]).attr('y', a[1]).attr('width', b[0] - a[0]).attr('height', b[1] - a[1]).attr('fill', col(v.length)).attr('opacity', 0.85)
            .attr('stroke', th.cellStroke).attr('stroke-width', 1).style('cursor', 'default')
            .on('mousemove', ev => SL.showTip(`<div class="h">${y0}–${y0 + 2}°N, ${x0}–${x0 + 2}°E</div><div><b>${v.length}</b> systems formed here</div><div class="tt">${v.slice(-6).map(s => s.name + ' ' + s.year).join(', ')}${v.length > 6 ? ' …' : ''}</div>`, ev))
            .on('mouseleave', SL.hideTip);
          if (b[0] - a[0] > 16) g.append('text').attr('x', (a[0] + b[0]) / 2).attr('y', (a[1] + b[1]) / 2 + 4).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', v.length / mx > 0.5 ? '#fff' : th.cellTxt).attr('pointer-events', 'none').text(v.length); });
        $('genLeg').innerHTML = `<span>1 <i style="display:inline-block;width:140px;height:10px;vertical-align:-1px;border-radius:2px;background:linear-gradient(90deg,${th.heat0},${th.heat1})"></i> ${mx} systems per 2° box</span>`;
      } else {
        ss.slice().sort((a, b) => a.r - b.r).forEach(s => { const p = api.proj([s.glon, s.glat]); if (!p) return;
          g.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', 3 + Math.max(0, s.r) * 0.9).attr('fill', SEAS[seasOf(s.month)].c).attr('fill-opacity', 0.8)
            .attr('stroke', th.cellStroke).attr('stroke-width', 1).style('cursor', 'pointer')
            .on('mousemove', ev => SL.showTip(`<div class="h">${s.name} (${s.year})</div><div class="tt">Formed ${SL.fmtFull(s.form)}</div><div>Peak <b style="color:${SL.CATCOL[s.cat]}">${s.cat}</b> · ${s.glat.toFixed(1)}°N ${s.glon.toFixed(1)}°E</div>`, ev))
            .on('mouseleave', SL.hideTip).on('click', () => SL.go(s.id)); });
        $('genLeg').innerHTML = Object.values(SEAS).map(v => `<span><i class="sw" style="background:${v.c}"></i>${v.name}</span>`).join('') + '<span style="color:var(--muted)">Larger dot = stronger peak</span>';
      }
      return api;
    });
    const tot = ss.length || 1;
    $('genTab').innerHTML = '<tr><th>Area</th><th>Systems</th><th>Share</th><th>Reached SCS+</th></tr>' + AREAS.map(([nm, f]) => {
      const v = ss.filter(s => AREAS.find(a => a[1](s))[0] === nm);
      return `<tr><td>${nm}</td><td>${v.length}</td><td>${Math.round(v.length / tot * 100)}%</td><td>${v.filter(s => s.r >= 3).length}</td></tr>`; }).join('');
  }

  function registerFigures() {
    const tag = () => `${MINNAME[st.min].replace('+', 'plus')}_${st.from}-${st.to}`;
    const legend = c => c.G.map(g => ({ name: g.label, color: g.pub }));
    SL.FIG['cl-month'] = { title: 'Monthly frequency', width: '3.5', name: () => `BoB_monthly_frequency_${tag()}`,
      build: (svg, W, th) => { const c = compute(), avg = st.mode === 'avg', n = c.ys.length, H = Math.round(W * 0.66);
        SL.drawBars(svg.append('g'), W, H, { theme: th, labels: SL.MON.map(m => m[0]), stacks: c.G.map((g, k) => ({ values: c.month[k].map(v => avg ? v / n : v), color: g.pub })),
          yLabel: avg ? 'Systems per year' : 'Number of systems', xLabel: `Month of formation (${st.from}–${st.to})`, legend: legend(c), legendLeft: true }); return H; } };
    SL.FIG['cl-year'] = { title: 'Annual frequency', width: '7.2', name: () => `BoB_annual_frequency_${tag()}`,
      build: (svg, W, th) => { const c = compute(), H = Math.round(W * 0.36);
        SL.drawBars(svg.append('g'), W, H, { theme: th, labels: c.ys.map(String), tickEvery: c.ys.length > 30 ? 4 : 2, stacks: c.G.map((g, k) => ({ values: c.year[k], color: g.pub })),
          line: { values: c.run, color: '#000' }, yLabel: 'Number of systems', xLabel: 'Year', legend: [...legend(c), { name: '5-yr running mean', color: '#000', line: true }], legendLeft: true }); return H; } };
    SL.FIG['cl-heat'] = { title: 'Year × month table', width: '5.5', name: () => `BoB_year_month_${tag()}`,
      build: (svg, W, th) => { const c = compute(), H = Math.max(260, c.ys.length * 12 + 30);
        SL.drawHeat(svg.append('g'), W, H, { theme: th, rows: c.ys.map(String), cols: SL.MON, values: c.heat }); return H; } };
    SL.FIG['cl-lf'] = { title: 'Landfall by country', width: '3.5', name: () => `BoB_landfall_country_${tag()}`,
      build: (svg, W, th) => { const c = compute(), H = 30 + c.lfc.length * 22;
        SL.drawHBars(svg.append('g'), W, H, { theme: th, labels: c.lfc.map(d => d[0]), values: c.lfc.map(d => d[1]), left: 170 }); return H; } };
    SL.FIG['cl-map'] = { title: 'Cyclone tracks (finder selection)', width: '5.5', name: () => `BoB_tracks_${monthText().replace(/[ ,]+/g, '-')}_${st.from}-${st.to}`,
      build: (svg, W, th) => SL.figTrackList(svg.append('g'), W, th, { base: SL._baseHi || SL._base, bbox: SL.BOB, storms: cfStorms(),
        title: `Bay of Bengal cyclone tracks (${MINNAME[st.min]}), ${monthText()} ${st.from}–${st.to}`, subtitle: '' }) };
  }

  SL.pages.climatology = {
    init() {
      const maxY = d3.max(SL.storms, s => s.year); st.to = maxY;
      const opts = d3.range(1982, maxY + 1).map(y => `<option value="${y}">${y}</option>`).join('');
      ['clFrom', 'clTo'].forEach(id => { $(id).innerHTML = opts; });
      $('clFrom').value = st.from; $('clTo').value = st.to;
      const all = () => { render(); finder(); genesis(); };
      $('clFrom').onchange = e => { st.from = Math.min(+e.target.value, st.to); $('clFrom').value = st.from; all(); };
      $('clTo').onchange = e => { st.to = Math.max(+e.target.value, st.from); $('clTo').value = st.to; all(); };
      SL.seg('clMin', v => { st.min = +v; all(); });
      SL.seg('clMode', v => { st.mode = v; render(); });
      SL.seg('clLand', v => SL.setLand(v === '1'));
      $('clCSV').onclick = csv; $('cfCSV').onclick = cfCSV;
      $('clListClose').onclick = () => { $('clListCard').style.display = 'none'; };
      monM = SL.mount('clMonth', 320, () => {}); yrM = SL.mount('clYear', 320, () => {});
      heatM = SL.mount('clHeat', () => Math.max(300, (st.to - st.from + 1) * 17 + 30), () => {});
      lfM = SL.mount('clLF', () => 24 + (SL._clim ? SL._clim.lfc.length : 6) * 26, () => {});
      cfMonM = SL.mount('cfMonth', 190, () => {});
      map = SL.mapWidget('clMap');
      genM = SL.mount('genMap', w => Math.round(Math.max(340, Math.min(640, w * SL.mercAspect(SL.BOB)))), () => {});
      SL.seg('genMode', v => { gen.mode = v; genesis(); }); SL.seg('genSeas', v => { gen.seas = v; genesis(); });
      SL.subtabs('clTabs', v => { $('clListCard').style.display = 'none';
        ({ month: [monM], year: [yrM], heat: [heatM], lf: [lfM], finder: [cfMonM], gen: [genM] })[v].forEach(m => m.render());
        if (v === 'finder' && map.opts) map.update(map.opts, false); });
      registerFigures(); chips(); render(); finder(); genesis();
    },
    refresh() { if (monM) { render(); finder(); genesis(); } },
    show() { [monM, yrM, heatM, lfM, cfMonM, genM].forEach(m => m.render()); if (map.opts) map.update(map.opts, false); }
  };
})(window.SL);
