# NIO Cyclone Tracker — project handoff

Upload this file together with `nio-cyclone-tracker.zip` to a new chat. It explains what the project is, what has been done, how it is built and what is left, so work can continue without the earlier conversation.

## 1. Goal

A free website that is the **one-stop source for Bay of Bengal (BoB) tropical cyclones**: a student, researcher or journalist can find any cyclone since 1982, see its track, wind and pressure, compare cyclones, study climatology and ENSO links, learn the basics, and download clean data with a citation.

- Name: **NIO Cyclone Tracker** (part of the NIO StormLab project). Not a warning service.
- Audience: students first (Bangladesh), then researchers.
- Hosting plan: GitHub Pages (static site, no server), weekly automatic data update by GitHub Actions, later a university sub-domain and a Zenodo DOI.

## 2. Current state (data version 21 Nov 2026)

- 358 BoB systems (Depression and stronger), 1982–2026, from IBTrACS v04r01 (IMD/RSMC New Delhi 3-min wind and JTWC 1-min wind kept separately). The 2026 season is provisional.
- ONI (ENSO) table through ASO 2026.
- Tested in Chromium at 1366×768, 1440×900, 1920×1080 and 390×844 (phone): no JavaScript errors.

## 3. Pages (hash routing in one `index.html`)

| Tab | Address | Contents |
|---|---|---|
| Cyclone explorer | `#explorer` or a cyclone address such as `#sidr-2007` | Category filter (All D+ / CS+ / SCS+) → cyclone dropdown; track map (colour by IMD class or pressure, play, copy link); wind & pressure charts (data source IMD/JTWC, time axis Date/Formation/Peak/Landfall, other cyclones in grey); readout; 6 key facts; optional Impacts card; figure export (PNG 300/600 dpi, SVG) and CSV |
| Compare cyclones | `#compare` | Category → cyclone A, B, swap; both tracks; wind & pressure lined up on formation/peak/landfall; intensity and track tables; figure export |
| ENSO | `#enso` | Season + category; 3 phase cards (cyclones per season in El Niño / La Niña / Neutral); sub-tabs: Year by year (ONI + counts), Lists by phase, By month, Tracks of one year |
| Climatology | `#climatology` | From/To year + category; 4 fact cards; sub-tabs: By month, By year, Year × month, Find tracks (month chips), Where they form (genesis points or 2° density, by season, area table), Landfall |
| About | `#about` | Short description, abbreviations, data-sources table, references, download table (from `data/downloads/manifest.json`) + citation with copy button, team cards from `data/team.json` |

The site has **only these five tabs** — the team asked not to add new sections (a Learn and a Data tab were tried and removed). Improvements go inside the existing sections.

Header: logo + "Bay of Bengal · 1982–2026 · Updated <date>" (from meta.json), tabs, search box (name and/or year; `/` focuses it; Enter opens).

## 4. Files

```
index.html                 all pages (sections #page-<name>)
assets/css/style.css       light theme: whitish-grey page #F3F5F8, white cards, blue header/brand #1F5FBF, yellow #F5B800/#EDA100 and orange #EB6834 accents
assets/vendor/d3.min.js    D3 v7.9.0 stored locally (topojson-client still from CDN, only for the coastline fallback)
assets/js/common.js        constants, themes, data loading, helpers (SL.val fallback, SL.ptCat, SL.subtabs, SL.fitH, slugs, tooltip)
assets/js/charts.js        D3 drawing: map, time series, bars, ONI, heat map, h-bars, mount/mapWidget
assets/js/export.js        publication-figure export dialog
assets/js/explorer.js, compare.js, enso.js, climatology.js, app.js (boot, routing, search, About: team, downloads, citation)
data/storms.json           built; one object per storm (see §5)
data/enso.json, oni.csv    ONI table + phase (CPC rule: ≥5 overlapping seasons beyond ±0.5 °C)
data/meta.json             build date, counts
data/config.json           siteUrl, repoUrl, feedbackUrl, doi, citeAuthors  ← fill in before launch
data/team.json             team profiles (placeholders now) + photos in assets/img/team/
data/impacts.json          per-cyclone impacts with sources (only an _example entry now)
data/downloads/            bob_cyclones.csv, bob_track_points.csv, bob_tracks.geojson, enso_oni.csv, manifest.json
cyclone/<slug>/index.html  static SEO page per cyclone + cyclone/index.html list; sitemap.xml/robots.txt when siteUrl is set
scripts/process_ibtracs.py clean IBTrACS, derive category, RI, landfall, ACE …
scripts/build_data.py      → storms.json, enso.json, meta.json
scripts/build_downloads.py → data/downloads/*
scripts/build_pages.py     → cyclone/*, sitemap.xml, robots.txt
scripts/build_basemap.py   → data/basemap.json (Natural Earth 1:10m; needs internet)
scripts/plot_track_cartopy.py  same figures in Python/cartopy
.github/workflows/update-data.yml  weekly: basemap (once), build_data, build_downloads, build_pages, commit
LICENSE (MIT code, CC BY 4.0 data), CITATION.cff, README.md (publishing steps)
```

## 5. Data model

`storms.json` = array sorted by formation time. Storm keys: `id` (IBTrACS SID), `name` ("Unnamed DD Mon" if unnamed), `year`, `month`, `form` (ms UTC, first point with IMD wind ≥ 17 kt), `glat`, `glon`, `cat` (peak IMD class; from JTWC×0.93 if no IMD, then `catSrc` = "JTWC x0.93"), `pkI`/`pkJ` peak wind, `mpI`/`mpJ` min pressure, `ace`, `aceI`, `ri`, `riJ`, `dv24`, `lf` (first landfall country, approximate), `lfAll`, `speed`, `prov`, `land` (1 = formation point over land), `pts`. In JS, `SL.isLand(s)` = formed over land and never reached CS (32 "land depressions"); `SL.keep(s)` hides them from ENSO/Climatology unless the user switches them on (`SL.opt.land`, `SL.setLand`).

Point = `[time_ms, lat, lon, imdWind, imdPres, jtwcWind, jtwcPres, imdClass, landfall(0/1), landfallCountry]`. 45% of points have no IMD wind (only JTWC) — the site shows the other agency's value with a small "JTWC"/"IMD" tag, and an estimated class marked "est.".

Cyclone address (slug) = lower-case `name-year` with non-letters → "-"; a repeated name in one year gets `-2` (only case: Herbert 1983). Same rule in JS (`common.js`) and Python (`build_downloads.slugs`).

## 6. Corrections already made (from the team's corrections.txt)

- Renamed to NIO Cyclone Tracker; removed "Bay of Bengal Cyclone Pulse"; replaced "358 systems · …" line with "Bay of Bengal · 1982–2026 · Updated <date>".
- Blue + yellow-orange colour scheme.
- Explorer: Category first (All (D+) | CS+ | SCS+), then Cyclone; chart controls moved onto their panel; map and charts fit the window (no cut-off); less text; clear line key; no missing values in readout/tooltip; different line styles for horizontal thresholds (faint solid), landfall (dashed vertical) and hover (solid); concise tooltip; date format "09 May 2023, 09:00 UTC".
- ENSO and Climatology simplified with sub-tabs.
- About: renamed, abbreviations first, organised data sources and references, team profiles with pictures.
- "Where cyclones form" map added (was listed "for later").
- 22 Nov 2026 review fixes: light/dark theme switch (header button, remembered, follows system on first visit; `SL.applyTheme`, CSS `[data-theme="dark"]`, every page has `refresh()`); land depressions excluded by default; cyclone pages redrawn in Mercator with coastline/borders/land from `data/basemap.json` and theme switch; non-overlapping longitude labels; compare map date-label colours fixed (A blue, B orange), A/B tags behind the start point, landfall labels stack instead of overlapping; city names hidden where they would cover a track; pressure chart fill removed; D / DD / Low colours made distinct; fact cards wrap cleanly; phone tab bar scrolls with a fade; ENSO "No ONI yet" legend; team photos default to initials (no 404s); download CSV has `formed_over_land` and `land_depression`.

## 7. Still to do (roadmap)

Needs the team (content):
1. Fill `data/config.json` (real siteUrl, Google Form feedback link, authors), `data/team.json` + photos.
2. Fill `data/impacts.json` for landfalling cyclones (deaths, evacuated, surge, damage) — every number with a source (BMD/IMD reports, ReliefWeb, EM-DAT).
3. Links to IMD RSMC preliminary reports / BMD bulletins per cyclone (could be a `reports` field in impacts.json).
4. Bangla version of the interface (needs translation; add a language switch).
5. Expert review of numbers; name reviewers on About.

Code (can be done by Claude):
6. Historical cyclones before 1982 from IBTrACS (e.g. 1970 Bhola, 1991), shown as "lower-quality data" (needs the IBTrACS CSV).
7. Landfall country from real country polygons instead of boxes (process_ibtracs.py).
8. Automatic ONI update from NOAA CPC in the workflow.
9. "Active now" box during the season (links only; not a warning service).
10. Optional: a light theme for printing; more phone polish.

Publishing (team, ~1 hour): GitHub repo → Pages → run the workflow → Zenodo release for a DOI → Google Search Console + sitemap → ask IT for a sub-domain. Steps are in README §0 and §2.

## 8. How to run locally

```bash
python -m http.server 8000      # in the project folder, then open http://localhost:8000
pip install -r scripts/requirements.txt
python scripts/build_data.py    # needs internet (downloads IBTrACS)
python scripts/build_downloads.py && python scripts/build_pages.py
```
Opening index.html by double-click does not work (the page loads JSON files).

## 9. Notes for the next assistant

- Keep IMD and JTWC separate; never join them into one line.
- Keep it simple for students: short text, one analysis visible at a time (sub-tabs), Category filter first.
- Do not add new tabs; customise the five existing sections.
- Every impact number must have a source. The site must always say it is not a warning service.
- Screen theme: `SL.THEME.screen` is filled from `SCREEN.light` or `SCREEN.dark` in common.js by `SL.applyTheme`; never hard-code a screen colour — add a key to both. `SL.THEME.pub` (journal figures: white, Times, boxed axes). All chart colours come from the theme.
- Colours: blue = selected data / cyclone A / La Niña; orange = cyclone B / El Niño / landfall; yellow = rapid intensification and highlights; grey = depressions, neutral, other agency. Category ramp D→SuCS: grey-blue → yellow → orange → brown. Category is shown as a coloured dot next to dark text (never yellow text on white).
