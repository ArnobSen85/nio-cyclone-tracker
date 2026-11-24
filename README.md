# NIO Cyclone Tracker

North Indian Ocean cyclone research platform: a landing page (React + Vite + Tailwind) with the
Bay of Bengal cyclone tracker (static HTML/JS + D3) opening inside it.

## How the site is organised

| Top bar | Opens | Tracker view |
|---|---|---|
| **Archive ▾** → Cyclone explorer | track, wind and pressure of one cyclone | `#/archive/explorer` |
| **Archive ▾** → Compare cyclones | two cyclones side by side | `#/archive/compare` |
| **Analysis ▾** → ENSO | El Niño, La Niña and cyclone formation | `#/analysis/enso` |
| **Analysis ▾** → Climatology | month-wise and year-wise statistics | `#/analysis/climatology` |
| **About** | data, definitions, team | `#/about` |
| Monitor, Prediction | "coming soon" pages | `#/monitor`, `#/prediction` |

- The tracker opens **under the landing-page top bar** (its own header is hidden when embedded).
- **☾ Dark / ☀ Light** switches the landing page and the tracker together; the choice is remembered (`nio_theme`).
- Every view has its own address, so links can be shared and the browser Back button works.
  A cyclone opens with `#/archive/mocha-2023` or by IBTrACS ID `#/archive/2023129N08091`.
- "Inspect" on the landing-page cyclone cards opens that cyclone in the explorer.
- Opening the old tracker address (`tracker/index.html#enso`) forwards to the landing page view.
  For testing the tracker alone use `tracker/index.html?standalone=1`.

## Folder structure

```
index.html, src/                 landing page (React)
  src/components/layout/Navbar.tsx      top bar with Archive / Analysis menus and the phone menu
  src/components/tracker/TrackerFrame.tsx  shows the tracker under the top bar, syncs theme + navigation
  src/lib/routes.ts                     page addresses (#/archive/explorer …)
  src/data/cycloneData.ts               landing-page content (cyclone cards use real IBTrACS IDs)
public/                          copied as-is into the built site
  assets/                        landing-page images
  tracker/                       the cyclone tracker website (index.html, assets/, data/, cyclone/)
scripts/                         Python: rebuild the tracker data, downloads, cyclone pages, coastline
docs/                            tracker README and project hand-off notes
.github/workflows/deploy.yml     build + publish to GitHub Pages, weekly data refresh
vite.config.ts, tsconfig.json    build settings (base './' = works at any address)
```

## Run on your computer

```bash
npm install          # once
npm run dev          # http://localhost:5173 — live reload
npm run build        # production build in dist/
npm run preview      # check the build
```

## Publish on GitHub Pages

1. Create a repository and push this folder (`node_modules/` and `dist/` are ignored).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. **Settings → Actions → General → Workflow permissions: Read and write permissions.**
4. The workflow *Build and deploy* runs on every push. The first run also builds the Natural Earth
   1:10m coastline (`public/tracker/data/basemap.json`) and commits it. The site appears at
   `https://YOUR-USERNAME.github.io/REPOSITORY/`.
5. Put that address in `public/tracker/data/config.json` (`siteUrl`, ending in `/tracker/`) so the
   cyclone pages get a sitemap and citation links.

The cyclone data refresh from IBTrACS every Monday (or **Actions → Build and deploy → Run workflow**).

## Add to the departmental website

```html
<iframe src="https://YOUR-USERNAME.github.io/REPOSITORY/#/archive/explorer"
        title="NIO Cyclone Tracker" style="width:100%;height:1400px;border:0" loading="lazy"></iframe>
```

or link to the address directly. Any view can be the start page, e.g. `#/analysis/climatology`.

## Updating the tracker data by hand

```bash
pip install -r scripts/requirements.txt
python scripts/build_basemap.py      # coastline (once; needs internet)
python scripts/build_data.py         # cyclones + ENSO (downloads the latest IBTrACS file)
python scripts/build_downloads.py    # CSV / GeoJSON downloads
python scripts/build_pages.py        # one page per cyclone in public/tracker/cyclone/
```

More detail on the tracker (definitions, figures, cartopy script): `docs/TRACKER_README.md`.
