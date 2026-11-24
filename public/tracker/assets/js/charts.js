/* NIO Cyclone Tracker — D3 drawing functions. Every function draws into a <g> of a given
   size with a theme ('screen' dark interactive, or 'pub' journal style). */
(function (SL) {
  'use strict';
  let uid = 0;
  const T = th => typeof th === 'string' ? SL.THEME[th] : th;
  const txt = (sel, th, size, weight) => sel.attr('font-family', th.font).attr('font-size', size || th.fs).attr('fill', th.ink)
    .attr('font-weight', weight || null);

  // ================================================================ map
  SL.bboxOf = (storms, padLo = 3, padLa = 2.2, minW = 13, minH = 10) => {
    let lo0 = 1e9, lo1 = -1e9, la0 = 1e9, la1 = -1e9;
    storms.forEach(s => s.pts.forEach(p => { lo0 = Math.min(lo0, p[2]); lo1 = Math.max(lo1, p[2]); la0 = Math.min(la0, p[1]); la1 = Math.max(la1, p[1]); }));
    let cx = (lo0 + lo1) / 2, cy = (la0 + la1) / 2, w = Math.max(lo1 - lo0 + 2 * padLo, minW), h = Math.max(la1 - la0 + 2 * padLa, minH);
    return [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2];
  };
  SL.BOB = [78, 100, 4, 27];
  // aspect (height / width) of a lon-lat box in Mercator
  SL.mercAspect = b => { const p = d3.geoMercator().scale(100).translate([0, 0]);
    const a = p([b[0], b[3]]), c = p([b[1], b[2]]); return (c[1] - a[1]) / (c[0] - a[0]); };

  function niceStep(span) { return span > 40 ? 10 : span > 18 ? 5 : span > 8 ? 2 : 1; }
  function symbolPath(type, size) {
    const sy = { circle: d3.symbolCircle, square: d3.symbolSquare, triangle: d3.symbolTriangle, diamond: d3.symbolDiamond,
      star: d3.symbolStar, cross: d3.symbolCross, wye: d3.symbolWye }[type];
    if (sy) return d3.symbol(sy, size)();
    const r = Math.sqrt(size / 2.3);
    if (type === 'triangleDown') return d3.symbol(d3.symbolTriangle, size)().replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, x, y) => `${x},${-y}`);
    if (type === 'pentagon') { const pts = d3.range(5).map(k => { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; return [r * 1.15 * Math.cos(a), r * 1.15 * Math.sin(a)]; });
      return 'M' + pts.map(p => p.join(',')).join('L') + 'Z'; }
    return d3.symbol(d3.symbolCircle, size)();
  }
  SL.symbolPath = symbolPath;

  SL.drawMap = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub, id = 'clip' + (++uid);
    const m = pub ? { l: 36, r: 10, t: 8, b: 22 } : { l: 0, r: 0, t: 0, b: 0 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const b = o.bbox;
    const proj = d3.geoMercator().fitSize([iw, ih], { type: 'MultiPoint', coordinates: [[b[0], b[2]], [b[1], b[3]]] });
    if (o.transform) { const t = o.transform, [tx, ty] = proj.translate(); proj.scale(proj.scale() * t.k).translate([t.x + t.k * tx, t.y + t.k * ty]); }
    proj.clipExtent([[0, 0], [iw, ih]]);
    const path = d3.geoPath(proj);
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    root.append('clipPath').attr('id', id).append('rect').attr('width', iw).attr('height', ih);
    const body = root.append('g').attr('clip-path', `url(#${id})`);
    body.append('rect').attr('width', iw).attr('height', ih).attr('fill', th.sea);
    // land fill, coastline (solid) and country borders (dotted) — cartopy-like
    const base = o.base || {};
    const lf = (base.land && base.land.features) || [];
    const fillLand = o.landFill ?? !pub;
    if (fillLand) body.append('g').selectAll('path').data(lf).join('path').attr('d', path)
      .attr('fill', d => (!pub && d.properties && d.properties.name === 'Bangladesh') ? th.landHi : (pub ? '#F2F2F2' : th.land)).attr('stroke', 'none');
    if (base.coast) body.append('path').attr('d', path(base.coast)).attr('fill', 'none').attr('stroke', pub ? '#000' : th.coast)
      .attr('stroke-width', pub ? 0.6 : 1).attr('stroke-linejoin', 'round');
    if (base.borders) body.append('path').attr('d', path(base.borders)).attr('fill', 'none').attr('stroke', pub ? '#000' : th.border)
      .attr('stroke-width', pub ? 0.5 : 0.8).attr('stroke-dasharray', pub ? '1,1.6' : '2,2.5');
    // graticule
    const L = proj.invert([0, ih / 2])[0], R = proj.invert([iw, ih / 2])[0], B = proj.invert([iw / 2, ih])[1], Tt = proj.invert([iw / 2, 0])[1];
    const step = niceStep(Math.max(R - L, Tt - B));
    const lons = d3.range(Math.ceil(L / step) * step, R + 1e-9, step), lats = d3.range(Math.ceil(B / step) * step, Tt + 1e-9, step);
    const gg = body.append('g').attr('stroke', pub ? '#9A9A9A' : th.grat).attr('stroke-opacity', pub ? 0.9 : 1)
      .attr('stroke-width', pub ? 0.35 : 1).attr('stroke-dasharray', pub ? '2,3' : null);
    lons.forEach(x => { const px = proj([x, (B + Tt) / 2])[0]; gg.append('line').attr('x1', px).attr('x2', px).attr('y1', 0).attr('y2', ih); });
    lats.forEach(y => { const py = proj([(L + R) / 2, y])[1]; gg.append('line').attr('y1', py).attr('y2', py).attr('x1', 0).attr('x2', iw); });
    const fmtLon = x => `${Math.abs(x)}°${x >= 0 ? 'E' : 'W'}`, fmtLat = y => `${Math.abs(y)}°${y >= 0 ? 'N' : 'S'}`;
    // cities (screen)
    if (o.cities) {
      const cg = body.append('g');
      // skip a city's name where it would sit on a track point or date label (the square is still drawn)
      const busy = (o.tracks || []).flatMap(t => t.s.pts.map(q => proj([q[2], q[1]]))).filter(Boolean);
      const covered = (x, y, w) => busy.some(([px, py]) => px > x - 4 && px < x + w + 26 && py > y - 12 && py < y + 6);
      SL.CITIES.forEach(c => { const p = proj([c[1], c[2]]); if (!p || p[0] < 0 || p[0] > iw || p[1] < 0 || p[1] > ih) return;
        const hide = covered(p[0] + 5, p[1] + 3.5, c[0].length * 5.6);
        cg.append('rect').attr('x', p[0] - 2).attr('y', p[1] - 2).attr('width', 4).attr('height', 4).attr('fill', pub ? '#000' : th.muted);
        if (!hide) txt(cg.append('text').attr('x', p[0] + 5).attr('y', p[1] + 3.5).text(c[0]), th, pub ? th.fs * 0.78 : 10.5).attr('fill', pub ? '#333' : th.ink2)
          .attr('paint-order', pub ? null : 'stroke').attr('stroke', pub ? null : th.halo).attr('stroke-width', pub ? null : 3).attr('stroke-linejoin', 'round'); });
    }
    // tracks
    const trackG = body.append('g');
    const hits = [];
    (o.tracks || []).forEach((tr, ti) => {
      const s = tr.s, xy = s.pts.map(p => proj([p[2], p[1]]));
      const tg = trackG.append('g');
      if (!pub && tr.markers !== false) tg.append('path').attr('d', d3.line()(xy)).attr('fill', 'none').attr('stroke', th.halo).attr('stroke-opacity', 0.9)
        .attr('stroke-width', (tr.width || 2.6) + 3).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
      if (tr.colorBy) { // segments coloured by the value at their end point
        for (let i = 1; i < xy.length; i++) { const c = tr.colorBy(s.pts[i]) || tr.colorBy(s.pts[i - 1]) || '#999';
          tg.append('line').attr('x1', xy[i - 1][0]).attr('y1', xy[i - 1][1]).attr('x2', xy[i][0]).attr('y2', xy[i][1])
            .attr('stroke', c).attr('stroke-width', tr.width || (pub ? 2.2 : 2.6)).attr('stroke-linecap', 'round').attr('stroke-dasharray', tr.dash || null); }
      } else tg.append('path').attr('d', d3.line()(xy)).attr('fill', 'none').attr('stroke', tr.color || th.track)
        .attr('stroke-width', tr.width || (pub ? 1.0 : 1.7)).attr('stroke-opacity', tr.opacity ?? (pub ? 1 : 0.85))
        .attr('stroke-dasharray', tr.dash || null).attr('stroke-linejoin', 'round');
      if (tr.markers !== false) {
        const mg = tg.append('g');
        s.pts.forEach((p, i) => {
          const c = SL.mapCat(p), [x, y] = xy[i];
          let el;
          if (tr.colorBy) { const fill = tr.colorBy(p) || '#FFFFFF', sz = (pub ? 30 : 46) * (tr.markerScale || 1);
            el = mg.append('path').attr('d', symbolPath(tr.marker || 'circle', sz)).attr('transform', `translate(${x},${y})`)
              .attr('fill', fill).attr('stroke', pub ? '#000' : th.mark).attr('stroke-width', pub ? 0.5 : 0.8);
          } else if (pub) { const [sh, fill, sz] = SL.PUBMARK[c];
            el = mg.append('path').attr('d', symbolPath(sh, sz * (tr.markerScale || 1))).attr('transform', `translate(${x},${y})`)
              .attr('fill', fill).attr('stroke', '#000').attr('stroke-width', 0.45);
          } else {
            el = mg.append('circle').attr('cx', x).attr('cy', y).attr('r', (2.5 + Math.max(0, SL.RANK[c] ?? 0) * 0.42) * (tr.markerScale || 1))
              .attr('fill', SL.CATCOL[c]).attr('stroke', tr.ring || th.mark).attr('stroke-width', tr.ring ? 1.2 : 0.8);
          }
          hits.push({ el, tr, ti, i, x, y });
        });
      }
      // 00 UTC labels
      if (tr.dates !== false) {
        s.pts.forEach((p, i) => { const d = new Date(p[0]); if (d.getUTCHours() || d.getUTCMinutes()) return;
          const [x, y] = xy[i]; if (x < 0 || x > iw || y < 0 || y > ih) return;
          const a = xy[Math.max(0, i - 1)], c = xy[Math.min(xy.length - 1, i + 1)];
          const dx = c[0] - a[0], dy = c[1] - a[1], zonal = Math.abs(dx) > Math.abs(dy) * 1.3;
          const side = tr.labelSide || -1;
          const t = tg.append('text').text(pub ? SL.fmtDH(p[0]) : SL.fmtDay(p[0]));
          txt(t, th, pub ? th.fs * 0.78 : 10.5).attr('fill', pub ? '#000' : (tr.labelColor || th.ink2)).attr('paint-order', pub ? null : 'stroke').attr('stroke', pub ? null : th.halo).attr('stroke-width', pub ? null : 3);
          if (zonal) t.attr('x', x).attr('y', y + (side < 0 ? 13 : -7)).attr('text-anchor', 'middle');
          else t.attr('x', x + side * 7).attr('y', y + 3.5).attr('text-anchor', side < 0 ? 'end' : 'start');
        });
      }
      // landfall
      if (tr.landfall !== false) s.pts.forEach((p, i) => { if (!p[8]) return; tg.append('circle').attr('cx', xy[i][0]).attr('cy', xy[i][1]).attr('r', pub ? 6 : 8)
        .attr('fill', 'none').attr('stroke', pub ? '#000' : th.ink).attr('stroke-width', pub ? 0.9 : 1.6); });
      // name tag at the start
      if (tr.tag) { // place the tag just behind the start point, opposite to the direction of motion
        const k = Math.min(xy.length - 1, 3); let dx = xy[k][0] - xy[0][0], dy = xy[k][1] - xy[0][1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const off = pub ? 11 : 15, x = xy[0][0] - dx * off, y = xy[0][1] - dy * off + 4;
        const t = tg.append('text').attr('x', x).attr('y', y).attr('text-anchor', 'middle').text(tr.tag);
        txt(t, th, pub ? th.fs * 0.85 : 12, 700).attr('fill', pub ? '#000' : (tr.color || th.ink)).attr('paint-order', 'stroke').attr('stroke', pub ? '#fff' : th.halo).attr('stroke-width', 3); }
    });
    // hover (screen)
    if (o.onHover && hits.length) {
      const q = d3.quadtree().x(d => d.x).y(d => d.y).addAll(hits);
      body.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'transparent').style('cursor', 'crosshair')
        .on('mousemove', ev => { const [mx, my] = d3.pointer(ev); const d = q.find(mx, my, 14);
          if (d) o.onHover(d.tr, d.i, ev); else o.onLeave && o.onLeave(); })
        .on('mouseleave', () => o.onLeave && o.onLeave());
    }
    // cursor
    const cur = body.append('g').style('display', 'none').attr('pointer-events', 'none');
    cur.append('circle').attr('r', 10).attr('fill', 'none').attr('stroke', th.halo).attr('stroke-width', 4);
    cur.append('circle').attr('r', 10).attr('fill', 'none').attr('stroke', th.cursor).attr('stroke-width', 2);
    cur.append('circle').attr('r', 3).attr('fill', th.cursor);
    // frame, ticks, labels
    if (pub) {
      root.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.8);
      const tk = root.append('g').attr('stroke', '#000').attr('stroke-width', 0.7);
      const minor = step / 2;
      d3.range(Math.ceil(L / minor) * minor, R + 1e-9, minor).forEach(x => { const px = proj([x, (B + Tt) / 2])[0], len = Math.abs(x / step - Math.round(x / step)) < 1e-6 ? 4 : 2;
        tk.append('line').attr('x1', px).attr('x2', px).attr('y1', ih).attr('y2', ih - len); tk.append('line').attr('x1', px).attr('x2', px).attr('y1', 0).attr('y2', len); });
      d3.range(Math.ceil(B / minor) * minor, Tt + 1e-9, minor).forEach(y => { const py = proj([(L + R) / 2, y])[1], len = Math.abs(y / step - Math.round(y / step)) < 1e-6 ? 4 : 2;
        tk.append('line').attr('y1', py).attr('y2', py).attr('x1', 0).attr('x2', len); tk.append('line').attr('y1', py).attr('y2', py).attr('x1', iw).attr('x2', iw - len); });
      lons.forEach(x => { const px = proj([x, (B + Tt) / 2])[0]; txt(root.append('text').attr('x', px).attr('y', ih + th.fs + 3).attr('text-anchor', 'middle').text(fmtLon(x)), th, th.fs * 0.85); });
      lats.forEach(y => { const py = proj([(L + R) / 2, y])[1]; txt(root.append('text').attr('x', -4).attr('y', py + 3.5).attr('text-anchor', 'end').text(fmtLat(y)), th, th.fs * 0.85); });
      if (o.panel) txt(root.append('text').attr('x', 6).attr('y', th.fs + 3).text(o.panel), th, th.fs * 1.05, 700)
        .attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 3);
    } else {
      const lg = root.append('g').attr('pointer-events', 'none');
      lons.forEach(x => { const px = proj([x, (B + Tt) / 2])[0]; if (px < 18 || px > iw - 18) return;
        txt(lg.append('text').attr('x', px).attr('y', ih - 6).attr('text-anchor', 'middle').text(fmtLon(x)), th, 10).attr('fill', th.muted); });
      lats.forEach(y => { const py = proj([(L + R) / 2, y])[1]; if (py < 12 || py > ih - 18) return;
        txt(lg.append('text').attr('x', 5).attr('y', py - 3).text(fmtLat(y)), th, 10).attr('fill', th.muted); });
    }
    return { proj, iw, ih, m, root,
      cursor: p => { if (!p) return cur.style('display', 'none'); const q = proj([p[2], p[1]]); cur.style('display', null).attr('transform', `translate(${q[0]},${q[1]})`); } };
  };

  // vertical colour bar (pressure); high values at the top
  SL.drawColorbar = (g, x, y, h, scale, label, theme) => {
    const th = T(theme), pub = th.pub, w = pub ? 11 : 12, [lo, hi] = scale.domain, id = 'cb' + (++uid);
    const grad = g.append('defs').append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 1).attr('y2', 0);
    d3.range(0, 1.0001, 0.05).forEach(t => grad.append('stop').attr('offset', t).attr('stop-color', SL.jet(1 - t)));
    const cg = g.append('g').attr('transform', `translate(${x},${y})`);
    cg.append('rect').attr('width', w).attr('height', h).attr('fill', `url(#${id})`).attr('stroke', pub ? '#000' : th.axis).attr('stroke-width', 0.6);
    const sc = d3.scaleLinear().domain([lo, hi]).range([h, 0]), step = (hi - lo) > 60 ? 20 : (hi - lo) > 25 ? 10 : 5;
    d3.range(Math.ceil(lo / step) * step, hi + 1e-9, step).forEach(v => {
      cg.append('line').attr('x1', w).attr('x2', w + 3).attr('y1', sc(v)).attr('y2', sc(v)).attr('stroke', pub ? '#000' : th.ink2).attr('stroke-width', 0.6);
      txt(cg.append('text').attr('x', w + 5).attr('y', sc(v) + 3.5).text(v), th, pub ? th.fs * 0.78 : 10.5).attr('fill', pub ? '#000' : th.ink2); });
    txt(cg.append('text').attr('transform', `translate(${w + (pub ? 34 : 38)},${h / 2}) rotate(90)`).attr('text-anchor', 'middle').text(label), th, pub ? th.fs * 0.85 : 11).attr('fill', pub ? '#000' : th.ink2);
  };

  // legend of IMD classes for publication figures; returns height used
  SL.drawClassLegend = (g, w, o) => {
    const th = T(o.theme), classes = o.classes, extra = o.extra || [];
    const items = [...classes.map(c => ({ c, label: c === 'NA' ? 'Low / no IMD estimate' : `${c} (${SL.CATRANGE[c]})` })), ...extra];
    const fs = th.fs * 0.82, rowH = fs + 6, colW = Math.max(118, fs * 9.5);
    const ncol = Math.max(1, Math.min(items.length, Math.floor((w - 10) / colW))), nrow = Math.ceil(items.length / ncol);
    const lg = g.append('g');
    const titleH = o.title ? fs + 6 : 0;
    if (o.title) txt(lg.append('text').attr('x', 6).attr('y', fs + 2).text(o.title), th, fs, 700);
    items.forEach((it, k) => { const cx = 6 + (k % ncol) * colW, cy = titleH + 4 + Math.floor(k / ncol) * rowH + rowH / 2;
      if (it.c) { const [sh, fill, sz] = SL.PUBMARK[it.c];
        lg.append('path').attr('d', symbolPath(sh, sz)).attr('transform', `translate(${cx + 8},${cy})`).attr('fill', fill).attr('stroke', '#000').attr('stroke-width', 0.45); }
      else if (it.ring) lg.append('circle').attr('cx', cx + 8).attr('cy', cy).attr('r', 5.5).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.9);
      else if (it.line) lg.append('line').attr('x1', cx).attr('x2', cx + 16).attr('y1', cy).attr('y2', cy).attr('stroke', it.color).attr('stroke-width', 1.3).attr('stroke-dasharray', it.dash || null);
      txt(lg.append('text').attr('x', cx + 21).attr('y', cy + fs * 0.35).text(it.label), th, fs);
    });
    const hh = titleH + nrow * rowH + 8;
    lg.insert('rect', ':first-child').attr('x', 0).attr('y', 0).attr('width', Math.min(w, ncol * colW + 8)).attr('height', hh)
      .attr('fill', '#fff').attr('stroke', '#000').attr('stroke-width', 0.6);
    return hh;
  };

  // ================================================================ time series
  SL.drawSeries = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub;
    const m = pub ? { l: 48, r: 32, t: 6, b: o.showX === false ? 6 : 34 }
      : { l: 52, r: 40, t: 10, b: o.showX === false ? 6 : 26 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const x = (o.xType === 'time' ? d3.scaleUtc() : d3.scaleLinear()).domain(o.xDomain).range([0, iw]);
    const vals = o.series.flatMap(s => s.pts.map(p => p[1])).filter(v => v != null);
    let yd = o.yDomain;
    if (!yd) {
      if (o.kind === 'wind') yd = [0, Math.ceil((Math.max(60, ...vals) + 12) / 20) * 20];
      else yd = [Math.floor((Math.min(...vals) - 4) / 10) * 10, Math.ceil((Math.max(...vals) + 2) / 5) * 5];
    }
    const y = d3.scaleLinear().domain(yd).range([ih, 0]);        // higher values at the top
    const clipId = 'sc' + (++uid);
    root.append('clipPath').attr('id', clipId).append('rect').attr('width', iw).attr('height', ih);
    // ticks
    let xt;
    if (o.xType === 'time') { const days = (o.xDomain[1] - o.xDomain[0]) / SL.DAY; const per = days * 46 / Math.max(1, iw); xt = x.ticks(d3.utcDay.every(per > 4 ? 7 : per > 2 ? 4 : per > 1 ? 2 : 1)); }
    else { const span = o.xDomain[1] - o.xDomain[0], st = span > 360 ? 96 : span > 180 ? 48 : span > 72 ? 24 : 12;
      xt = d3.range(Math.ceil(o.xDomain[0] / st) * st, o.xDomain[1] + 1e-9, st); }
    const ystep = o.kind === 'wind' ? (yd[1] > 160 ? 40 : 20) : ((yd[1] - yd[0]) > 80 ? 20 : 10);
    const yt = d3.range(Math.ceil(yd[0] / ystep) * ystep, yd[1] + 1e-9, ystep);
    const gridG = root.append('g');
    yt.forEach(v => gridG.append('line').attr('x1', 0).attr('x2', iw).attr('y1', y(v)).attr('y2', y(v))
      .attr('stroke', th.grid).attr('stroke-width', pub ? 0.4 : 1).attr('stroke-dasharray', pub ? '1.5,2.5' : null));
    if (!pub) xt.forEach(v => gridG.append('line').attr('y1', 0).attr('y2', ih).attr('x1', x(v)).attr('x2', x(v)).attr('stroke', th.grid));
    // RI spans
    const spanG = root.append('g').attr('clip-path', `url(#${clipId})`);
    (o.spans || []).forEach(([a, b]) => spanG.append('rect').attr('x', x(a)).attr('width', Math.max(1, x(b) - x(a))).attr('y', 0).attr('height', ih).attr('fill', th.ri));
    if (o.spans && o.spans.length && o.spanLabel) txt(root.append('text').attr('x', x(o.spans[0][0]) + 4).attr('y', pub ? ih - 4 : 12).text(o.spanLabel), th, pub ? th.fs * 0.75 : 10.5)
      .attr('fill', pub ? '#444' : th.riTxt);
    // thresholds
    if (o.thresholds) SL.THR.forEach(([v, c]) => { if (v > yd[1]) return;
      root.append('line').attr('x1', 0).attr('x2', iw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', pub ? th.thr : th.thrLine).attr('stroke-width', pub ? 0.5 : 1).attr('stroke-dasharray', pub ? '1,3' : null);
      txt(root.append('text').attr('x', iw + 4).attr('y', y(v) + 3.5).text(c), th, pub ? th.fs * 0.72 : 10).attr('fill', pub ? '#333' : th.thr); });
    // vertical lines (landfall)
    const placed = [];
    (o.vlines || []).forEach(v => { if (v.x < o.xDomain[0] || v.x > o.xDomain[1]) return;
      root.append('line').attr('x1', x(v.x)).attr('x2', x(v.x)).attr('y1', 0).attr('y2', ih).attr('stroke', v.color || th.lfLine)
        .attr('stroke-width', pub ? 0.8 : 1.4).attr('stroke-dasharray', pub ? '5,2,1,2' : '7,4');
      if (v.label) { // stack labels of nearby lines; flip to the left near the right edge
        const px = x(v.x), fs = pub ? th.fs * 0.75 : 10.5, w = v.label.length * fs * 0.56 + 6, left = px + w > iw;
        const row = placed.filter(q => Math.abs(q - px) < w + 8).length; placed.push(px);
        txt(root.append('text').attr('x', left ? px - 3 : px + 3).attr('text-anchor', left ? 'end' : 'start').attr('y', row * (fs + 3) + (pub ? th.fs * 0.8 : 11)).text(v.label), th, fs)
          .attr('fill', v.color || (pub ? '#000' : th.ink2)).attr('paint-order', 'stroke').attr('stroke', pub ? '#fff' : th.halo).attr('stroke-width', 3); } });
    // series
    const sg = root.append('g').attr('clip-path', `url(#${clipId})`);
    const line = d3.line().defined(p => p[1] != null).x(p => x(p[0])).y(p => y(p[1]));
    o.series.forEach(s => {
      const pts = s.pts.filter(p => p[1] != null);
      if (s.area && !pub && pts.length > 1) { const gid = 'ar' + (++uid), gr = sg.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
        gr.append('stop').attr('offset', 0).attr('stop-color', s.color).attr('stop-opacity', 0.22); gr.append('stop').attr('offset', 1).attr('stop-color', s.color).attr('stop-opacity', 0.02);
        sg.append('path').attr('d', d3.area().x(p => x(p[0])).y0(s.area === 'top' ? 0 : ih).y1(p => y(p[1]))(pts)).attr('fill', `url(#${gid})`); }
      sg.append('path').attr('d', line(pts)).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.width || (s.grey ? 1 : pub ? 1.1 : 2.4))
        .attr('stroke-dasharray', s.dash || null).attr('stroke-linejoin', 'round');
      if (s.marker && pub) pts.forEach(p => sg.append('path').attr('d', symbolPath(s.marker, s.markerSize || 9)).attr('transform', `translate(${x(p[0])},${y(p[1])})`)
        .attr('fill', s.markerFill || s.color).attr('stroke', s.color).attr('stroke-width', 0.6));
    });
    // axes
    const fmtX = o.xType === 'time' ? (pub ? d3.utcFormat('%d/%m') : d3.utcFormat('%d %b')) : v => (v > 0 ? '+' : '') + v + ' h';
    const axG = root.append('g');
    if (pub) {
      axG.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.8);
      xt.forEach(v => { axG.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', ih).attr('y2', ih - 4).attr('stroke', '#000').attr('stroke-width', 0.7);
        axG.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', 4).attr('stroke', '#000').attr('stroke-width', 0.7); });
      // minor x ticks
      if (o.xType === 'time') x.ticks(d3.utcHour.every(6)).forEach(v => { axG.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', ih).attr('y2', ih - 2).attr('stroke', '#000').attr('stroke-width', 0.5); });
      yt.forEach(v => { axG.append('line').attr('y1', y(v)).attr('y2', y(v)).attr('x1', 0).attr('x2', 4).attr('stroke', '#000').attr('stroke-width', 0.7);
        axG.append('line').attr('y1', y(v)).attr('y2', y(v)).attr('x1', iw).attr('x2', iw - 4).attr('stroke', '#000').attr('stroke-width', 0.7); });
      d3.range(Math.ceil(yd[0] / (ystep / 2)) * (ystep / 2), yd[1] + 1e-9, ystep / 2).forEach(v => { axG.append('line').attr('y1', y(v)).attr('y2', y(v)).attr('x1', 0).attr('x2', 2).attr('stroke', '#000').attr('stroke-width', 0.5); });
    } else {
      axG.append('line').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih).attr('stroke', th.axis);
    }
    if (o.showX !== false) xt.forEach(v => txt(axG.append('text').attr('x', x(v)).attr('y', ih + (pub ? th.fs + 4 : 17)).attr('text-anchor', 'middle').text(fmtX(v)), th, pub ? th.fs * 0.85 : 11).attr('fill', pub ? '#000' : th.muted));
    yt.forEach(v => txt(axG.append('text').attr('x', -6).attr('y', y(v) + 3.5).attr('text-anchor', 'end').text(v), th, pub ? th.fs * 0.85 : 11).attr('fill', pub ? '#000' : th.muted));
    if (o.yLabel) txt(axG.append('text').attr('transform', `translate(${-m.l + (pub ? 12 : 13)},${ih / 2}) rotate(-90)`).attr('text-anchor', 'middle').text(o.yLabel), th, pub ? th.fs * 0.92 : 11.5).attr('fill', pub ? '#000' : th.ink2);
    if (o.xLabel && o.showX !== false && pub) txt(axG.append('text').attr('x', iw / 2).attr('y', ih + th.fs * 2.35 + 2).attr('text-anchor', 'middle').text(o.xLabel), th, th.fs * 0.92);
    if (o.panel && pub) txt(root.append('text').attr('x', 6).attr('y', th.fs + 2).text(o.panel), th, th.fs * 1.05, 700)
      .attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 3);
    // legend (publication)
    if (o.legend && o.legend.length) {
      const fs = pub ? th.fs * 0.8 : 11, rowH = fs + 5, lw = d3.max(o.legend, l => l.name.length) * fs * 0.5 + 34;
      const lx = o.legendPos === 'tr' ? iw - lw - 6 : (o.panel && pub ? 34 : 6), ly = o.legendPos === 'bl' ? ih - o.legend.length * rowH - 10 : 6;
      const lg = root.append('g').attr('transform', `translate(${lx},${ly})`);
      lg.append('rect').attr('width', lw).attr('height', o.legend.length * rowH + 6).attr('fill', pub ? '#fff' : 'rgba(255,255,255,.92)')
        .attr('stroke', pub ? '#000' : th.axis).attr('stroke-width', pub ? 0.6 : 1);
      o.legend.forEach((l, k) => { const cy = 3 + k * rowH + rowH / 2;
        if (l.box) lg.append('rect').attr('x', 5).attr('y', cy - 4).attr('width', 18).attr('height', 8).attr('fill', l.box);
        else { lg.append('line').attr('x1', 5).attr('x2', 23).attr('y1', cy).attr('y2', cy).attr('stroke', l.color).attr('stroke-width', pub ? 1.1 : 2.2).attr('stroke-dasharray', l.dash || null);
          if (l.marker && pub) lg.append('path').attr('d', symbolPath(l.marker, l.markerSize || 9)).attr('transform', `translate(14,${cy})`).attr('fill', l.markerFill || l.color).attr('stroke', l.color).attr('stroke-width', 0.6); }
        txt(lg.append('text').attr('x', 28).attr('y', cy + fs * 0.35).text(l.name), th, fs).attr('fill', pub ? '#000' : th.ink2); });
    }
    // focus layer (screen hover)
    const focus = root.append('g').style('display', 'none').attr('pointer-events', 'none');
    focus.append('line').attr('class', 'fl').attr('y1', 0).attr('y2', ih).attr('stroke', th.focus || '#999').attr('stroke-width', 1);
    return { x, y, iw, ih, m, root, focus,
      setFocus(xv, dots) { if (xv == null) return focus.style('display', 'none'); focus.style('display', null);
        focus.select('.fl').attr('x1', x(xv)).attr('x2', x(xv));
        const d = focus.selectAll('circle').data(dots.filter(d => d.v != null)); d.exit().remove();
        d.enter().append('circle').attr('r', 4.5).attr('stroke', '#fff').attr('stroke-width', 1.5).merge(d)
          .attr('cx', p => x(p.x)).attr('cy', p => y(p.v)).attr('fill', p => p.color); } };
  };

  // ================================================================ bars (band scale, stacked)
  SL.drawBars = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub;
    const m = pub ? { l: 44, r: 10, t: 8, b: o.showX === false ? 6 : (o.xLabel ? 36 : 22) } : { l: 44, r: 12, t: 10, b: o.showX === false ? 6 : 24 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const x = d3.scaleBand().domain(d3.range(o.labels.length)).range([0, iw]).paddingInner(o.labels.length > 30 ? 0.18 : 0.28).paddingOuter(0.1);
    const tot = o.labels.map((_, i) => o.grouped ? d3.max(o.stacks, s => s.values[i] || 0) : d3.sum(o.stacks, s => s.values[i] || 0));
    const ymax = o.yMax || Math.max(1, d3.max([...tot, ...(o.line ? o.line.values.filter(v => v != null) : [])]) * 1.1);
    const y = d3.scaleLinear().domain([0, ymax]).nice(5).range([ih, 0]);
    const yt = y.ticks(5);
    yt.forEach(v => root.append('line').attr('x1', 0).attr('x2', iw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', th.grid)
      .attr('stroke-width', pub ? 0.4 : 1).attr('stroke-dasharray', pub ? '1.5,2.5' : null));
    const bw = x.bandwidth();
    const sub = d3.scaleBand().domain(d3.range(o.stacks.length)).range([0, bw]).padding(0.1);
    if (o.grouped) o.labels.forEach((_, i) => o.stacks.forEach((s, k) => { const v = s.values[i] || 0; if (!v) return;
      root.append('rect').attr('x', x(i) + sub(k)).attr('width', sub.bandwidth()).attr('y', y(v)).attr('height', Math.max(0, y(0) - y(v)))
        .attr('fill', s.color).attr('stroke', pub ? '#000' : null).attr('stroke-width', pub ? 0.4 : null).attr('rx', pub ? 0 : 1.5); }));
    else o.labels.forEach((_, i) => { let acc = 0;
      o.stacks.forEach(s => { const v = s.values[i] || 0; if (!v) return;
        root.append('rect').attr('x', x(i)).attr('width', bw).attr('y', y(acc + v)).attr('height', Math.max(0, y(acc) - y(acc + v) - (pub ? 0 : 1)))
          .attr('fill', s.color).attr('stroke', pub ? '#000' : null).attr('stroke-width', pub ? 0.4 : null)
          .attr('opacity', o.highlight != null && o.highlight !== i ? 0.78 : 1).attr('rx', pub ? 0 : Math.min(2, bw / 4));
        acc += v; }); });
    if (o.line) { const ln = d3.line().defined(v => v != null).x((v, i) => x(i) + bw / 2).y(v => y(v));
      root.append('path').attr('d', ln(o.line.values)).attr('fill', 'none').attr('stroke', o.line.color).attr('stroke-width', pub ? 1.2 : 2); }
    if (o.values && !o.grouped) o.labels.forEach((_, i) => { if (!tot[i]) return;
      txt(root.append('text').attr('x', x(i) + bw / 2).attr('y', y(tot[i]) - 4).attr('text-anchor', 'middle').text(o.fmtV ? o.fmtV(tot[i]) : tot[i]), th, pub ? th.fs * 0.72 : 10).attr('fill', pub ? '#000' : th.ink2); });
    // axes
    if (pub) root.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.8);
    else root.append('line').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih).attr('stroke', th.axis);
    yt.forEach(v => { txt(root.append('text').attr('x', -6).attr('y', y(v) + 3.5).attr('text-anchor', 'end').text(v), th, pub ? th.fs * 0.85 : 11).attr('fill', pub ? '#000' : th.muted);
      if (pub) root.append('line').attr('x1', 0).attr('x2', 4).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', '#000').attr('stroke-width', 0.7); });
    const every = o.tickEvery || 1;
    if (o.showX !== false) o.labels.forEach((l, i) => { if (i % every) return;
      txt(root.append('text').attr('x', x(i) + bw / 2).attr('y', ih + (pub ? th.fs + 3 : 16)).attr('text-anchor', 'middle').text(l), th, pub ? th.fs * 0.8 : 10.5).attr('fill', pub ? '#000' : th.muted);
      if (pub) root.append('line').attr('x1', x(i) + bw / 2).attr('x2', x(i) + bw / 2).attr('y1', ih).attr('y2', ih - 3).attr('stroke', '#000').attr('stroke-width', 0.7); });
    if (o.yLabel) txt(root.append('text').attr('transform', `translate(${-m.l + 12},${ih / 2}) rotate(-90)`).attr('text-anchor', 'middle').text(o.yLabel), th, pub ? th.fs * 0.92 : 11.5).attr('fill', pub ? '#000' : th.ink2);
    if (o.xLabel && pub) txt(root.append('text').attr('x', iw / 2).attr('y', ih + th.fs * 2.3 + 2).attr('text-anchor', 'middle').text(o.xLabel), th, th.fs * 0.92);
    if (o.panel && pub) txt(root.append('text').attr('x', 6).attr('y', th.fs + 2).text(o.panel), th, th.fs * 1.05, 700);
    if (o.legend && pub) { const fs = th.fs * 0.8, rowH = fs + 5, lw = d3.max(o.legend, l => l.name.length) * fs * 0.52 + 30;
      const lg = root.append('g').attr('transform', `translate(${o.legendLeft ? (o.panel ? 30 : 6) : iw - lw - 6},6)`);
      lg.append('rect').attr('width', lw).attr('height', o.legend.length * rowH + 6).attr('fill', '#fff').attr('stroke', '#000').attr('stroke-width', 0.6);
      o.legend.forEach((l, k) => { const cy = 3 + k * rowH + rowH / 2;
        if (l.line) lg.append('line').attr('x1', 5).attr('x2', 21).attr('y1', cy).attr('y2', cy).attr('stroke', l.color).attr('stroke-width', 1.2);
        else lg.append('rect').attr('x', 6).attr('y', cy - 4.5).attr('width', 14).attr('height', 9).attr('fill', l.color).attr('stroke', '#000').attr('stroke-width', 0.4);
        txt(lg.append('text').attr('x', 26).attr('y', cy + fs * 0.35).text(l.name), th, fs); }); }
    // interaction
    if (o.onHover || o.onClick) o.labels.forEach((_, i) => root.append('rect').attr('x', x(i) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', 0).attr('height', ih)
      .attr('fill', 'transparent').style('cursor', o.onClick ? 'pointer' : null)
      .on('mousemove', ev => o.onHover && o.onHover(i, ev)).on('mouseleave', () => SL.hideTip()).on('click', ev => o.onClick && o.onClick(i, ev)));
    return { x, y, iw, ih, m, root };
  };

  // ONI bars aligned with a yearly band scale (one bar per 3-month season)
  SL.drawONI = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub;
    const m = pub ? { l: 44, r: 10, t: 8, b: 6 } : { l: 44, r: 12, t: 8, b: 6 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const x = d3.scaleBand().domain(d3.range(o.years.length)).range([0, iw]).paddingInner(o.years.length > 30 ? 0.18 : 0.28).paddingOuter(0.1);
    const lim = Math.max(2.5, d3.max(o.years.flatMap(y => (SL.enso.table[String(y)] || []).map(c => c ? Math.abs(c[0]) : 0))));
    const y = d3.scaleLinear().domain([-lim, lim]).nice().range([ih, 0]);
    [-2, -1, -0.5, 0, 0.5, 1, 2].forEach(v => { if (v < y.domain()[0] || v > y.domain()[1]) return;
      root.append('line').attr('x1', 0).attr('x2', iw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', v === 0 ? (pub ? '#000' : th.axis) : th.grid)
        .attr('stroke-width', pub ? (v === 0 ? 0.6 : 0.4) : 1).attr('stroke-dasharray', Math.abs(v) === 0.5 ? '3,3' : (pub && v ? '1.5,2.5' : null)); });
    const step = x.step(), col = ph => ph === 'EN' ? th.en : ph === 'LN' ? th.ln : th.nt;
    o.years.forEach((yr, i) => { const row = SL.enso.table[String(yr)]; if (!row) return;
      row.forEach((c, k) => { if (!c) return; const x0 = x(i) - step * x.paddingInner() / 2 + step * k / 12;
        root.append('rect').attr('x', x0).attr('width', Math.max(0.6, step / 12 - (pub ? 0 : 0.4))).attr('y', Math.min(y(0), y(c[0]))).attr('height', Math.abs(y(c[0]) - y(0)))
          .attr('fill', col(c[1])); }); });
    if (pub) root.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.8);
    [-2, -1, 0, 1, 2].forEach(v => { if (v < y.domain()[0] || v > y.domain()[1]) return;
      txt(root.append('text').attr('x', -6).attr('y', y(v) + 3.5).attr('text-anchor', 'end').text(v > 0 ? '+' + v : v), th, pub ? th.fs * 0.85 : 11).attr('fill', pub ? '#000' : th.muted); });
    txt(root.append('text').attr('transform', `translate(${-m.l + 12},${ih / 2}) rotate(-90)`).attr('text-anchor', 'middle').text('ONI (°C)'), th, pub ? th.fs * 0.92 : 11.5).attr('fill', pub ? '#000' : th.ink2);
    if (o.panel && pub) txt(root.append('text').attr('x', 6).attr('y', th.fs + 2).text(o.panel), th, th.fs * 1.05, 700);
    if (o.onHover) root.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'transparent')
      .on('mousemove', ev => { const [mx] = d3.pointer(ev); const i = Math.max(0, Math.min(o.years.length - 1, Math.floor((mx - x.step() * x.paddingOuter()) / step)));
        const k = Math.max(0, Math.min(11, Math.floor(((mx - x(i) + step * x.paddingInner() / 2) / step) * 12))); o.onHover(o.years[i], k, ev); })
      .on('mouseleave', () => SL.hideTip());
    return { x, y, iw, ih, m, root };
  };

  // heat map: rows x cols with counts
  SL.drawHeat = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub;
    const m = { l: 40, r: 10, t: pub ? 20 : 22, b: 6 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const x = d3.scaleBand().domain(d3.range(o.cols.length)).range([0, iw]).padding(pub ? 0 : 0.06);
    const y = d3.scaleBand().domain(d3.range(o.rows.length)).range([0, ih]).padding(pub ? 0 : 0.08);
    const vmax = Math.max(1, d3.max(o.values.flat()));
    const col = pub ? d3.scaleSequential(t => d3.interpolateGreys(0.08 + 0.8 * t)).domain([0, vmax])
      : d3.scaleSequential(d3.interpolateRgb(th.seq0, th.seq1)).domain([1, vmax]);
    o.rows.forEach((r, i) => o.cols.forEach((c, j) => { const v = o.values[i][j];
      const rect = root.append('rect').attr('x', x(j)).attr('y', y(i)).attr('width', x.bandwidth()).attr('height', y.bandwidth())
        .attr('fill', v ? col(v) : (pub ? '#fff' : th.empty)).attr('stroke', pub ? '#BDBDBD' : null).attr('stroke-width', pub ? 0.3 : null).attr('rx', pub ? 0 : 1.5);
      if (v && y.bandwidth() >= 9) txt(root.append('text').attr('x', x(j) + x.bandwidth() / 2).attr('y', y(i) + y.bandwidth() / 2 + 3.5).attr('text-anchor', 'middle').text(v), th, Math.min(pub ? th.fs * 0.7 : 10.5, y.bandwidth() - 1))
        .attr('fill', v / vmax > 0.55 ? '#fff' : (pub ? '#000' : th.ink)).attr('pointer-events', 'none');
      if (o.onClick || o.onHover) rect.style('cursor', v ? 'pointer' : null).on('click', ev => v && o.onClick && o.onClick(i, j, ev))
        .on('mousemove', ev => o.onHover && o.onHover(i, j, ev)).on('mouseleave', () => SL.hideTip()); }));
    o.cols.forEach((c, j) => txt(root.append('text').attr('x', x(j) + x.bandwidth() / 2).attr('y', -7).attr('text-anchor', 'middle').text(c), th, pub ? th.fs * 0.8 : 11).attr('fill', pub ? '#000' : th.ink2));
    const every = y.bandwidth() < 9 ? 5 : 1;
    o.rows.forEach((r, i) => { if (i % every && i !== o.rows.length - 1) return; txt(root.append('text').attr('x', -6).attr('y', y(i) + y.bandwidth() / 2 + 3.5).attr('text-anchor', 'end').text(r), th, pub ? th.fs * 0.75 : 10.5).attr('fill', pub ? '#000' : th.muted); });
    if (pub) root.append('rect').attr('width', iw).attr('height', ih).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 0.8);
    return { iw, ih };
  };

  // horizontal bars
  SL.drawHBars = (g, w, h, o) => {
    const th = T(o.theme), pub = th.pub, m = { l: o.left || 150, r: 30, t: 4, b: pub ? 26 : 4 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const root = g.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const y = d3.scaleBand().domain(d3.range(o.labels.length)).range([0, ih]).padding(0.25);
    const x = d3.scaleLinear().domain([0, Math.max(1, d3.max(o.values))]).nice().range([0, iw]);
    o.labels.forEach((l, i) => { root.append('rect').attr('y', y(i)).attr('height', y.bandwidth()).attr('width', x(o.values[i])).attr('fill', o.colors ? o.colors[i] : (pub ? '#7F7F7F' : th.A))
        .attr('stroke', pub ? '#000' : null).attr('stroke-width', pub ? 0.4 : null).attr('rx', pub ? 0 : 2);
      txt(root.append('text').attr('x', -6).attr('y', y(i) + y.bandwidth() / 2 + 4).attr('text-anchor', 'end').text(l), th, pub ? th.fs * 0.85 : 12).attr('fill', pub ? '#000' : th.ink2);
      txt(root.append('text').attr('x', x(o.values[i]) + 5).attr('y', y(i) + y.bandwidth() / 2 + 4).text(o.values[i]), th, pub ? th.fs * 0.85 : 12).attr('fill', pub ? '#000' : th.ink); });
    if (pub) { root.append('line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', ih).attr('stroke', '#000');
      root.append('line').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih).attr('stroke', '#000');
      x.ticks(5).forEach(v => { root.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', ih).attr('y2', ih + 3).attr('stroke', '#000');
        txt(root.append('text').attr('x', x(v)).attr('y', ih + th.fs + 3).attr('text-anchor', 'middle').text(v), th, th.fs * 0.8); }); }
    return { iw, ih };
  };

  // ------------------------------------------------------------------ responsive mount helper
  // draws into a container's SVG; redraw on resize
  SL.mount = (container, heightFn, drawFn) => {
    const el = typeof container === 'string' ? SL.$(container) : container;
    const st = { draw: drawFn };
    const render = () => { const w = el.clientWidth || 600, h = typeof heightFn === 'function' ? heightFn(w) : heightFn;
      el.innerHTML = ''; const svg = d3.select(el).append('svg').attr('width', w).attr('height', h).attr('viewBox', `0 0 ${w} ${h}`);
      st.api = st.draw(svg, w, h); return st.api; };
    st.render = render; st.set = fn => { st.draw = fn; return render(); };
    let lastW = 0;
    new ResizeObserver(() => { if (el.clientWidth && Math.abs(el.clientWidth - lastW) > 2 && el.offsetParent) { lastW = el.clientWidth; render(); } }).observe(el);
    return st;
  };

  // zoomable map widget (screen)
  SL.mapWidget = (container, heightFn) => {
    const el = SL.$(container); const st = { t: d3.zoomIdentity, opts: null };
    const render = () => {
      if (!st.opts) return; const w = el.clientWidth || 600;
      const def = Math.round(Math.max(340, Math.min(660, w * SL.mercAspect(st.opts.bbox))));
      const h = heightFn ? heightFn(w, def) : def;
      el.innerHTML = ''; const svg = d3.select(el).append('svg').attr('width', w).attr('height', h);
      const g = svg.append('g');
      st.api = SL.drawMap(g, w, h, { ...st.opts, theme: 'screen', transform: st.t, cities: st.opts.cities !== false });
      const zoom = d3.zoom().scaleExtent([0.5, 14]).on('zoom', ev => { st.t = ev.transform; st.redraw(); });
      svg.call(zoom).on('dblclick.zoom', null).on('dblclick', () => { st.t = d3.zoomIdentity; render(); });
      svg.node().__zoom = st.t;
      st.svg = svg; st.w = w; st.h = h;
      if (st.cursorPt) st.api.cursor(st.cursorPt);
    };
    let raf = null;
    st.redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = null; const svg = st.svg, g = svg.select('g'); g.selectAll('*').remove();
      st.api = SL.drawMap(g, st.w, st.h, { ...st.opts, theme: 'screen', transform: st.t, cities: st.opts.cities !== false });
      if (st.cursorPt) st.api.cursor(st.cursorPt); }); };
    st.update = (opts, resetView = true) => { st.opts = opts; if (resetView) st.t = d3.zoomIdentity; st.cursorPt = null; render(); };
    st.cursor = p => { st.cursorPt = p; st.api && st.api.cursor(p); };
    let lastW = 0;
    new ResizeObserver(() => { if (el.clientWidth && Math.abs(el.clientWidth - lastW) > 2 && el.offsetParent) { lastW = el.clientWidth; render(); } }).observe(el);
    return st;
  };
})(window.SL);
