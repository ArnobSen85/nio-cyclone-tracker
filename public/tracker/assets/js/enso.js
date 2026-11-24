/* NIO Cyclone Tracker — ENSO and Bay of Bengal cyclones */
(function (SL) {
  'use strict';
  const WIN = { post: { m: [10, 11, 12], name: 'post-monsoon (Oct–Dec)', short: 'post-monsoon' }, pre: { m: [4, 5, 6], name: 'pre-monsoon (Apr–Jun)', short: 'pre-monsoon' },
    mon: { m: [7, 8, 9], name: 'monsoon (Jul–Sep)', short: 'monsoon' }, all: { m: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], name: 'whole year', short: 'year' } };
  const st = { win: 'post', min: 2, year: null, mmode: 'rate' };
  let oniM, barM, monM, map, years = [];
  const $ = SL.$;
  const PH = ['EN', 'N', 'LN'], MINNAME = ['D+', '', 'CS+', 'SCS+', 'VSCS+'];

  // ENSO phase of a year for the selected season window: majority of its 3-month seasons
  function yearPhase(y) {
    const cs = WIN[st.win].m.map(m => SL.ensoAt(y, m)).filter(c => c.ph);
    if (!cs.length) return { ph: null, oni: null, n: 0 };
    const cnt = { EN: 0, N: 0, LN: 0 }; cs.forEach(c => cnt[c.ph]++);
    const ph = cnt.EN > cs.length / 2 ? 'EN' : cnt.LN > cs.length / 2 ? 'LN' : 'N';
    return { ph, oni: d3.mean(cs, c => c.oni), n: cs.length, partial: cs.length < WIN[st.win].m.length };
  }
  function data() {
    const w = WIN[st.win];
    const storms = SL.storms.filter(s => s.r >= st.min && SL.keep(s) && w.m.includes(s.month));
    storms.forEach(s => { s._ph = SL.ensoAt(s.year, s.month).ph || 'NA'; });
    const per = years.map(y => { const o = { EN: 0, N: 0, LN: 0, NA: 0 }; storms.filter(s => s.year === y).forEach(s => o[s._ph]++); return o; });
    const slots = { EN: 0, N: 0, LN: 0 };
    years.forEach(y => w.m.forEach(m => { const e = SL.ensoAt(y, m); if (e.ph) slots[e.ph]++; }));
    return { storms, per, slots };
  }
  function cards(d) {
    const w = WIN[st.win], n = w.m.length;
    $('enCards').innerHTML = ['EN', 'LN', 'N'].map(ph => {
      const ss = d.storms.filter(s => s._ph === ph), seas = d.slots[ph] / n, rate = d.slots[ph] ? ss.length / seas : null;
      const sev = ss.filter(s => s.r >= 3).length;
      return `<div class="phasecard ${ph}"><div class="k">${SL.PHNAME[ph]}</div>
        <div class="big">${rate == null ? '–' : rate.toFixed(1)}<small> cyclones per ${w.short} season</small></div>
        <div class="line">${ss.length} cyclones in ${seas.toFixed(0)} seasons · ${ss.length ? Math.round(sev / ss.length * 100) : 0}% became SCS or stronger</div></div>`; }).join('');
  }
  // ---------------------------------------------------------------- ENSO years and their cyclones
  function classRows() {
    const w = WIN[st.win];
    return years.slice().reverse().map(y => { const yp = yearPhase(y);
      const ss = SL.storms.filter(s => s.year === y && s.r >= st.min && SL.keep(s) && w.m.includes(s.month));
      return { y, ...yp, ss }; });
  }
  function classTable() {
    const rows = classRows(), w = WIN[st.win];
    $('enClassSub').textContent = `Each year takes the ENSO phase of most of its ${w.name}. ${MINNAME[st.min]} cyclones of that season are listed. Click a year to see its tracks.`;
    ['EN', 'LN', 'N'].forEach(ph => {
      const rs = rows.filter(r => r.ph === ph), nst = d3.sum(rs, r => r.ss.length);
      $('enYr' + ph).innerHTML = `<div class="hint" style="margin:6px 10px">${rs.length} years · ${nst} systems · ${rs.length ? (nst / rs.length).toFixed(2) : '–'} per year</div>` +
        rs.map(r => `<div class="yrrow ${r.ss.length ? '' : 'none'}" data-y="${r.y}"><div class="y">${r.y}<small>ONI ${r.oni > 0 ? '+' : ''}${r.oni.toFixed(1)}${r.partial ? '*' : ''}</small></div>
          <div class="n">${r.ss.length ? r.ss.map(s => `<b>${s.name}</b> ${SL.catTag(s.cat)} <span style="color:var(--muted)">${SL.MON[s.month - 1]}</span>`).join(' · ') : 'no system'}</div></div>`).join('');
    });
    document.querySelectorAll('.yrrow').forEach(el => el.onclick = () => showYear(+el.dataset.y));
  }
  function classCSV() {
    const rows = ['year,enso_phase,mean_oni,n_systems,systems'];
    classRows().forEach(r => rows.push([r.y, r.ph ? SL.PHNAME[r.ph] : 'n/a', r.oni == null ? '' : r.oni.toFixed(2), r.ss.length,
      '"' + r.ss.map(s => `${s.name} (${s.cat}; ${SL.MON[s.month - 1]})`).join('; ') + '"'].join(',')));
    SL.download(new Blob([rows.join('\n')], { type: 'text/csv' }), `BoB_ENSO_years_${st.win}_${MINNAME[st.min].replace('+', 'plus')}.csv`);
  }
  // ---------------------------------------------------------------- month-wise formation by phase
  function monthData() {
    const ss = SL.storms.filter(s => s.r >= st.min && SL.keep(s));
    const out = { EN: [], LN: [], N: [] };
    d3.range(12).forEach(m => {
      const slots = { EN: 0, N: 0, LN: 0 }; years.forEach(y => { const e = SL.ensoAt(y, m + 1); if (e.ph) slots[e.ph]++; });
      ['EN', 'LN', 'N'].forEach(ph => { const c = ss.filter(s => s.month === m + 1 && SL.ensoAt(s.year, s.month).ph === ph).length;
        out[ph].push({ c, slots: slots[ph], v: st.mmode === 'rate' ? (slots[ph] ? c / slots[ph] : 0) : c }); });
    });
    return out;
  }
  function monthChart() {
    const md = monthData(), th = SL.THEME.screen;
    $('enMonthSub').textContent = `${MINNAME[st.min]} cyclones, ${years[0]}–${years[years.length - 1]} · ${st.mmode === 'rate' ? 'average per year' : 'total number'}.`;
    monM.set((svg, W, H) => SL.drawBars(svg.append('g'), W, H, { theme: 'screen', labels: SL.MON, grouped: true,
      stacks: [{ values: md.EN.map(d => d.v), color: th.en }, { values: md.LN.map(d => d.v), color: th.ln }, { values: md.N.map(d => d.v), color: th.nt }],
      yLabel: st.mmode === 'rate' ? 'Systems per year' : 'Number of systems',
      onHover: (i, ev) => SL.showTip(`<div class="h">${SL.MON[i]}</div>` + ['EN', 'LN', 'N'].map(ph => `<span class="pill ${ph}">${SL.PHNAME[ph]}</span> ${md[ph][i].c} systems in ${md[ph][i].slots} years` +
        (md[ph][i].slots ? ` = ${(md[ph][i].c / md[ph][i].slots).toFixed(2)} / yr` : '')).join('<br>'), ev) }));
  }
  // ---------------------------------------------------------------- render
  function render() {
    const d = data(), th = SL.THEME.screen, w = WIN[st.win];
    $('enSub').textContent = `Top: ONI (°C). Bottom: ${MINNAME[st.min]} cyclones of the ${w.name}, coloured by ENSO phase.`;
    cards(d);
    oniM.set((svg, W, H) => SL.drawONI(svg.append('g'), W, H, { theme: 'screen', years,
      onHover: (y, k, ev) => { const c = (SL.enso.table[String(y)] || [])[k];
        SL.showTip(`<div class="h">${SL.enso.seasons[k]} ${y}</div>${c ? `ONI ${c[0] > 0 ? '+' : ''}${c[0]} °C · <span class="pill ${c[1]}">${SL.PHNAME[c[1]]}</span>` : 'No data'}`, ev); } }));
    const sel = years.indexOf(st.year);
    barM.set((svg, W, H) => SL.drawBars(svg.append('g'), W, H, { theme: 'screen', labels: years.map(String), tickEvery: W < 700 ? 5 : 2,
      stacks: [{ values: d.per.map(o => o.EN), color: th.en }, { values: d.per.map(o => o.N), color: th.nt }, { values: d.per.map(o => o.LN), color: th.ln }, { values: d.per.map(o => o.NA), color: SL.THEME.screen.naStack }],
      yLabel: 'Number of systems', highlight: sel >= 0 ? sel : null,
      onHover: (i, ev) => { const y = years[i], ss = d.storms.filter(s => s.year === y);
        SL.showTip(`<div class="h">${y} · ${ss.length} system${ss.length === 1 ? '' : 's'}</div>` + (ss.map(s => `${s.name} · ${s.cat} · ${SL.MON[s.month - 1]} <span class="pill ${s._ph}">${SL.PHNAME[s._ph] || 'n/a'}</span>`).join('<br>') || 'None'), ev); },
      onClick: i => showYear(years[i]) }));
    classTable(); monthChart(); year();
  }
  async function year() {
    const y = st.year, all = SL.storms.filter(s => s.year === y && s.r >= st.min && SL.keep(s)), yp = yearPhase(y);
    $('enYearTitle').textContent = `Cyclones of ${y}`; $('enYearSel').value = y;
    $('enYearSub').innerHTML = `${all.length} ${MINNAME[st.min]} cyclone${all.length === 1 ? '' : 's'} in the whole year · ${WIN[st.win].short} season: ` +
      (yp.ph ? `<span class="pill ${yp.ph}">${SL.PHNAME[yp.ph]}</span> ONI ${yp.oni > 0 ? '+' : ''}${yp.oni.toFixed(1)}` : 'ONI not yet available');
    $('enList').innerHTML = '<tr><th>Cyclone</th><th>Formed</th><th>Category</th><th>Peak (kt)</th><th>ONI</th><th>Landfall</th></tr>' +
      all.map(s => { const e = SL.ensoAt(s.year, s.month);
        return `<tr class="click" data-id="${s.id}"><td>${s.name}</td><td>${SL.fmtDay(s.form)}</td><td>${SL.catTag(s.cat)}</td><td>${s.pkI ?? s.pkJ ?? '–'}</td>
          <td>${e.ph ? `<span class="pill ${e.ph}">${e.oni > 0 ? '+' : ''}${e.oni}</span>` : '–'}</td><td>${s.lf || '–'}</td></tr>`; }).join('');
    $('enList').querySelectorAll('tr.click').forEach(tr => tr.onclick = () => { SL.go(tr.dataset.id); });
    const base = await SL.basemap('50m'), pal = SL.PALETTE.screen;
    map.update({ bbox: SL.BOB, base, tracks: all.map((s, k) => ({ s, dates: false, tag: s.name, color: pal[k % pal.length], ring: pal[k % pal.length], width: 1.8 })),
      onHover: (tr, i, ev) => SL.showTip(SL.pointTip(tr.s, tr.s.pts[i]), ev), onLeave: () => SL.hideTip() });
    $('enMapLeg').innerHTML = all.map((s, k) => `<span><i class="ln" style="border-color:${pal[k % pal.length]}"></i>${s.name} <span style="color:var(--muted)">${s.cat}, ${SL.MON[s.month - 1]}</span></span>`).join('') || '<span>No systems</span>';
  }

  let tabs;
  function showYear(y) { st.year = y; tabs.set('map'); render(); }

  function registerFigures() {
    SL.FIG['en-chart'] = { title: 'ONI and cyclone counts', width: '7.2', name: () => `BoB_ENSO_${st.win}_${MINNAME[st.min].replace('+', 'plus')}`,
      build: (svg, W, th) => { const d = data(), h1 = Math.round(W * 0.2), h2 = Math.round(W * 0.3);
        SL.drawONI(svg.append('g'), W, h1, { theme: th, years, panel: '(a)' });
        SL.drawBars(svg.append('g').attr('transform', `translate(0,${h1 + 4})`), W, h2, { theme: th, labels: years.map(String), tickEvery: 4,
          stacks: [{ values: d.per.map(o => o.EN), color: th.en }, { values: d.per.map(o => o.N), color: th.nt }, { values: d.per.map(o => o.LN), color: th.ln }],
          yLabel: 'Number of systems', xLabel: 'Year', panel: '(b)', legendLeft: true, yMax: Math.max(3, d3.max(d.per, o => o.EN + o.N + o.LN)) * 1.55,
          legend: [{ name: 'El Niño', color: th.en }, { name: 'Neutral', color: th.nt }, { name: 'La Niña', color: th.ln }] });
        return h1 + h2 + 8; } };
    SL.FIG['en-month'] = { title: 'Month-wise formation by ENSO phase', width: '5.5', name: () => `BoB_monthly_formation_by_ENSO_${MINNAME[st.min].replace('+', 'plus')}`,
      build: (svg, W, th) => { const md = monthData(), H = Math.round(W * 0.55);
        const mx = d3.max(['EN', 'LN', 'N'].flatMap(ph => md[ph].map(d => d.v)));
        SL.drawBars(svg.append('g'), W, H, { theme: th, labels: SL.MON.map(m => m[0]), grouped: true, yMax: mx * 1.4,
          stacks: [{ values: md.EN.map(d => d.v), color: th.en }, { values: md.LN.map(d => d.v), color: th.ln }, { values: md.N.map(d => d.v), color: th.nt }],
          yLabel: st.mmode === 'rate' ? 'Systems per year' : 'Number of systems', xLabel: `Month of formation (${years[0]}–${years[years.length - 1]})`,
          legend: [{ name: 'El Niño', color: th.en }, { name: 'La Niña', color: th.ln }, { name: 'Neutral', color: th.nt }], legendLeft: true }); return H; } };
    SL.FIG['en-map'] = { title: 'Tracks of the selected year', width: '3.5', name: () => `BoB_tracks_${st.year}`,
      build: (svg, W, th) => { const yp = yearPhase(st.year);
        return SL.figTrackList(svg.append('g'), W, th, { base: SL._baseHi || SL._base, bbox: SL.BOB, title: `Bay of Bengal cyclones, ${st.year}`,
          subtitle: yp.ph ? `${SL.PHNAME[yp.ph]} ${WIN[st.win].short} season` : '', storms: SL.storms.filter(s => s.year === st.year && s.r >= st.min && SL.keep(s)) }); } };
  }

  SL.pages.enso = {
    init() {
      years = d3.range(SL.meta.first || 1982, d3.max(SL.storms, s => s.year) + 1);
      oniM = SL.mount('enONI', 150, () => {}); barM = SL.mount('enBars', 260, () => {}); monM = SL.mount('enMonth', 320, () => {}); map = SL.mapWidget('enMap');
      tabs = SL.subtabs('enTabs', v => { if (v === 'years') { oniM.render(); barM.render(); } else if (v === 'month') monM.render(); else if (v === 'map' && map.opts) map.update(map.opts, false); });
      $('enYearSel').innerHTML = years.slice().reverse().map(y => `<option value="${y}">${y}</option>`).join('');
      $('enYearSel').onchange = e => { st.year = +e.target.value; render(); };
      SL.seg('enWin', v => { st.win = v; render(); });
      SL.seg('enMin', v => { st.min = +v; render(); });
      SL.seg('enLand', v => SL.setLand(v === '1'));
      SL.seg('enMonthMode', v => { st.mmode = v; monthChart(); });
      $('enClassCSV').onclick = classCSV;
      registerFigures();
      st.year = d3.max(SL.storms, s => s.year);
      render();
    },
    refresh() { if (oniM) render(); },
    show() { oniM.render(); barM.render(); monM.render(); if (map.opts) map.update(map.opts, false); }
  };
})(window.SL);
