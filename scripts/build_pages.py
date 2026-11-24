"""
Build one small static page per cyclone so that search engines (Google) can find each storm,
plus a list of all cyclones, sitemap.xml and robots.txt.

  cyclone/<name-year>/index.html   e.g. cyclone/sidr-2007/  (facts, mini track map, link to the interactive view)
  cyclone/index.html               all cyclones, newest first
  sitemap.xml, robots.txt

  python scripts/build_pages.py     (run after build_data.py; standard library only)
Set "siteUrl" in data/config.json to the real address first (used in sitemap.xml and page links).
"""
import html, json, math, os, shutil, sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_downloads import slugs

# the tracker website lives in public/tracker (override with NCT_SITE=path)
ROOT = os.environ.get("NCT_SITE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "tracker")
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "cyclone")
CATNAME = {"D": "Depression", "DD": "Deep Depression", "CS": "Cyclonic Storm", "SCS": "Severe Cyclonic Storm",
           "VSCS": "Very Severe Cyclonic Storm", "ESCS": "Extremely Severe Cyclonic Storm", "SuCS": "Super Cyclonic Storm"}
CATCOL = {"NA": "#E4E8ED", "D": "#9DBCE0", "DD": "#4F86CC", "CS": "#F2C230", "SCS": "#EDA100", "VSCS": "#EB6834", "ESCS": "#C8461B", "SuCS": "#7E2A12"}
MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
H = html.escape

CSS = """:root{--bg:#F3F5F8;--panel:#fff;--panel2:#F7F9FB;--line:#E4E8EE;--ink:#1B2430;--ink2:#4A5563;--muted:#7A8494;--link:#1F5FBF;--sea:#E8F0F9;--land:#FBFAF7;--coast:#8796A8;--bord:#AAB4C0;--grid:#D3DEEA;--trk:#3B4757;--halo:#fff;--hd:linear-gradient(90deg,#163F80,#1F5FBF);--hdb:#F5B800}
[data-theme=dark]{--bg:#0E1116;--panel:#161A21;--panel2:#1C2129;--line:#2A303A;--ink:#E9ECEF;--ink2:#B4BCC6;--muted:#808A97;--link:#8EC0FF;--sea:#111A24;--land:#252C35;--coast:#7A8796;--bord:#5A6572;--grid:#232A33;--trk:#D9DEE4;--halo:#161A21;--hd:#0B0D11;--hdb:#1F6FE5}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Lato,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--link)}header{background:var(--hd);border-bottom:3px solid var(--hdb);padding:12px 20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
header a{color:rgba(255,255,255,.85);text-decoration:none;font-weight:700;font-size:14px}header .sp{flex:1}
.tbtn{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:6px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}
.logo{font-weight:900;letter-spacing:.06em;color:#fff!important}.logo i{display:inline-block;width:9px;height:20px;margin-right:9px;vertical-align:-4px;border-radius:2px;background:linear-gradient(180deg,#fff 0 50%,#F5B800 50%)}
main{max-width:920px;margin:18px auto;padding:22px 24px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 3px rgba(16,24,40,.06)}h1{margin:0 0 4px;font-size:28px}.sub{color:var(--ink2)}
.btn{display:inline-block;background:#EB6834;color:#fff;text-decoration:none;font-weight:700;padding:9px 14px;border-radius:6px;margin:14px 0}
table{border-collapse:collapse;width:100%;margin:10px 0}td,th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left}th{color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;background:var(--panel2)}
td:first-child{color:var(--ink2);width:42%}footer{color:var(--muted);font-size:12px;max-width:920px;margin:0 auto;padding:4px 20px 30px}
.list td:first-child{width:auto;color:var(--ink)}.cat{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;border:1px solid rgba(27,36,48,.35)}
.map{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px;margin:14px 0}.map .sea{fill:var(--sea)}.map .land{fill:var(--land);stroke:none}
.map .coast{fill:none;stroke:var(--coast);stroke-width:.8;stroke-linejoin:round}.map .bord{fill:none;stroke:var(--bord);stroke-width:.8;stroke-dasharray:2 2.5}
.map .grid{stroke:var(--grid)}.map text{fill:var(--muted);font-size:10px;paint-order:stroke;stroke:var(--halo);stroke-width:3px}.map .trk{fill:none;stroke:var(--trk);stroke-width:1.6}.map .trkh{fill:none;stroke:var(--halo);stroke-width:5}
.map .lf{fill:none;stroke:var(--ink);stroke-width:1.6}"""
THEME_JS = """<script>(function(){var t;try{t=localStorage.getItem('nio_theme')}catch(e){}if(!t)t=matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t);
window.nctTheme=function(){t=t==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('nio_theme',t)}catch(e){}};})();</script>"""


def head(title, desc, canon, depth):
    up = "../" * depth
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{H(title)}</title><meta name="description" content="{H(desc)}">{f'<link rel="canonical" href="{H(canon)}">' if canon else ''}
<meta property="og:title" content="{H(title)}"><meta property="og:description" content="{H(desc)}"><style>{CSS}</style>{THEME_JS}</head><body>
<header><a class="logo" href="{up}../"><i></i>NIO CYCLONE TRACKER</a><a href="{up}../#/archive/explorer">Archive</a><a href="{up}cyclone/">All cyclones</a><a href="{up}../#/analysis/climatology">Analysis</a><a href="{up}../#/about">About</a><span class="sp"></span><button class="tbtn" onclick="nctTheme()" aria-label="Switch light or dark theme">◐ Light / Dark</button></header><main>"""


FOOT = """</main><footer>Data: IBTrACS v04r01 (NOAA NCEI; IMD/RSMC New Delhi and JTWC). For research and teaching —
official warnings: IMD/RSMC New Delhi and the Bangladesh Meteorological Department.</footer></body></html>"""


BASE = None


def load_base():
    """Natural Earth coastline/borders/land from data/basemap.json (built by build_basemap.py)."""
    global BASE
    if BASE is None:
        p = os.path.join(DATA, "basemap.json")
        BASE = json.load(open(p)) if os.path.exists(p) else {}
    return BASE


def merc(lat):
    return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


def svg_track(s, w=640, h=420):
    """Mercator track map (true shape) with coastline (solid), borders (dotted) and land."""
    lo = [q[2] for q in s["pts"]]; la = [q[1] for q in s["pts"]]
    cx, cy = (min(lo) + max(lo)) / 2, (merc(min(la)) + merc(max(la))) / 2
    span_x = max(max(lo) - min(lo) + 6, 12); span_y = max(merc(max(la)) - merc(min(la)) + 5, 10)
    sc = min(w / span_x, h / span_y)                   # px per degree (x) == px per Mercator unit (y): true shape
    X = lambda v: (v - cx) * sc + w / 2
    Y = lambda v: h / 2 - (merc(v) - cy) * sc
    lon0, lon1 = cx - w / 2 / sc, cx + w / 2 / sc
    inv = lambda yy: math.degrees(2 * math.atan(math.exp(math.radians(cy + (h / 2 - yy) / sc))) - math.pi / 2)
    lat0, lat1 = inv(h), inv(0)

    def path(lines, closed=False):
        out = []
        for ln in lines:
            if not ln or max(p[0] for p in ln) < lon0 - 1 or min(p[0] for p in ln) > lon1 + 1 or max(p[1] for p in ln) < lat0 - 1 or min(p[1] for p in ln) > lat1 + 1:
                continue
            pts, last = [], None
            for p in ln:
                q = (round(X(p[0]), 1), round(Y(max(-85, min(85, p[1]))), 1))
                if last is None or abs(q[0] - last[0]) + abs(q[1] - last[1]) >= 0.9:
                    pts.append(q); last = q
            if len(pts) >= 2:
                out.append("M" + "L".join(f"{a:g},{b:g}" for a, b in pts) + ("Z" if closed else ""))
        return "".join(out)

    b = load_base()
    land = path([f["geometry"]["coordinates"][0] for f in b.get("land", {}).get("features", [])], True) if b else ""
    coast = path(b.get("coast", {}).get("coordinates", [])) if b else ""
    bord = path(b.get("borders", {}).get("coordinates", [])) if b else ""
    step = next(st for st in (1, 2, 5, 10) if st * sc >= 48)
    grid = "".join(f'<line class="grid" x1="{X(g):.1f}" x2="{X(g):.1f}" y1="0" y2="{h}"/><text x="{X(g):.1f}" y="{h - 6}" text-anchor="middle">{g}°E</text>'
                   for g in range(math.ceil(lon0 / step) * step, math.floor(lon1) + 1, step) if 18 < X(g) < w - 18)
    grid += "".join(f'<line class="grid" y1="{Y(g):.1f}" y2="{Y(g):.1f}" x1="0" x2="{w}"/><text x="5" y="{Y(g) - 3:.1f}">{g}°N</text>'
                    for g in range(math.ceil(lat0 / step) * step, math.floor(lat1) + 1, step) if 14 < Y(g) < h - 20)
    pts = " ".join(f"{X(q[2]):.1f},{Y(q[1]):.1f}" for q in s["pts"])
    dots = "".join(f'<circle cx="{X(q[2]):.1f}" cy="{Y(q[1]):.1f}" r="3.4" fill="{CATCOL.get(q[7] or "", CATCOL["NA"])}" stroke="#1B2430" stroke-opacity=".5" stroke-width=".7"/>' for q in s["pts"])
    lf = "".join(f'<circle class="lf" cx="{X(q[2]):.1f}" cy="{Y(q[1]):.1f}" r="8"/>' for q in s["pts"] if q[8])
    return (f'<svg class="map" viewBox="0 0 {w} {h}" role="img" aria-label="Track of {H(s["name"])} ({s["year"]})">'
            f'<rect class="sea" width="{w}" height="{h}"/><path class="land" d="{land}"/><path class="coast" d="{coast}"/><path class="bord" d="{bord}"/>{grid}'
            f'<polyline class="trkh" points="{pts}"/><polyline class="trk" points="{pts}"/>{dots}{lf}</svg>')


def main():
    storms = json.load(open(os.path.join(DATA, "storms.json")))
    cfg = json.load(open(os.path.join(DATA, "config.json"))) if os.path.exists(os.path.join(DATA, "config.json")) else {}
    if "YOUR-USERNAME" in cfg.get("siteUrl", ""):
        cfg["siteUrl"] = ""   # placeholder not filled in yet
    site = (cfg.get("siteUrl") or "").rstrip("/") + "/"
    sl = slugs(storms)
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    t = lambda ms: datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%d %b %Y, %H:%M UTC")
    for s in storms:
        slug, cat = sl[s["id"]], s["cat"]
        full = CATNAME.get(cat, cat)
        lf = next((q for q in s["pts"] if q[8]), None)
        title = f"Cyclone {s['name']} ({s['year']}) — Bay of Bengal track, wind and landfall | NIO Cyclone Tracker"
        if s["name"].startswith("Unnamed"):
            title = f"{full} of {s['name'][8:]} {s['year']} — Bay of Bengal | NIO Cyclone Tracker"
        desc = (f"{s['name']} ({s['year']}) was {"an" if full[0] in "AEIOU" else "a"} {full} ({cat}) in the Bay of Bengal, formed {t(s['form'])[:11]}. "
                f"Peak wind {s['pkI'] if s['pkI'] is not None else '–'} kt (IMD), lowest pressure {s['mpI'] if s['mpI'] is not None else '–'} hPa"
                + (f", landfall in {s['lf']}." if s["lf"] else "."))
        rows = [("Peak category", f'<span class="cat" style="background:{CATCOL.get(cat, CATCOL["NA"])}"></span><b>{cat}</b> — {H(full)}' + (" (estimated from JTWC)" if s["catSrc"] != "IMD" else "")),
                ("Formed", f"{t(s['form'])} at {s['glat']}°N, {s['glon']}°E"),
                ("Peak wind (IMD 3-min / JTWC 1-min)", f"{s['pkI'] if s['pkI'] is not None else '–'} / {s['pkJ'] if s['pkJ'] is not None else '–'} kt"),
                ("Lowest pressure (IMD / JTWC)", f"{s['mpI'] if s['mpI'] is not None else '–'} / {s['mpJ'] if s['mpJ'] is not None else '–'} hPa"),
                ("Landfall", f"{H(s['lf'])}, {t(lf[0])}" if lf and s["lf"] else "None in the record"),
                ("Rapid intensification", "Yes" if (s["ri"] or s["riJ"]) else "No"),
                ("Track", f"{t(s['pts'][0][0])} to {t(s['pts'][-1][0])} · {len(s['pts'])} positions"),
                ("IBTrACS id", s["id"] + (" (provisional)" if s["prov"] else ""))]
        os.makedirs(os.path.join(OUT, slug))
        with open(os.path.join(OUT, slug, "index.html"), "w") as f:
            f.write(head(title, desc, site + f"cyclone/{slug}/" if cfg.get("siteUrl") else "", 2) +
                    f"<h1>{H(s['name'])} ({s['year']})</h1><div class='sub'>{H(full)} · Bay of Bengal · {MON[s['month'] - 1]} {s['year']}</div>"
                    f"<a class='btn' href='../../../#/archive/{slug}'>Open the interactive track, wind and pressure →</a>{svg_track(s)}"
                    "<table>" + "".join(f"<tr><td>{a}</td><td>{b}</td></tr>" for a, b in rows) + "</table>"
                    f"<p class='sub'>{H(desc)}</p>" + FOOT)
    rows = "".join(f"<tr><td><a href='{sl[s['id']]}/'>{H(s['name'])}</a></td><td>{s['year']}</td><td>{MON[s['month'] - 1]}</td>"
                   f"<td><span class='cat' style='background:{CATCOL.get(s['cat'], CATCOL['NA'])}'></span>{s['cat']}</td><td>{H(s['lf'] or '–')}</td></tr>"
                   for s in sorted(storms, key=lambda s: -s["form"]))
    with open(os.path.join(OUT, "index.html"), "w") as f:
        f.write(head("All Bay of Bengal cyclones since 1982 | NIO Cyclone Tracker",
                     f"List of all {len(storms)} Bay of Bengal cyclones and depressions since 1982 with category, month and landfall.",
                     site + "cyclone/" if cfg.get("siteUrl") else "", 1) +
                f"<h1>All Bay of Bengal cyclones</h1><div class='sub'>{len(storms)} systems (Depression and stronger) since 1982, newest first.</div>"
                f"<table class='list'><tr><th>Name</th><th>Year</th><th>Month</th><th>Category</th><th>Landfall</th></tr>{rows}</table>" + FOOT)
    if cfg.get("siteUrl"):
        urls = [site, site + "cyclone/"] + [site + f"cyclone/{sl[s['id']]}/" for s in storms]
        with open(os.path.join(ROOT, "sitemap.xml"), "w") as f:
            f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                    "".join(f"  <url><loc>{H(u)}</loc></url>\n" for u in urls) + "</urlset>\n")
        with open(os.path.join(ROOT, "robots.txt"), "w") as f:
            f.write(f"User-agent: *\nAllow: /\nSitemap: {site}sitemap.xml\n")
    print(f"pages: {len(storms)} cyclone pages in cyclone/" + (", sitemap.xml, robots.txt" if cfg.get("siteUrl") else " (set siteUrl in data/config.json for sitemap.xml)"))


if __name__ == "__main__":
    main()
