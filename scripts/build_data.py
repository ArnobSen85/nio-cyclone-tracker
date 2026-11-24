"""
Build the website data files for NIO StormLab (Bay of Bengal).

  python scripts/build_data.py [path/to/ibtracs.NI.list.v04r01.csv]

If no path is given, the latest IBTrACS North Indian file is downloaded from
NOAA NCEI. Writes:
  data/storms.json   every Bay of Bengal system (Depression and above, 1982-present)
  data/enso.json     ONI table + per-season ENSO phase (CPC episode rule)
  data/meta.json     build time and sources
Requires: pandas, numpy  (pip install -r scripts/requirements.txt)
"""
import json, os, subprocess, sys, tempfile, urllib.request
from datetime import datetime, timezone
import numpy as np
import pandas as pd

# the tracker website lives in public/tracker (override with NCT_SITE=path)
ROOT = os.environ.get("NCT_SITE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "tracker")
DATA = os.path.join(ROOT, "data")
IBTRACS_URL = ("https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-"
               "stewardship-ibtracs/v04r01/access/csv/ibtracs.NI.list.v04r01.csv")
FIRST_YEAR = 1982          # IMD (New Delhi) intensity record in IBTrACS starts here
SEAS = ["DJF", "JFM", "FMA", "MAM", "AMJ", "MJJ", "JJA", "JAS", "ASO", "SON", "OND", "NDJ"]


def get_csv():
    if len(sys.argv) > 1:
        return sys.argv[1]
    dst = os.path.join(tempfile.gettempdir(), "ibtracs.NI.list.v04r01.csv")
    print("downloading", IBTRACS_URL)
    urllib.request.urlretrieve(IBTRACS_URL, dst)
    return dst


def num(v, nd=1):
    if v is None or (isinstance(v, float) and np.isnan(v)) or pd.isna(v):
        return None
    v = round(float(v), nd)
    return int(v) if v.is_integer() else v


def build_storms(csv):
    work = tempfile.mkdtemp()
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "process_ibtracs.py"), csv, work],
                   check=True)
    pts = pd.read_csv(os.path.join(work, "nio_track_points.csv"), low_memory=False,
                      parse_dates=["TIME_UTC"])
    st = pd.read_csv(os.path.join(work, "nio_storms.csv"), parse_dates=["START_UTC", "LANDFALL_TIME_UTC"])
    st = st[(st.BASIN == "Bay of Bengal") & (st.SEASON >= FIRST_YEAR)]
    st = st[(st.PEAK_IMD_WIND_KT >= 17) | (st.PEAK_IMD_WIND_KT.isna() & (st.PEAK_JTWC_WIND_KT >= 25))]
    out = []
    for r in st.itertuples():
        t = pts[pts.SID == r.SID]
        t = t[t.IMD_WIND_KT.notna() | t.JTWC_WIND_KT.notna()]
        if t.empty:
            continue
        form = t[t.IMD_WIND_KT >= 17]
        f0 = (form.iloc[0] if len(form) else t.iloc[0])
        p = [[int(x.TIME_UTC.value // 10**6), num(x.LAT, 2), num(x.LON, 2), num(x.IMD_WIND_KT),
              num(x.IMD_PRES_HPA), num(x.JTWC_WIND_KT), num(x.JTWC_PRES_HPA),
              x.CATEGORY_IMD if isinstance(x.CATEGORY_IMD, str) else None,
              int(bool(x.LANDFALL_POINT)),
              x.LANDFALL_COUNTRY_APPROX if isinstance(x.LANDFALL_COUNTRY_APPROX, str) else None]
             for x in t.itertuples()]
        out.append(dict(
            id=r.SID, name=str(r.NAME).split(":")[0].title() if isinstance(r.NAME, str) else "Unnamed",
            year=int(r.SEASON), month=int(f0.TIME_UTC.month), form=int(f0.TIME_UTC.value // 10**6),
            glat=num(f0.LAT, 2), glon=num(f0.LON, 2),
            land=int(bool(f0.DIST2LAND_KM == 0)),          # formed over land (land depression)
            cat=r.CATEGORY, catSrc=r.CATEGORY_SOURCE,
            pkI=num(r.PEAK_IMD_WIND_KT), pkJ=num(r.PEAK_JTWC_WIND_KT),
            mpI=num(r.MIN_IMD_PRES_HPA), mpJ=num(r.MIN_JTWC_PRES_HPA),
            ace=num(r.ACE_JTWC, 2), aceI=num(r.ACE_IMD, 2), ri=bool(r.RI_IMD), riJ=bool(r.RI_JTWC),
            dv24=num(r.MAX_DV24_IMD_KT), lf=r.LANDFALL_COUNTRY_APPROX if isinstance(r.LANDFALL_COUNTRY_APPROX, str) else "",
            lfAll=r.ALL_LANDFALL_COUNTRIES if isinstance(r.ALL_LANDFALL_COUNTRIES, str) else "",
            speed=num(r.MEAN_TRANSLATION_SPEED_KMH), prov=bool(r.PROVISIONAL), pts=p))
    out.sort(key=lambda s: s["form"])
    # unnamed storms: give a readable label
    for s in out:
        if s["name"] in ("Not_Named", "Nan", "Unnamed"):
            s["name"] = "Unnamed " + datetime.fromtimestamp(s["form"] / 1000, timezone.utc).strftime("%d %b")
    return out


def build_enso():
    oni = pd.read_csv(os.path.join(DATA, "oni.csv"))
    series = []                                    # continuous seasonal sequence
    for r in oni.itertuples(index=False):
        for k, s in enumerate(SEAS):
            v = getattr(r, s)
            if not pd.isna(v):
                series.append([int(r.Year), k, float(v)])
    # CPC episode rule: >= 5 consecutive overlapping seasons beyond +-0.5
    phase = ["N"] * len(series)
    for sign, lab in ((1, "EN"), (-1, "LN")):
        run = []
        for i, (_, _, v) in enumerate(series + [[0, 0, 0.0]]):
            if i < len(series) and sign * v >= 0.5:
                run.append(i)
            else:
                if len(run) >= 5:
                    for j in run:
                        phase[j] = lab
                run = []
    table = {}
    for (y, k, v), ph in zip(series, phase):
        table.setdefault(str(y), [None] * 12)
        table[str(y)][k] = [v, ph]
    return dict(seasons=SEAS, table=table,
                source="NOAA CPC Oceanic Niño Index (ERSSTv6, centred 30-yr base periods)",
                rule="El Niño / La Niña when ONI >= +0.5 / <= -0.5 °C for at least 5 consecutive overlapping seasons")


def main():
    os.makedirs(DATA, exist_ok=True)
    storms = build_storms(get_csv())
    with open(os.path.join(DATA, "storms.json"), "w") as f:
        json.dump(storms, f, separators=(",", ":"))
    with open(os.path.join(DATA, "enso.json"), "w") as f:
        json.dump(build_enso(), f, separators=(",", ":"))
    meta = dict(built=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
                n=len(storms), first=FIRST_YEAR, last=max(s["year"] for s in storms),
                source="IBTrACS v04r01 (NOAA NCEI), North Indian Ocean; IMD/RSMC New Delhi and JTWC")
    with open(os.path.join(DATA, "meta.json"), "w") as f:
        json.dump(meta, f, indent=1)
    print(f"storms.json: {len(storms)} Bay of Bengal systems {FIRST_YEAR}-{meta['last']}")


if __name__ == "__main__":
    main()
