/* NIO Cyclone Tracker — publication figure export (PNG 300/600 dpi or SVG). Each page registers
   builders in SL.FIG[key] = { title, name(), build(svg, widthPx, theme) -> heightPx }. */
(function (SL) {
  'use strict';
  SL.FIG = {};
  const SANS = 'Arial, Helvetica, "Liberation Sans", "Nimbus Sans", sans-serif';
  let cur = null, wSeg, fSeg, fontSeg;

  function theme() {
    const th = { ...SL.THEME.pub };
    if (fontSeg.get() === 'sans') th.font = SANS;
    return th;
  }
  function build(holder) {
    const W = Math.round(parseFloat(wSeg.get()) * 96);
    holder.innerHTML = '';
    const svg = d3.select(holder).append('svg').attr('xmlns', 'http://www.w3.org/2000/svg').attr('width', W).attr('height', 100)
      .attr('font-family', theme().font);
    svg.append('rect').attr('class', 'bgr').attr('width', W).attr('height', 100).attr('fill', '#fff');
    const H = Math.ceil(cur.build(svg, W, theme()));
    svg.attr('height', H).attr('viewBox', `0 0 ${W} ${H}`); svg.select('rect.bgr').attr('height', H);
    return { svg: svg.node(), W, H };
  }
  function preview() {
    const r = build(SL.$('expPreview'));
    const f = fSeg.get(), dpi = f === 'png600' ? 600 : 300, win = (r.W / 96).toFixed(2), hin = (r.H / 96).toFixed(2);
    SL.$('expInfo').textContent = f === 'svg' ? `Vector SVG · ${win} × ${hin} in` :
      `${Math.round(r.W * dpi / 96)} × ${Math.round(r.H * dpi / 96)} px · ${dpi} dpi · ${win} × ${hin} in`;
  }
  function serialize(node) {
    const s = new XMLSerializer().serializeToString(node);
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + s;
  }
  async function download() {
    const holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0';
    document.body.appendChild(holder);
    const r = build(holder), xml = serialize(r.svg), name = cur.name();
    holder.remove();
    const f = fSeg.get();
    if (f === 'svg') return SL.download(new Blob([xml], { type: 'image/svg+xml' }), name + '.svg');
    const dpi = f === 'png600' ? 600 : 300, k = dpi / 96;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = Math.round(r.W * k); c.height = Math.round(r.H * k);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.drawImage(img, 0, 0, r.W, r.H);
      c.toBlob(b => { if (!b) return SL.toast('PNG export failed in this browser — try SVG');
        setPngDpi(b, dpi).then(bb => SL.download(bb, `${name}_${dpi}dpi.png`)); }, 'image/png');
    };
    img.onerror = () => SL.toast('PNG export failed — try SVG');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }
  // write the pHYs chunk so the PNG carries its dpi
  async function setPngDpi(blob, dpi) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const ppm = Math.round(dpi / 0.0254);
      const chunk = new Uint8Array(21); const dv = new DataView(chunk.buffer);
      dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
      dv.setUint32(17, crc32(chunk.subarray(4, 17)));
      const out = new Uint8Array(buf.length + 21); out.set(buf.subarray(0, 33)); out.set(chunk, 33); out.set(buf.subarray(33), 54);
      return new Blob([out], { type: 'image/png' });
    } catch (e) { return blob; }
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

  SL.openExport = async key => {
    cur = SL.FIG[key]; if (!cur) return;
    if (!SL._baseHi) { SL.$('expInfo').textContent = 'Loading high-resolution coastline…'; SL._baseHi = await SL.basemap('10m');
      if (!SL._baseHi.coast) SL._baseHi = SL._base; }
    SL.$('expTitle').textContent = 'Export · ' + cur.title;
    if (cur.width) wSeg.set(cur.width);
    SL.$('expModal').classList.add('on'); preview();
  };
  SL.initExport = () => {
    wSeg = SL.seg('expW', preview); fSeg = SL.seg('expF', preview); fontSeg = SL.seg('expFont', preview);
    SL.$('expClose').onclick = () => SL.$('expModal').classList.remove('on');
    SL.$('expModal').addEventListener('click', e => { if (e.target.id === 'expModal') SL.$('expModal').classList.remove('on'); });
    SL.$('expGo').onclick = download;
    document.addEventListener('keydown', e => { if (e.key === 'Escape') SL.$('expModal').classList.remove('on'); });
    document.querySelectorAll('[data-exp]').forEach(b => b.addEventListener('click', () => SL.openExport(b.dataset.exp)));
  };

  // ---------------------------------------------------------------- shared figure builders
  const titleText = (g, x, y, t, th) => g.append('text').attr('x', x).attr('y', y).attr('text-anchor', 'middle')
    .attr('font-family', th.font).attr('font-size', th.fs * 1.12).attr('fill', '#000').text(t);
  // Track map coloured by central pressure with colour bar (cartopy-style). o: {base,bbox,tracks,title,ag,panel,notes}
  SL.figTrack = (g, W, th, o) => {
    const storms = o.tracks.map(t => t.s), scale = SL.presScale(storms, o.ag || 'I');
    const titleH = o.title ? Math.round(th.fs * 1.9) : 0, cbW = 62, mapW = W - cbW;
    const mapH = Math.round(Math.min(mapW * 1.4, Math.max(mapW * 0.62, (mapW - 46) * SL.mercAspect(o.bbox) + 30)));
    if (o.title) titleText(g, mapW / 2 + 13, th.fs * 1.25, o.title, th);
    const mg = g.append('g').attr('transform', `translate(0,${titleH})`);
    const tracks = o.tracks.map(t => ({ ...t, colorBy: p => scale(SL.P(p, o.ag || 'I')), landfall: false, dates: t.dates ?? false }));
    const api = SL.drawMap(mg, mapW, mapH, { theme: th, base: o.base, bbox: o.bbox, tracks, panel: o.panel, cities: false, landFill: false });
    SL.drawColorbar(mg, mapW + 4, api.m.t + api.ih * 0.14, api.ih * 0.72, scale, `Central pressure (hPa), ${o.ag === 'J' ? 'JTWC' : 'IMD'}`, th);
    let h = titleH + mapH;
    if (o.notes && o.notes.length) { // small key for A/B tracks
      const ng = g.append('g').attr('transform', `translate(${api.m.l},${h + 4})`); let x = 0; const fs = th.fs * 0.85;
      o.notes.forEach(n => { ng.append('path').attr('d', SL.symbolPath(n.marker, 40)).attr('transform', `translate(${x + 6},${fs * 0.6})`).attr('fill', '#fff').attr('stroke', '#000').attr('stroke-width', 0.8);
        ng.append('line').attr('x1', x + 14).attr('x2', x + 30).attr('y1', fs * 0.6).attr('y2', fs * 0.6).attr('stroke', '#000').attr('stroke-width', 1.4).attr('stroke-dasharray', n.dash || null);
        const t = ng.append('text').attr('x', x + 35).attr('y', fs).attr('font-family', th.font).attr('font-size', fs).text(n.label);
        x += 45 + n.label.length * fs * 0.5; });
      h += fs + 10;
    }
    return h;
  };
  // Many tracks + the names listed under the map. o: {base,bbox,storms,title}
  SL.figTrackList = (g, W, th, o) => {
    const few = o.storms.length <= 20, pal = SL.PALETTE.pub;
    const col = (s, k) => few ? pal[k % pal.length] : (SL.GROUPS.find(gr => gr.test(s.r)) || SL.GROUPS[0]).pub;
    const titleH = o.title ? Math.round(th.fs * 1.9) : 0;
    const mapH = Math.round(Math.min(W * 1.3, Math.max(W * 0.6, (W - 46) * SL.mercAspect(o.bbox) + 30)));
    if (o.title) titleText(g, W / 2 + 13, th.fs * 1.25, o.title, th);
    const mg = g.append('g').attr('transform', `translate(0,${titleH})`);
    const api = SL.drawMap(mg, W, mapH, { theme: th, base: o.base, bbox: o.bbox, cities: false, landFill: false,
      tracks: o.storms.map((s, k) => ({ s, markers: false, dates: false, landfall: false, color: col(s, k), width: few ? 1.3 : 0.7 })) });
    o.storms.forEach((s, k) => { const p = api.proj([s.glon, s.glat]); if (p) mg.append('circle').attr('cx', api.m.l + p[0]).attr('cy', api.m.t + p[1]).attr('r', few ? 2.2 : 1.4).attr('fill', col(s, k)).attr('stroke', '#000').attr('stroke-width', 0.3); });
    // names under the figure
    const fs = th.fs * 0.74, rowH = fs + 4, colW = Math.max(150, fs * 13), ncol = Math.max(1, Math.floor((W - api.m.l) / colW));
    const items = few ? o.storms.map((s, k) => ({ c: col(s, k), t: `${s.name} (${SL.MON[s.month - 1]} ${s.year}, ${s.cat})` }))
      : [...SL.GROUPS.map(gr => ({ c: gr.pub, t: `${gr.label} tracks`, bold: true })), ...o.storms.map(s => ({ t: `${s.name} (${SL.MON[s.month - 1]} ${s.year}, ${s.cat})` }))];
    const lg = g.append('g').attr('transform', `translate(${api.m.l},${titleH + mapH + 8})`);
    lg.append('text').attr('x', 0).attr('y', fs).attr('font-family', th.font).attr('font-size', fs * 1.08).attr('font-weight', 700)
      .text(`${o.storms.length} cyclone${o.storms.length === 1 ? '' : 's'}${o.subtitle ? ' · ' + o.subtitle : ''}`);
    items.forEach((it, k) => { const x = (k % ncol) * colW, y = fs + 8 + Math.floor(k / ncol) * rowH;
      if (it.c) lg.append('line').attr('x1', x).attr('x2', x + 14).attr('y1', y + fs * 0.55).attr('y2', y + fs * 0.55).attr('stroke', it.c).attr('stroke-width', 2);
      lg.append('text').attr('x', x + (it.c ? 18 : 0)).attr('y', y + fs).attr('font-family', th.font).attr('font-size', fs).attr('font-weight', it.bold ? 700 : null).text(it.t); });
    return titleH + mapH + 8 + fs + 12 + Math.ceil(items.length / ncol) * rowH;
  };
})(window.SL);
