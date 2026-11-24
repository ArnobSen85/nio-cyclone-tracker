"""
NIO StormLab - Step 2: process the IBTrACS North Indian Ocean best track.

Input : ibtracs.NI.list.v04r01.csv  (NOAA NCEI IBTrACS v04r01)
Output: nio_track_points.csv   - every track point, cleaned + derived values
        nio_storms.csv         - one row per storm (for the Cyclone Database page)
        storms_json/<SID>.json - one small file per storm (for the track plot)

Usage : python process_ibtracs.py ibtracs.NI.list.v04r01.csv out_dir
"""
import json, os, sys
import numpy as np
import pandas as pd

SRC = sys.argv[1] if len(sys.argv) > 1 else "ibtracs.NI.list.v04r01.csv"
OUT = sys.argv[2] if len(sys.argv) > 2 else "output"
os.makedirs(os.path.join(OUT, "storms_json"), exist_ok=True)

KT2KMH = 1.852
RI_KT = 30                      # rapid intensification threshold (kt / 24 h)

# ---------------------------------------------------------------- read
raw = pd.read_csv(SRC, skiprows=[1], keep_default_na=False,
                  na_values=[" ", ""], low_memory=False)
raw = raw[raw.TRACK_TYPE != "spur-merge"]          # duplicate spur tracks

# IBTrACS times are UTC already; file may hold two formats (ISO + m/d/Y)
t = pd.to_datetime(raw.ISO_TIME, format="%Y-%m-%d %H:%M:%S", errors="coerce")
t2 = pd.to_datetime(raw.ISO_TIME, format="%m/%d/%Y %H:%M", errors="coerce")
raw = raw.copy()
raw["TIME_UTC"] = t.fillna(t2)
assert raw.TIME_UTC.notna().all(), "unparsed times"

num = lambda c: pd.to_numeric(raw[c], errors="coerce")
grade = (raw.NEWDELHI_GRADE.str.strip()
         .replace({"SUCS": "SuCS", "SCS(H)": "VSCS"}))   # SCS(H) = old name, >=64 kt

p = pd.DataFrame({
    "SID": raw.SID, "SEASON": raw.SEASON, "NAME": raw.NAME.str.title(),
    "TIME_UTC": raw.TIME_UTC,
    "BASIN": raw.BASIN, "SUBBASIN": raw.SUBBASIN,
    "NATURE": raw.NATURE, "TRACK_TYPE": raw.TRACK_TYPE,
    "LAT": num("LAT"), "LON": num("LON"),
    "IMD_WIND_KT": num("NEWDELHI_WIND"),            # 3-min sustained
    "IMD_PRES_HPA": num("NEWDELHI_PRES"),
    "IMD_GRADE": grade, "IMD_CI": num("NEWDELHI_CI"),
    "JTWC_WIND_KT": num("USA_WIND"),                # 1-min sustained
    "JTWC_PRES_HPA": num("USA_PRES"),
    "JTWC_SSHS": num("USA_SSHS"),
    "WMO_WIND_KT": num("WMO_WIND"), "WMO_PRES_HPA": num("WMO_PRES"),
    "DIST2LAND_KM": num("DIST2LAND"), "LANDFALL_KM": num("LANDFALL"),
})
p = p.sort_values(["SID", "TIME_UTC"]).drop_duplicates(["SID", "TIME_UTC"])
p["IMD_WIND_KMH"] = (p.IMD_WIND_KT * KT2KMH).round(0)
p["JTWC_WIND_KMH"] = (p.JTWC_WIND_KT * KT2KMH).round(0)
p["SYNOPTIC_6H"] = (p.TIME_UTC.dt.minute == 0) & (p.TIME_UTC.dt.hour % 6 == 0)

# ------------------------------------------------- IMD category from wind
CATS = [(120, "SuCS"), (90, "ESCS"), (64, "VSCS"), (48, "SCS"),
        (34, "CS"), (28, "DD"), (17, "D"), (0, "L")]
CAT_RANK = {c: i for i, c in enumerate(["L", "D", "DD", "CS", "SCS",
                                        "VSCS", "ESCS", "SuCS"])}
def imd_cat(v):
    if pd.isna(v):
        return np.nan
    return next(c for lim, c in CATS if v >= lim)

p["CATEGORY_IMD"] = p.IMD_WIND_KT.map(imd_cat)

# ----------------------------------------------- basin of each storm
# storm basin = sub-basin of its first point in the Bay of Bengal / Arabian Sea
first_ni = (p[p.SUBBASIN.isin(["BB", "AS"])].groupby("SID").SUBBASIN.first())
p["STORM_BASIN"] = p.SID.map(first_ni)
p = p[p.STORM_BASIN.notna()]                 # drop storms never in BB/AS
p["STORM_BASIN"] = p.STORM_BASIN.map({"BB": "Bay of Bengal",
                                      "AS": "Arabian Sea"})

# ------------------------------------- translation speed / direction
g = p.groupby("SID")
lat1, lon1 = np.radians(g.LAT.shift()), np.radians(g.LON.shift())
lat2, lon2 = np.radians(p.LAT), np.radians(p.LON)
dlat, dlon = lat2 - lat1, lon2 - lon1
a = np.sin(dlat / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon / 2) ** 2
dist = 2 * 6371.0 * np.arcsin(np.sqrt(a))
hrs = (p.TIME_UTC - g.TIME_UTC.shift()).dt.total_seconds() / 3600
p["TRANSLATION_SPEED_KMH"] = (dist / hrs).round(1)
brg = np.degrees(np.arctan2(np.sin(dlon) * np.cos(lat2),
                            np.cos(lat1) * np.sin(lat2) -
                            np.sin(lat1) * np.cos(lat2) * np.cos(dlon)))
p["TRANSLATION_DIR_DEG"] = ((brg + 360) % 360).round(0)

# ------------------------------- 24-h intensity change & rapid intensification
def dv24(col):
    prev = p[["SID", "TIME_UTC", col]].copy()
    prev["TIME_UTC"] = prev.TIME_UTC + pd.Timedelta(hours=24)
    m = p[["SID", "TIME_UTC"]].merge(prev, on=["SID", "TIME_UTC"], how="left")
    return (p[col].values - m[col].values)

for ag in ["IMD", "JTWC"]:
    p[f"DV24_{ag}_KT"] = dv24(f"{ag}_WIND_KT")
    p[f"RI_{ag}"] = p[f"DV24_{ag}_KT"] >= RI_KT

# ----------------------------------------------------------- landfall
# landfall = first point over land (DIST2LAND == 0) after a point over water
prev_d = p.groupby("SID").DIST2LAND_KM.shift()
p["LANDFALL_POINT"] = (p.DIST2LAND_KM == 0) & (prev_d > 0)

def country(lat, lon):
    """Approximate coastal country of a landfall point (simple boxes).
    To be replaced with geoBoundaries polygons in the Bangladesh step."""
    if 88.9 <= lon < 89.2 and 21.0 <= lat <= 22.6:      return "India-Bangladesh border"
    if 92.2 < lon <= 92.5 and 20.3 <= lat <= 21.3:      return "Bangladesh-Myanmar border"
    if 89.05 <= lon <= 92.35 and 20.5 <= lat <= 23.5:   return "Bangladesh"
    if lon > 92.35 and lat < 28:                       return "Myanmar"
    if 79.4 <= lon <= 82.0 and 5.8 <= lat <= 9.9:      return "Sri Lanka"
    if 68.2 <= lon <= 89.05 and 6.0 <= lat <= 30:      return "India"
    if 61.6 <= lon < 68.2 and lat >= 23.6:             return "Pakistan"
    if 56.0 <= lon < 61.6 and lat >= 25.0:             return "Iran"
    if 51.9 <= lon < 60.0 and 16.6 <= lat < 26.5:      return "Oman"
    if 42.5 <= lon < 53.1 and 12.4 <= lat < 19.0:      return "Yemen"
    if 41.0 <= lon < 51.5 and 1.0 <= lat < 12.0:       return "Somalia"
    if 54.0 <= lon < 56.0 and 24.0 <= lat < 26.5:      return "UAE"
    return "Other/unknown"

lf = p[p.LANDFALL_POINT].copy()
lf["COUNTRY"] = [country(a, b) for a, b in zip(lf.LAT, lf.LON)]
p["LANDFALL_COUNTRY_APPROX"] = lf.COUNTRY.reindex(p.index)

# ------------------------------------------------------------ storm table
def ace(s, col):
    v = s.loc[s.SYNOPTIC_6H & (s[col] >= 35), col]
    return round((v ** 2).sum() / 1e4, 2) if len(v) else 0.0

rows = []
for sid, s in p.groupby("SID", sort=False):
    imd_pk = s.IMD_WIND_KT.max()
    jt_pk = s.JTWC_WIND_KT.max()
    # category: IMD peak wind; if no IMD data, JTWC 1-min x 0.93 (WMO conversion)
    if pd.notna(imd_pk):
        cat, src = imd_cat(imd_pk), "IMD"
    elif pd.notna(jt_pk):
        cat, src = imd_cat(jt_pk * 0.93), "JTWC x0.93"
    else:
        cat, src = "Unknown", "no wind data"
    ipk = s.IMD_WIND_KT.idxmax() if pd.notna(imd_pk) else (
          s.JTWC_WIND_KT.idxmax() if pd.notna(jt_pk) else s.index[0])
    cs = s[s.IMD_WIND_KT >= 34]
    l = lf[lf.SID == sid]
    l1 = l.iloc[0] if len(l) else None
    land_bd = l.COUNTRY.str.contains("Bangladesh").any()
    rows.append({
        "SID": sid, "SEASON": s.SEASON.iloc[0], "NAME": s.NAME.iloc[0],
        "BASIN": s.STORM_BASIN.iloc[0],
        "START_UTC": s.TIME_UTC.min(), "END_UTC": s.TIME_UTC.max(),
        "START_MONTH": s.TIME_UTC.min().month,
        "DURATION_HOURS": (s.TIME_UTC.max() - s.TIME_UTC.min()).total_seconds() / 3600,
        "DURATION_CS_HOURS": ((cs.TIME_UTC.max() - cs.TIME_UTC.min()).total_seconds() / 3600
                              if len(cs) else 0),
        "GENESIS_LAT": s.LAT.iloc[0], "GENESIS_LON": s.LON.iloc[0],
        "PEAK_IMD_WIND_KT": imd_pk, "PEAK_IMD_WIND_KMH": round(imd_pk * KT2KMH) if pd.notna(imd_pk) else np.nan,
        "PEAK_JTWC_WIND_KT": jt_pk, "PEAK_JTWC_WIND_KMH": round(jt_pk * KT2KMH) if pd.notna(jt_pk) else np.nan,
        "MIN_IMD_PRES_HPA": s.IMD_PRES_HPA.min(), "MIN_JTWC_PRES_HPA": s.JTWC_PRES_HPA.min(),
        "PEAK_TIME_UTC": s.loc[ipk, "TIME_UTC"], "PEAK_LAT": s.loc[ipk, "LAT"], "PEAK_LON": s.loc[ipk, "LON"],
        "CATEGORY": cat, "CATEGORY_RANK": CAT_RANK.get(cat, np.nan), "CATEGORY_SOURCE": src,
        "MAX_DV24_IMD_KT": s.DV24_IMD_KT.max(), "MAX_DV24_JTWC_KT": s.DV24_JTWC_KT.max(),
        "RI_IMD": bool(s.RI_IMD.any()), "RI_JTWC": bool(s.RI_JTWC.any()),
        "ACE_JTWC": ace(s, "JTWC_WIND_KT"), "ACE_IMD": ace(s, "IMD_WIND_KT"),
        "MEAN_TRANSLATION_SPEED_KMH": round(s.TRANSLATION_SPEED_KMH.mean(), 1),
        "N_LANDFALLS": len(l),
        "LANDFALL_TIME_UTC": l1.TIME_UTC if l1 is not None else pd.NaT,
        "LANDFALL_LAT": l1.LAT if l1 is not None else np.nan,
        "LANDFALL_LON": l1.LON if l1 is not None else np.nan,
        "LANDFALL_COUNTRY_APPROX": l1.COUNTRY if l1 is not None else "",
        "LANDFALL_IMD_WIND_KT": l1.IMD_WIND_KT if l1 is not None else np.nan,
        "LANDFALL_JTWC_WIND_KT": l1.JTWC_WIND_KT if l1 is not None else np.nan,
        "ALL_LANDFALL_COUNTRIES": ";".join(l.COUNTRY.drop_duplicates()),
        "LANDFALL_BANGLADESH": bool(land_bd),
        "MIN_DIST2LAND_KM": s.DIST2LAND_KM.min(),
        "N_POINTS": len(s), "PROVISIONAL": bool(s.TRACK_TYPE.str.contains("PROVISIONAL").any()),
    })
storms = pd.DataFrame(rows).sort_values("START_UTC")

# ------------------------------------------------------------ write
fmt = "%Y-%m-%d %H:%M"
pts_cols = ["SID", "SEASON", "NAME", "STORM_BASIN", "TIME_UTC", "SYNOPTIC_6H",
            "LAT", "LON", "SUBBASIN", "BASIN", "NATURE",
            "IMD_WIND_KT", "IMD_WIND_KMH", "IMD_PRES_HPA", "IMD_GRADE", "IMD_CI", "CATEGORY_IMD",
            "JTWC_WIND_KT", "JTWC_WIND_KMH", "JTWC_PRES_HPA", "JTWC_SSHS",
            "WMO_WIND_KT", "WMO_PRES_HPA",
            "TRANSLATION_SPEED_KMH", "TRANSLATION_DIR_DEG",
            "DV24_IMD_KT", "DV24_JTWC_KT", "RI_IMD", "RI_JTWC",
            "DIST2LAND_KM", "LANDFALL_KM", "LANDFALL_POINT", "LANDFALL_COUNTRY_APPROX",
            "TRACK_TYPE"]
p[pts_cols].to_csv(os.path.join(OUT, "nio_track_points.csv"), index=False, date_format=fmt)
storms.to_csv(os.path.join(OUT, "nio_storms.csv"), index=False, date_format=fmt)

js_cols = ["TIME_UTC", "LAT", "LON", "IMD_WIND_KT", "IMD_PRES_HPA", "CATEGORY_IMD",
           "JTWC_WIND_KT", "JTWC_PRES_HPA", "TRANSLATION_SPEED_KMH", "DIST2LAND_KM"]
info_map = storms.set_index("SID")
for sid, s in p.groupby("SID"):
    d = s[js_cols].copy()
    d["TIME_UTC"] = d.TIME_UTC.dt.strftime(fmt)
    info = json.loads(info_map.loc[[sid]].reset_index().to_json(orient="records", date_format="iso"))[0]
    rec = {"info": info,
           "track": {c: d[c].where(d[c].notna(), None).tolist() for c in js_cols},
           "source": "IBTrACS v04r01, NOAA NCEI (Knapp et al. 2010; Gahtan et al. 2024)"}
    with open(os.path.join(OUT, "storms_json", f"{sid}.json"), "w") as f:
        json.dump(rec, f, separators=(",", ":"), default=str)

print(f"points: {len(p):,}  storms: {len(storms):,}")
