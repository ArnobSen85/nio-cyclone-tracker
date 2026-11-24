"""
Build data/basemap.json — Natural Earth 1:10m land, coastline and country borders
for the Bay of Bengal region (the same Natural Earth data that cartopy uses).

  python scripts/build_basemap.py            # downloads Natural Earth (internet needed)
  python scripts/build_basemap.py DIR        # or use already-downloaded .shp files in DIR

Only numpy is needed (no GIS libraries): a minimal shapefile reader, rectangle
clipping and Douglas-Peucker simplification are included below.
"""
import io, json, os, struct, sys, urllib.request, zipfile
import numpy as np

# the tracker website lives in public/tracker (override with NCT_SITE=path)
ROOT = os.environ.get("NCT_SITE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "tracker")
OUT = os.path.join(ROOT, "data", "basemap.json")
BOX = (60.0, 110.0, -5.0, 35.0)          # lon0, lon1, lat0, lat1
TOL = 0.006                               # simplification tolerance (degrees, ~0.6 km)
LAYERS = {
    "land": ("physical", "ne_10m_land"),
    "coast": ("physical", "ne_10m_coastline"),
    "borders": ("cultural", "ne_10m_admin_0_boundary_lines_land"),
}
URLS = ["https://naciscdn.org/naturalearth/10m/{kind}/{name}.zip",
        "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/10m_{kind}/{name}.shp"]


def fetch_shp(kind, name, local_dir=None):
    if local_dir:
        with open(os.path.join(local_dir, name + ".shp"), "rb") as f:
            return f.read()
    last = None
    for u in URLS:
        url = u.format(kind=kind, name=name)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "NIO-StormLab/1.0"})
            data = urllib.request.urlopen(req, timeout=120).read()
            if url.endswith(".zip"):
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    return z.read(next(n for n in z.namelist() if n.endswith(".shp")))
            return data
        except Exception as e:          # try the next mirror
            last = e
    raise RuntimeError(f"could not download {name}: {last}")


def read_shp(buf):
    """Return list of parts (N,2 arrays) for PolyLine/Polygon shapefiles."""
    parts, pos = [], 100
    while pos + 8 <= len(buf):
        _, clen = struct.unpack(">2i", buf[pos:pos + 8]); pos += 8
        rec = buf[pos:pos + clen * 2]; pos += clen * 2
        stype = struct.unpack("<i", rec[:4])[0]
        if stype not in (3, 5, 13, 15, 23, 25):
            continue
        npart, npt = struct.unpack("<2i", rec[36:44])
        idx = list(struct.unpack(f"<{npart}i", rec[44:44 + 4 * npart])) + [npt]
        xy = np.frombuffer(rec[44 + 4 * npart:44 + 4 * npart + 16 * npt], "<f8").reshape(-1, 2)
        parts += [xy[idx[k]:idx[k + 1]] for k in range(npart)]
    return parts


def dp(pts, tol):
    """Douglas-Peucker simplification (iterative)."""
    n = len(pts)
    if n < 3:
        return pts
    keep = np.zeros(n, bool); keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        seg = pts[b] - pts[a]; L = np.hypot(*seg)
        d = pts[a + 1:b] - pts[a]
        dist = np.abs(seg[0] * d[:, 1] - seg[1] * d[:, 0]) / L if L > 0 else np.hypot(d[:, 0], d[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > tol:
            m = a + 1 + k; keep[m] = True; stack += [(a, m), (m, b)]
    return pts[keep]


def clip_line(p, box):
    """Keep the runs of a polyline inside the box (plus one point either side)."""
    x0, x1, y0, y1 = box
    inside = (p[:, 0] >= x0) & (p[:, 0] <= x1) & (p[:, 1] >= y0) & (p[:, 1] <= y1)
    runs, i = [], 0
    while i < len(p):
        if inside[i]:
            j = i
            while j + 1 < len(p) and inside[j + 1]:
                j += 1
            runs.append(p[max(0, i - 1):min(len(p), j + 2)]); i = j + 1
        else:
            i += 1
    return runs


def clip_ring(ring, box):
    """Sutherland-Hodgman clipping of a polygon ring to the box."""
    x0, x1, y0, y1 = box
    def clip(pts, inside, inter):
        out = []
        for k in range(len(pts)):
            cur, prev = pts[k], pts[k - 1]
            if inside(cur):
                if not inside(prev): out.append(inter(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(inter(prev, cur))
        return out
    def ix(xc):
        return lambda a, b: (xc, a[1] + (b[1] - a[1]) * (xc - a[0]) / (b[0] - a[0]))
    def iy(yc):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (yc - a[1]) / (b[1] - a[1]), yc)
    pts = [tuple(q) for q in ring]
    for inside, inter in ((lambda q: q[0] >= x0, ix(x0)), (lambda q: q[0] <= x1, ix(x1)),
                          (lambda q: q[1] >= y0, iy(y0)), (lambda q: q[1] <= y1, iy(y1))):
        if not pts: break
        pts = clip(pts, inside, inter)
    return np.array(pts) if len(pts) >= 3 else None


def rnd(a):
    return [[round(float(x), 3), round(float(y), 3)] for x, y in a]


def bbox_hits(p, box, pad=0.0):
    return not (p[:, 0].max() < box[0] - pad or p[:, 0].min() > box[1] + pad or p[:, 1].max() < box[2] - pad or p[:, 1].min() > box[3] + pad)


def main():
    local = sys.argv[1] if len(sys.argv) > 1 else None
    out = {"source": "Natural Earth 1:10m (land, coastline, admin-0 boundary lines)",
           "box": BOX, "land": {"type": "FeatureCollection", "features": []}}
    # land polygons: clip each ring, then simplify; close rings
    for ring in read_shp(fetch_shp(*LAYERS["land"], local)):
        if not bbox_hits(ring, BOX):
            continue
        c = clip_ring(ring, BOX)
        if c is None:
            continue
        c = dp(c, TOL)
        if len(c) < 3:
            continue
        r = rnd(c); r.append(r[0])
        out["land"]["features"].append({"type": "Feature", "properties": {}, "geometry": {"type": "Polygon", "coordinates": [r]}})
    for key in ("coast", "borders"):
        lines = []
        for part in read_shp(fetch_shp(*LAYERS[key], local)):
            if not bbox_hits(part, BOX):
                continue
            for run in clip_line(part, BOX):
                s = dp(run, TOL)
                if len(s) >= 2:
                    lines.append(rnd(s))
        out[key] = {"type": "MultiLineString", "coordinates": lines}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(out, f, separators=(",", ":"))
    n = sum(len(l) for l in out["coast"]["coordinates"])
    print(f"basemap.json: {len(out['land']['features'])} land polygons, {len(out['coast']['coordinates'])} coast lines "
          f"({n} pts), {len(out['borders']['coordinates'])} border lines, {os.path.getsize(OUT) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
