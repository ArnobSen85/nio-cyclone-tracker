> **Note:** this file describes the cyclone tracker part of the site. In this repository the tracker website is in `public/tracker/` and its Python scripts are in `scripts/` at the top level. See the main `README.md` for publishing the whole site.

# NIO Cyclone Tracker

An interactive website for Bay of Bengal tropical cyclones (Depression and stronger, 1982 – present), built from the IBTrACS best-track archive.

**Pages**

| Page | What it shows |
|---|---|
| **Cyclone explorer** (`#explorer`) | Track on a true-shape (Mercator) map coloured by IMD class, linked wind and pressure time series, rapid-intensification shading, landfall, play-back, comparison with all other cyclones (grey lines), key facts |
| **Compare cyclones** (`#compare`) | Two cyclones: both tracks on one map, wind and pressure on a common time axis (aligned on formation, peak or landfall), intensity and track statistics (length, speed, heading, sinuosity, formation / landfall separation) |
| **ENSO** (`#enso`) | ONI for every season; cyclone counts per year coloured by ENSO phase; **El Niño years, La Niña years and Neutral years with the cyclones that formed in each** (downloadable CSV); **month-wise cyclone formation by ENSO phase**; tracks of any year |
| **Climatology** (`#climatology`) | Month-wise and year-wise frequency (stacked by class), year × month table (CSV); **Cyclone finder** — choose start year, end year and one or more months to get the total, the names (year-wise and month-wise) and a map of the tracks with the names listed below; landfall by country |
| **About** (`#about`) | Abbreviations, data used, references, data downloads and citation, team profiles |

**Every cyclone has its own address**, e.g. `…/#sidr-2007` or `…/#unnamed-22-sep-2026` (repeated names in one year get `-2`). The search box in the header (shortcut: `/`) finds cyclones by name and/or year. For Google, `scripts/build_pages.py` also writes a static page per cyclone at `cyclone/<name-year>/` plus `sitemap.xml`.

**Maps:** Mercator projection (true shape) with Natural Earth 1:10m **coastlines (solid) and country borders (dotted)** — the same data cartopy uses — stored in `data/basemap.json`.

**Publication figures:** every track map and time-series plot (and the climatology / ENSO charts) can be exported in journal style — white background, Times or Arial, boxed axes with inward ticks, panel labels (a)–(c), class markers that print in grey-scale — as **PNG at 300 or 600 dpi** or **vector SVG**. Track maps follow the cartopy style: title, coastline, dotted borders, track and points coloured by central pressure (jet, low = red) with a colour bar, at single-column (3.5 in), 1.5-column (5.5 in) or double-column (7.2 in) width.

---

## 0 · Before you publish — fill in `data/config.json`

```json
{ "siteUrl": "https://YOUR-USERNAME.github.io/bob-cyclone-pulse/",   // real address (used for sitemap, citation, links)
  "repoUrl": "https://github.com/YOUR-USERNAME/bob-cyclone-pulse",
  "feedbackUrl": "https://forms.gle/…",     // Google Form for “Report an error” (link appears in the footer)
  "doi": "10.5281/zenodo.…",                // after the first Zenodo release
  "citeAuthors": "Rahman, A., Hossain, B., …" }
```
Then run `python scripts/build_downloads.py` and `python scripts/build_pages.py` (or let the weekly workflow do it).

**Get a DOI (Zenodo):** log in to zenodo.org with GitHub → *GitHub* → switch the repository on → on GitHub make a *Release* (e.g. v1.0). Zenodo archives it and gives a DOI; put it in `config.json`.

**Google:** add the site in Google Search Console, verify, and submit `sitemap.xml`.

**Impacts:** add entries to `data/impacts.json` (key = cyclone address like `sidr-2007`), only with a published source for every number. They appear as an “Impacts” card on the cyclone.

## 1 · Folder structure

```
index.html                  the website (one page, five tabs)
assets/css/style.css        design (dark theme; main colours blue + yellow-orange)
assets/js/common.js         constants, data + coastline loading, helpers
assets/js/charts.js         all drawing (D3): maps, time series, bars, heat map
assets/js/export.js         publication figure export (PNG / SVG)
assets/js/explorer.js       Cyclone explorer page
assets/js/compare.js        Compare page
assets/js/enso.js           ENSO page
assets/js/climatology.js    Climatology page
assets/js/app.js            start-up and page routing
data/storms.json            Bay of Bengal systems (built by the script)
data/enso.json              ONI table + ENSO phase per season (built by the script)
data/meta.json              build date and sources
data/oni.csv                NOAA CPC ONI table (input for enso.json)
data/team.json              team profiles shown on the About page (edit by hand)
data/config.json            site address, feedback form, DOI, citation authors (edit by hand — see §0)
data/impacts.json           deaths / surge / damage per cyclone, with sources (fill by hand)
data/downloads/             free download files listed on the About page (built by scripts/build_downloads.py)
cyclone/                    one static page per cyclone for search engines (built by scripts/build_pages.py)
assets/vendor/d3.min.js     D3 library stored locally (no CDN needed)
LICENSE, CITATION.cff       MIT for code, CC BY 4.0 for data; citation metadata for GitHub/Zenodo
assets/img/team/            team photos
data/basemap.json           Natural Earth 1:10m coastline/borders/land (built by the workflow — see §2)
scripts/build_data.py       rebuilds the data files from IBTrACS
scripts/build_basemap.py    builds data/basemap.json from Natural Earth 1:10m
scripts/plot_track_cartopy.py  the same figures in Python with cartopy (see §6)
scripts/process_ibtracs.py  cleaning + derived values (category, RI, landfall, ACE …)
scripts/requirements.txt    pandas, numpy
.github/workflows/update-data.yml   weekly automatic data update
.nojekyll                   tells GitHub Pages to serve files as they are
```

No build step and no server code: it is a static site. Libraries (D3, TopoJSON) and the Natural Earth coastlines load from the jsDelivr CDN.

## 2 · Publish on GitHub Pages (free)

1. Create a GitHub account (if needed) and a **new public repository**, e.g. `bob-cyclone-pulse`.
2. Upload everything in this folder (keep the folder structure): on the repository page click **Add file → Upload files**, drag in the whole folder contents, then **Commit changes**.
   *Or with git:*
   ```bash
   git init && git add . && git commit -m "NIO Cyclone Tracker website"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/bob-cyclone-pulse.git
   git push -u origin main
   ```
   The `.github` and `.nojekyll` items start with a dot and may be hidden in your file browser — make sure they are uploaded too (with drag-and-drop, upload the `.github/workflows/update-data.yml` file into a folder of that name).
3. In the repository go to **Settings → Pages**. Under *Build and deployment* choose **Source: Deploy from a branch**, **Branch: main**, folder **/ (root)**, and **Save**.
4. Open the **Actions** tab. The workflow *Update cyclone data* runs automatically after your upload (if GitHub asks, click *I understand my workflows, go ahead and enable them*, then **Run workflow**). It downloads Natural Earth 1:10m and writes `data/basemap.json` (coastline + borders), and refreshes the cyclone data. Allow it to push: **Settings → Actions → General → Workflow permissions → Read and write permissions**.
5. After 1–2 minutes the site is live at
   `https://YOUR-USERNAME.github.io/bob-cyclone-pulse/`

   Until `data/basemap.json` exists, the site loads the same Natural Earth coastlines from the jsDelivr CDN, so the map is shown from the first minute. You can also build the file on your own computer: `python scripts/build_basemap.py`, then upload `data/basemap.json`.

Direct links to pages: add `#explorer`, `#compare`, `#enso`, `#climatology` or `#about` to the address.

## 3 · Add it to the departmental website

**Option A — embed (the site appears inside a department page).** Ask the web administrator to paste this where the page should appear:

```html
<iframe src="https://YOUR-USERNAME.github.io/bob-cyclone-pulse/#explorer"
        title="NIO Cyclone Tracker"
        style="width:100%; height:1500px; border:0;"
        loading="lazy" allow="fullscreen"></iframe>
```

- Change `#explorer` to `#climatology`, `#enso` or `#compare` to open a different tab.
- Increase `height` if the bottom is cut off (1500–2200 px works on desktop).
- Note: figure downloads work inside an iframe in Chrome, Edge and Firefox. If the department CMS blocks iframes or downloads, use Option B.

**Option B — link or button.**

```html
<a href="https://YOUR-USERNAME.github.io/bob-cyclone-pulse/" target="_blank" rel="noopener">
  NIO Cyclone Tracker — interactive Bay of Bengal cyclone explorer
</a>
```

**Option C — own address.** If the department gives you a sub-domain (e.g. `cyclone.dept.du.ac.bd`), add it under **Settings → Pages → Custom domain** and ask IT to create a CNAME record pointing to `YOUR-USERNAME.github.io`.

## 4 · Keeping the data up to date

**Automatic:** the workflow in `.github/workflows/update-data.yml` downloads the newest IBTrACS North Indian Ocean file every Monday, rebuilds `data/*.json` and commits them; Pages republishes automatically. Run it by hand from the **Actions** tab → *Update cyclone data* → **Run workflow**. (If GitHub asks, enable Actions for the repository once. Under **Settings → Actions → General → Workflow permissions** choose *Read and write permissions*.)

**Manual (on your computer):**

```bash
pip install -r scripts/requirements.txt
python scripts/build_data.py                       # downloads the latest IBTrACS file
python scripts/build_data.py path/to/ibtracs.NI.list.v04r01.csv   # or use a local copy
python scripts/build_downloads.py                  # download files for the Data page
python scripts/build_pages.py                      # one page per cyclone + sitemap
```

**ENSO (ONI):** `data/oni.csv` holds the NOAA CPC Oceanic Niño Index (ERSSTv6). Update it a few times a year from
<https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/oni/v6/index.php> (copy the new values into the CSV), then run the build script. NOAA CPC now uses the *Relative* ONI (RONI) for official monitoring; the site states that it uses ONI.

## 5 · Test on your computer

The page loads JSON files, so open it through a small local web server (opening `index.html` by double-click will not load the data):

```bash
cd bob-cyclone-pulse
python -m http.server 8000
# then open http://localhost:8000
```

## 6 · Figures with cartopy (Python)

`scripts/plot_track_cartopy.py` makes the same track figure with cartopy (Natural Earth 1:10m coastline and dotted borders, track coloured by central pressure, colour bar), plus the wind / pressure time series:

```bash
conda install -c conda-forge cartopy        # or: pip install cartopy
python scripts/plot_track_cartopy.py Mocha 2023                  # figures/Mocha_2023_track_IMD.png + .pdf
python scripts/plot_track_cartopy.py Amphan 2020 --agency JTWC --dates --series
```

Options: `--agency IMD|JTWC`, `--proj mercator|platecarree`, `--dates` (00 UTC labels), `--series` (wind and pressure time series), `--out DIR`.

## 7 · Team profiles (About page)

Edit `data/team.json` — one entry per person:

```json
{ "name": "Dr. A. Rahman", "role": "Project lead", "affiliation": "Department …, University …",
  "photo": "assets/img/team/arahman.jpg", "email": "name@example.com",
  "links": [{ "label": "Google Scholar", "url": "https://scholar.google.com/…" }] }
```

Put the photos in `assets/img/team/` (square images, about 400 × 400 px, JPG) and write the path in `"photo"`. Leave `"photo": ""` until a photo exists — the person's initials are shown instead (no broken image).

## 8 · Definitions

- **Intensity classes (IMD):** D 17–27 kt, DD 28–33, CS 34–47, SCS 48–63, VSCS 64–89, ESCS 90–119, SuCS ≥ 120 kt (3-min sustained wind). If IMD intensity is missing, the class is estimated from JTWC 1-min wind × 0.93.
- **Formation month:** first track point with IMD wind ≥ 17 kt (used for climatology and ENSO).
- **Rapid intensification:** increase of ≥ 30 kt in 24 h.
- **Landfall:** first track point over land after a point over water (IBTrACS `DIST2LAND`). Country is approximate (coastal boxes); points within ~0.15° of the India–Bangladesh or Bangladesh–Myanmar coastal border are labelled as border cases.
- **ENSO year (ENSO page):** a year is El Niño / La Niña / Neutral according to the phase of the majority of the 3-month seasons in the selected cyclone season (e.g. Oct–Dec).
- **ENSO phase:** CPC rule — El Niño / La Niña when ONI ≥ +0.5 °C / ≤ −0.5 °C for at least five consecutive overlapping 3-month seasons. A cyclone gets the phase of the season centred on its formation month.
- **ACE:** Σ v² / 10⁴ over 6-hourly JTWC winds ≥ 35 kt.
- **Land depression:** a system whose formation point is over land (IBTrACS `DIST2LAND` = 0) and that never reached Cyclonic Storm (32 systems, mostly monsoon depressions over India). They are **excluded from the ENSO and Climatology statistics by default** ("Land depressions: Exclude / Include" switch); they stay in the explorer and the downloads (columns `formed_over_land`, `land_depression`). Cyclones such as Nisha 2008 (formed over Sri Lanka) and Pabuk 2018 (crossed from the Gulf of Thailand) are kept.

## Light and dark theme

The **☾ Dark / ☀ Light** button in the header switches the whole site (also the cyclone pages). The choice is remembered in the browser; on a first visit the site follows the phone/computer setting. Colour meanings are the same in both themes (blue = cyclone A / La Niña, orange = cyclone B / El Niño / landfall, yellow = rapid intensification). Downloaded publication figures are always white, journal style.

## 9 · Data sources and citation

- Knapp, K. R., Kruk, M. C., Levinson, D. H., Diamond, H. J., & Neumann, C. J. (2010). The International Best Track Archive for Climate Stewardship (IBTrACS). *Bull. Amer. Meteor. Soc.*, 91, 363–376.
- Gahtan, J., Knapp, K. R., Schreck, C. J., Diamond, H. J., Kossin, J. P., & Kruk, M. C. (2024). International Best Track Archive for Climate Stewardship (IBTrACS) Project, Version 4r01. NOAA NCEI. doi:10.25921/82ty-9e16
- NOAA Climate Prediction Center, Oceanic Niño Index (ERSSTv6).
- Natural Earth (public domain) via the `world-atlas` package.

Research and education only. Official forecasts and warnings: IMD / RSMC New Delhi and the Bangladesh Meteorological Department.
