"""
Build the free download files shown on the Data page (data/downloads/):
  bob_cyclones.csv       one row per cyclone
  bob_track_points.csv   every track point (IMD and JTWC)
  bob_tracks.geojson     tracks as lines, for QGIS / ArcGIS
  enso_oni.csv           ONI and ENSO phase per 3-month season
  manifest.json          file list, sizes and row counts (read by the Data page)

  python scripts/build_downloads.py          (run after build_data.py; standard library only)
"""
import csv, json, os, re
from datetime import datetime, timezone

# the tracker website lives in public/tracker (override with NCT_SITE=path)
ROOT = os.environ.get("NCT_SITE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "tracker")
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "downloads")


def slugs(storms):
    """Same rule as the website: name-year, a repeated name in one year gets -2, -3 (formation order)."""
    seen, out = {}, {}
    for s in sorted(storms, key=lambda s: s["form"]):
        b = re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", f"{s['name']}-{s['year']}".lower()))
        seen[b] = seen.get(b, 0) + 1
        out[s["id"]] = b if seen[b] == 1 else f"{b}-{seen[b]}"
    return out


def t(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%d %H:%M")


def e(v):
    return "" if v is None else v


def main():
    os.makedirs(OUT, exist_ok=True)
    storms = json.load(open(os.path.join(DATA, "storms.json")))
    enso = json.load(open(os.path.join(DATA, "enso.json")))
    meta = json.load(open(os.path.join(DATA, "meta.json")))
    cfg = {}
    if os.path.exists(os.path.join(DATA, "config.json")):
        cfg = json.load(open(os.path.join(DATA, "config.json")))
        if "YOUR-USERNAME" in cfg.get("siteUrl", ""):
            cfg["siteUrl"] = ""
    site = (cfg["siteUrl"].rstrip("/") + "/") if cfg.get("siteUrl") else ""
    link = lambda sid: site + "#" + sl[sid] if site else ""
    sl = slugs(storms)
    files = []

    p = os.path.join(OUT, "bob_cyclones.csv")
    with open(p, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "name", "year", "month", "formed_utc", "genesis_lat", "genesis_lon", "category", "category_source",
                    "peak_wind_imd_kt", "peak_wind_jtwc_kt", "min_pres_imd_hpa", "min_pres_jtwc_hpa", "max_24h_change_imd_kt",
                    "rapid_intensification_imd", "rapid_intensification_jtwc", "ace_jtwc", "landfall_country",
                    "all_landfall_countries", "mean_speed_kmh", "duration_h", "formed_over_land", "land_depression", "provisional", "link"])
        for s in storms:
            dur = round((s["pts"][-1][0] - s["pts"][0][0]) / 3.6e6)
            w.writerow([s["id"], s["name"], s["year"], s["month"], t(s["form"]), e(s["glat"]), e(s["glon"]), s["cat"], s["catSrc"],
                        e(s["pkI"]), e(s["pkJ"]), e(s["mpI"]), e(s["mpJ"]), e(s["dv24"]), s["ri"], s["riJ"], e(s["ace"]),
                        s["lf"], s["lfAll"], e(s["speed"]), dur, bool(s.get("land")),
                        bool(s.get("land")) and s["cat"] in ("D", "DD", "Unknown"), s["prov"], link(s["id"])])
    files.append(dict(file="bob_cyclones.csv", title="Cyclone list", rows=len(storms),
                      desc="One row per cyclone: formation, peak wind and pressure (IMD and JTWC), category, rapid intensification, landfall, link."))

    p = os.path.join(OUT, "bob_track_points.csv")
    n = 0
    with open(p, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "name", "year", "time_utc", "lat", "lon", "imd_wind_kt", "imd_pres_hpa", "jtwc_wind_kt", "jtwc_pres_hpa",
                    "imd_category", "landfall", "landfall_country"])
        for s in storms:
            for q in s["pts"]:
                w.writerow([s["id"], s["name"], s["year"], t(q[0]), q[1], q[2], e(q[3]), e(q[4]), e(q[5]), e(q[6]), e(q[7]),
                            bool(q[8]), e(q[9])])
                n += 1
    files.append(dict(file="bob_track_points.csv", title="Track points", rows=n,
                      desc="Every position (3- or 6-hourly): time, latitude, longitude, IMD and JTWC wind and pressure, IMD category, landfall."))

    feats = [{"type": "Feature", "properties": {k: s[k] for k in ("id", "name", "year", "month", "cat", "pkI", "pkJ", "mpI", "lf")} |
              {"start_utc": t(s["pts"][0][0]), "end_utc": t(s["pts"][-1][0]), "link": link(s["id"])},
              "geometry": {"type": "LineString", "coordinates": [[q[2], q[1]] for q in s["pts"]]}} for s in storms]
    with open(os.path.join(OUT, "bob_tracks.geojson"), "w") as f:
        json.dump({"type": "FeatureCollection", "features": feats}, f, separators=(",", ":"))
    files.append(dict(file="bob_tracks.geojson", title="Tracks for GIS", rows=len(feats),
                      desc="Each cyclone as a line with its name, year, category and peak values (WGS84 longitude/latitude)."))

    p = os.path.join(OUT, "enso_oni.csv")
    n = 0
    with open(p, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["year", "season", "oni_c", "enso_phase"])
        name = {"EN": "El Nino", "LN": "La Nina", "N": "Neutral"}
        for y in sorted(enso["table"]):
            for k, c in enumerate(enso["table"][y]):
                if c:
                    w.writerow([y, enso["seasons"][k], c[0], name[c[1]]])
                    n += 1
    files.append(dict(file="enso_oni.csv", title="ENSO index (ONI)", rows=n,
                      desc="NOAA CPC Oceanic Niño Index for every 3-month season with the El Niño / La Niña / Neutral phase used on this site."))

    for fl in files:
        fl["bytes"] = os.path.getsize(os.path.join(OUT, fl["file"]))
    json.dump({"built": meta.get("built"), "files": files}, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    print("downloads:", ", ".join(f"{x['file']} ({x['bytes'] / 1e6:.2f} MB)" for x in files))


if __name__ == "__main__":
    main()
