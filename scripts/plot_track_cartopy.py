"""
Publication figures of a Bay of Bengal cyclone with cartopy + matplotlib.

  python scripts/plot_track_cartopy.py Mocha 2023                 # track map (IMD pressure)
  python scripts/plot_track_cartopy.py Amphan 2020 --agency JTWC  # JTWC pressure
  python scripts/plot_track_cartopy.py Sidr 2007 --series         # + wind/pressure time series
  python scripts/plot_track_cartopy.py Mocha 2023 --dates --proj platecarree --out figs

Track map: Natural Earth 1:10m coastline (solid) and country borders (dotted), track and
points coloured by central pressure (jet_r: low = dark red, high = dark blue), colour bar.
Reads data/storms.json from this repository. Needs: matplotlib, numpy, cartopy
(conda install -c conda-forge cartopy   or   pip install cartopy).
"""
import argparse, json, os
from datetime import datetime, timezone
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from matplotlib.colors import Normalize

# the tracker website lives in public/tracker (override with NCT_SITE=path)
ROOT = os.environ.get("NCT_SITE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "tracker")
plt.rcParams.update({"font.family": "serif", "font.serif": ["Times New Roman", "Liberation Serif", "DejaVu Serif"],
                     "font.size": 10, "axes.linewidth": 0.8, "xtick.direction": "in", "ytick.direction": "in",
                     "xtick.top": True, "ytick.right": True, "savefig.dpi": 300})


def load(name, year):
    storms = json.load(open(os.path.join(ROOT, "data", "storms.json")))
    for s in storms:
        if s["name"].lower() == name.lower() and s["year"] == year:
            return s
    raise SystemExit(f"{name} {year} not found in data/storms.json")


def arrays(s, agency):
    p = s["pts"]
    t = np.array([datetime.fromtimestamp(q[0] / 1000, timezone.utc).replace(tzinfo=None) for q in p])
    lat = np.array([q[1] for q in p], float); lon = np.array([q[2] for q in p], float)
    k = (5, 6) if agency == "JTWC" else (3, 4)
    f = lambda i: np.array([np.nan if q[i] is None else q[i] for q in p], float)
    return t, lat, lon, f(k[0]), f(k[1]), f(3), f(5), f(4), f(6), np.array([q[8] for q in p], bool)


def extent(lat, lon, pad_lon=3.0, pad_lat=2.2, min_w=13.0, min_h=10.0):
    cx, cy = (lon.min() + lon.max()) / 2, (lat.min() + lat.max()) / 2
    w, h = max(np.ptp(lon) + 2 * pad_lon, min_w), max(np.ptp(lat) + 2 * pad_lat, min_h)
    return [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2]


def plot_track(s, agency, proj, dates, out):
    import cartopy.crs as ccrs
    import cartopy.feature as cfeature
    t, lat, lon, _, pres, *_ , lf = arrays(s, agency)
    ok = ~np.isnan(pres)
    lo = 5 * np.floor(np.nanmin(pres) / 5) if ok.any() else 940
    hi = 5 * np.ceil(np.nanmax(pres) / 5) if ok.any() else 1000
    norm, cmap = Normalize(lo, hi), plt.get_cmap("jet_r")
    pc = ccrs.PlateCarree()
    crs = ccrs.Mercator() if proj == "mercator" else pc
    fig = plt.figure(figsize=(5.2, 6.6))
    ax = plt.axes(projection=crs)
    ax.set_extent(extent(lat, lon), crs=pc)
    ax.add_feature(cfeature.COASTLINE.with_scale("10m"), linewidth=0.7, edgecolor="black")
    ax.add_feature(cfeature.BORDERS.with_scale("10m"), linestyle=":", linewidth=0.7, edgecolor="black")
    # track segments coloured by pressure at the segment end
    for i in range(1, len(lon)):
        pv = pres[i] if ok[i] else pres[i - 1]
        ax.plot(lon[i - 1:i + 1], lat[i - 1:i + 1], color=cmap(norm(pv)) if not np.isnan(pv) else "0.5",
                linewidth=2.2, solid_capstyle="round", transform=pc, zorder=3)
    ax.scatter(lon[~ok], lat[~ok], s=26, facecolor="white", edgecolor="black", linewidth=0.5, transform=pc, zorder=4)
    sc = ax.scatter(lon[ok], lat[ok], c=pres[ok], cmap=cmap, norm=norm, s=30, edgecolor="black", linewidth=0.5,
                    transform=pc, zorder=5)
    if dates:
        for i, ti in enumerate(t):
            if ti.hour == 0 and ti.minute == 0:
                ax.text(lon[i] - 0.25, lat[i], ti.strftime("%d/%H"), fontsize=7.5, ha="right", va="center", transform=pc, zorder=6)
    gl = ax.gridlines(crs=pc, draw_labels=True, linewidth=0.4, color="gray", linestyle="--")
    gl.top_labels = gl.right_labels = False
    gl.xlabel_style = gl.ylabel_style = {"size": 8.5}
    cb = plt.colorbar(sc, ax=ax, shrink=0.62, pad=0.04)
    cb.set_label(f"Central pressure (hPa), {agency}")
    ax.set_title(f"Cyclone {s['name']} ({s['year']}) Track ({agency})", fontsize=11)
    name = os.path.join(out, f"{s['name']}_{s['year']}_track_{agency}")
    for ext in ("png", "pdf"):
        fig.savefig(f"{name}.{ext}", bbox_inches="tight")
    plt.close(fig)
    print("saved", name + ".png/.pdf")


def plot_series(s, out):
    t, *_ , wI, wJ, pI, pJ, lf = arrays(s, "IMD")
    fig, (a1, a2) = plt.subplots(2, 1, figsize=(6.5, 6.0), sharex=True)
    fig.subplots_adjust(hspace=0.08)
    kw_i = dict(color="black", marker="o", ms=3.2, lw=1.2, label="IMD (3-min)")
    kw_j = dict(color="#C0392B", ls="--", marker="s", ms=3.0, mfc="white", lw=1.2, label="JTWC (1-min)")
    a1.plot(t, wI, **kw_i); a1.plot(t, wJ, **kw_j)
    for v, c in [(34, "CS"), (48, "SCS"), (64, "VSCS"), (90, "ESCS"), (120, "SuCS")]:
        a1.axhline(v, color="gray", ls=":", lw=0.7); a1.text(1.005, v, c, transform=a1.get_yaxis_transform(), fontsize=7.5, va="center")
    a1.set_ylabel("Maximum sustained wind (kt)"); a1.set_ylim(0, 20 * np.ceil((np.nanmax(np.r_[wI, wJ]) + 12) / 20))
    a2.plot(t, pI, **kw_i); a2.plot(t, pJ, **kw_j)
    a2.set_ylabel("Central pressure (hPa)")           # normal axis: high values at the top
    if lf.any():
        for a in (a1, a2):
            a.axvline(t[lf][0], color="black", ls="-.", lw=0.8)
        a1.text(t[lf][0], a1.get_ylim()[1] * 0.97, " Landfall", va="top", fontsize=8.5)
    a1.legend(loc="upper left", frameon=True, edgecolor="black", fancybox=False)
    a2.xaxis.set_major_locator(mdates.DayLocator()); a2.xaxis.set_major_formatter(mdates.DateFormatter("%d/%m"))
    a2.set_xlabel("Date (dd/mm, UTC)")
    for a, lab in ((a1, "(a)"), (a2, "(b)")):
        a.text(0.015, 0.96, lab, transform=a.transAxes, fontweight="bold", va="top")
        a.minorticks_on()
    name = os.path.join(out, f"{s['name']}_{s['year']}_wind_pressure")
    for ext in ("png", "pdf"):
        fig.savefig(f"{name}.{ext}", bbox_inches="tight")
    plt.close(fig)
    print("saved", name + ".png/.pdf")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("name"); ap.add_argument("year", type=int)
    ap.add_argument("--agency", choices=["IMD", "JTWC"], default="IMD")
    ap.add_argument("--proj", choices=["mercator", "platecarree"], default="mercator")
    ap.add_argument("--dates", action="store_true", help="label positions at 00 UTC (DD/HH)")
    ap.add_argument("--series", action="store_true", help="also plot wind and pressure time series")
    ap.add_argument("--no-map", action="store_true", help="skip the cartopy track map")
    ap.add_argument("--out", default="figures")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    storm = load(a.name, a.year)
    if not a.no_map:
        plot_track(storm, a.agency, a.proj, a.dates, a.out)
    if a.series:
        plot_series(storm, a.out)
