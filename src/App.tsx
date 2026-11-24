import React, { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/landing/HeroSection';
import { DevastatingCyclones } from './components/landing/DevastatingCyclones';
import { FeatureGrid3Col } from './components/landing/FeatureGrid3Col';
import { ExploreDataAccordion } from './components/landing/ExploreDataAccordion';
import { ModuleCards } from './components/landing/ModuleCards';
import { TrackerFrame } from './components/tracker/TrackerFrame';
import { AppLocation, DecadeStormCard, RouteId, TrackerView } from './types/cyclone';
import { DEFAULT_VIEW, VIEW_ROUTE, isTrackerRoute, parseHash, toHash } from './lib/routes';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('nio_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [loc, setLoc] = useState<AppLocation>(() => parseHash(window.location.hash));
  const [notice, setNotice] = useState<string | null>(null);
  // the tracker loads the first time one of its views is opened, then stays loaded
  const [trackerLoaded, setTrackerLoaded] = useState<boolean>(() => isTrackerRoute(parseHash(window.location.hash).route));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    localStorage.setItem('nio_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // back / forward buttons and typed addresses
  useEffect(() => {
    const onHash = () => setLoc(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: AppLocation) => {
    const full: AppLocation =
      isTrackerRoute(next.route) && !next.view ? { ...next, view: DEFAULT_VIEW[next.route] } : next;
    if (isTrackerRoute(full.route)) setTrackerLoaded(true);
    setNotice(null);
    setLoc(full);
    const hash = toHash(full);
    if (hash !== window.location.hash) {
      if (hash) window.location.hash = hash;
      else history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // footer, module cards and accordion pass a section name only
  const navigateRoute = useCallback((route: RouteId) => navigate({ route }), [navigate]);

  // the user moved inside the tracker: keep the menu highlight and address in step (no new history entry)
  const onTrackerRoute = useCallback((view: TrackerView, storm?: string) => {
    const next: AppLocation = { route: VIEW_ROUTE[view], view, storm };
    setLoc(next);
    const hash = toHash(next);
    if (hash !== window.location.hash) history.replaceState(null, '', hash);
  }, []);

  const handleInspectDecadeStorm = (storm: DecadeStormCard) => {
    if (storm.subBasin === 'Arabian Sea') {
      setNotice(`${storm.name} (${storm.year}) formed in the Arabian Sea. The archive covers Bay of Bengal cyclones.`);
      return;
    }
    navigate({ route: 'archive', view: 'explorer', storm: storm.sid });
  };

  const inTracker = isTrackerRoute(loc.route);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar location={loc} onNavigate={navigate} darkMode={darkMode} onToggleTheme={() => setDarkMode((d) => !d)} />

      {notice && (
        <div
          className="border-b px-4 py-2.5 text-center text-xs font-medium"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="ml-3 underline" style={{ color: 'var(--link-blue)' }}>
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1">
        {loc.route === 'landing' && (
          <>
            <HeroSection darkMode={darkMode} />
            <DevastatingCyclones onInspectStorm={handleInspectDecadeStorm} />
            <FeatureGrid3Col />
            <ExploreDataAccordion
              onOpenArchive={() => navigate({ route: 'archive', view: 'explorer' })}
              onNavigate={navigateRoute}
            />
            <ModuleCards onNavigate={navigateRoute} />
          </>
        )}

        {/* Archive (explorer, compare), Analysis (ENSO, climatology) and About open here, under the top bar */}
        {trackerLoaded && (
          <TrackerFrame
            active={inTracker}
            view={loc.view ?? 'explorer'}
            storm={loc.storm}
            darkMode={darkMode}
            onRoute={onTrackerRoute}
          />
        )}

        {(loc.route === 'monitor' || loc.route === 'prediction') && (
          <section className="container-nio py-16">
            <span
              className="rounded border px-2.5 py-1 font-mono-data text-xs font-semibold"
              style={{ backgroundColor: 'var(--control-bg)', borderColor: 'var(--border-color)', color: 'var(--link-blue)' }}
            >
              Coming soon
            </span>
            <h1 className="font-serif-display mt-3 text-3xl font-bold capitalize" style={{ color: 'var(--text-primary)' }}>
              {loc.route === 'monitor' ? 'Live monitor' : 'Prediction'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--text-muted)' }}>
              {loc.route === 'monitor'
                ? 'Active systems over the Bay of Bengal and Arabian Sea will appear here.'
                : 'Track and intensity guidance will appear here.'}
            </p>
            <button
              type="button"
              onClick={() => navigate({ route: 'landing' })}
              className="mt-6 rounded-lg px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--selected-blue)' }}
            >
              ← Back to Landing Page
            </button>
          </section>
        )}
      </main>

      {/* the tracker fills the screen under the top bar, so the footer shows on the other pages only */}
      {!inTracker && <Footer onNavigate={navigateRoute} />}
    </div>
  );
}
