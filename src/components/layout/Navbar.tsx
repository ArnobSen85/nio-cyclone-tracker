import React, { useEffect, useRef, useState } from 'react';
import { AppLocation, RouteId, TrackerView } from '../../types/cyclone';

interface NavbarProps {
  location: AppLocation;
  onNavigate: (loc: AppLocation) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
}

interface MenuItem {
  view: TrackerView;
  label: string;
  hint: string;
}

interface NavGroup {
  id: Exclude<RouteId, 'landing'>;
  label: string;
  /** Items open in the embedded tracker; a group without items is a single link. */
  items?: MenuItem[];
}

const GROUPS: NavGroup[] = [
  {
    id: 'archive',
    label: 'Archive',
    items: [
      { view: 'explorer', label: 'Cyclone explorer', hint: 'Track, wind and pressure of one cyclone' },
      { view: 'compare', label: 'Compare cyclones', hint: 'Two cyclones side by side' },
    ],
  },
  {
    id: 'analysis',
    label: 'Analysis',
    items: [
      { view: 'enso', label: 'ENSO', hint: 'El Niño, La Niña and cyclone formation' },
      { view: 'climatology', label: 'Climatology', hint: 'Month-wise and year-wise statistics' },
    ],
  },
  { id: 'monitor', label: 'Monitor' },
  { id: 'prediction', label: 'Prediction' },
  { id: 'about', label: 'About' },
];

const Logo: React.FC = () => (
  <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
    <circle cx="18" cy="18" r="16" stroke="#F2A900" strokeWidth="1.5" strokeDasharray="4 3" />
    <path d="M18 8c5.5 0 10 4.2 10 9.5 0 3.2-1.8 6-4.5 7.6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18 28c-5.5 0-10-4.2-10-9.5 0-3.2 1.8-6 4.5-7.6" stroke="#F2A900" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="18" cy="18" r="3" fill="#F2A900" />
  </svg>
);

const Chevron: React.FC<{ open: boolean }> = ({ open }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={`ml-1 transition-transform ${open ? 'rotate-180' : ''}`}>
    <path d="M1.5 3.5 5 7l3.5-3.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({ location, onNavigate, darkMode, onToggleTheme }) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const navRef = useRef<HTMLDivElement>(null);

  // close menus on outside click or Escape
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // track page scroll progress
  useEffect(() => {
    const updateScrollProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress);

    return () => {
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, [location.route, location.view]);

  const go = (loc: AppLocation) => {
    setOpenMenu(null);
    setMobileOpen(false);
    onNavigate(loc);
  };

  const themeButton = (
    <button
      type="button"
      onClick={onToggleTheme}
      title={darkMode ? 'Click to go light' : 'Click to go dark'}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      className="rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/15"
    >
      {darkMode ? '☀ Light' : '☾ Dark'}
    </button>
  );

  return (
    <header
      className="sticky top-0 z-50 h-16 w-full transition-colors"
      style={{ background: 'var(--header-bg)' }}
    >
      <div ref={navRef} className="container-nio flex h-full items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => go({ route: 'landing' })}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <Logo />
          <div>
            <span className="block text-base font-bold tracking-tight text-white">NIO Cyclone Tracker</span>
            <p className="hidden text-[11px] text-slate-300 sm:block">North Indian Ocean Cyclone Research Platform</p>
          </div>
        </button>

        {/* ---------- desktop ---------- */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-4 lg:flex">
          <ul className="flex items-center gap-1">
            {GROUPS.map((g) => {
              const isActive = location.route === g.id;
              const open = openMenu === g.id;
              if (!g.items) {
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => go({ route: g.id, view: g.id === 'about' ? 'about' : undefined })}
                      aria-current={isActive ? 'page' : undefined}
                      className="rounded-md px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
                      style={{ backgroundColor: isActive ? 'var(--selected-blue)' : undefined }}
                    >
                      {g.label}
                    </button>
                  </li>
                );
              }
              return (
                <li
                  key={g.id}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(g.id)}
                  onMouseLeave={() => setOpenMenu((m) => (m === g.id ? null : m))}
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={open}
                    onClick={() => setOpenMenu(open ? null : g.id)}
                    className="flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
                    style={{ backgroundColor: isActive ? 'var(--selected-blue)' : undefined }}
                  >
                    {g.label}
                    <Chevron open={open} />
                  </button>
                  {open && (
                    /* pt-2 keeps the hover area continuous between the button and the panel */
                    <div className="absolute left-0 top-full pt-2">
                      <ul
                        role="menu"
                        className="w-72 overflow-hidden rounded-lg border py-1.5 shadow-xl"
                        style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                      >
                        {g.items.map((it) => {
                          const current = isActive && location.view === it.view;
                          return (
                            <li key={it.view} role="none">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => go({ route: g.id, view: it.view })}
                                className="nav-item block w-full border-l-[3px] px-4 py-2.5 text-left"
                                style={{ borderLeftColor: current ? 'var(--selected-blue)' : 'transparent' }}
                              >
                                <span
                                  className="block text-sm font-semibold"
                                  style={{ color: current ? 'var(--link-blue)' : 'var(--text-primary)' }}
                                >
                                  {it.label}
                                </span>
                                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                                  {it.hint}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <span className="h-5 w-px bg-white/15" aria-hidden="true" />
          {themeButton}
        </nav>

        {/* ---------- phone / tablet ---------- */}
        <div className="flex items-center gap-2 lg:hidden">
          {themeButton}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="rounded-md border border-white/20 bg-white/10 p-2 text-white"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              {mobileOpen ? (
                <path d="M4 4l10 10M14 4 4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M2.5 4.5h13M2.5 9h13M2.5 13.5h13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* High-Visibility Scroll Progress Bar */}
      <div
        role="progressbar"
        aria-label="Page scroll progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(scrollProgress)}
        className="pointer-events-none absolute bottom-0 left-0 h-[4px] w-full"
        style={{
          backgroundColor: darkMode ? 'rgba(47, 123, 234, 0.25)' : 'rgba(255, 208, 0, 0.25)',
        }}
      >
        <div
          className="h-full transition-[width] duration-75 ease-out"
          style={{
            width: `${scrollProgress}%`,
            background: darkMode
              ? 'linear-gradient(90deg, #38BDF8 0%, #2F7BEA 100%)'
              : 'linear-gradient(90deg, #FFD000 0%, #FF9900 100%)',
            boxShadow: darkMode
              ? '0 0 10px rgba(56, 189, 248, 0.9)'
              : '0 0 10px rgba(255, 208, 0, 0.95)',
          }}
        />
      </div>

      {mobileOpen && (
        <nav
          aria-label="Primary Navigation"
          className="max-h-[calc(100dvh-66px)] overflow-y-auto border-b shadow-xl lg:hidden"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
        >
          <ul className="container-nio py-2">
            {GROUPS.map((g) => (
              <li key={g.id} className="py-1">
                {g.items ? (
                  <>
                    <div className="px-1 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      {g.label}
                    </div>
                    {g.items.map((it) => {
                      const current = location.route === g.id && location.view === it.view;
                      return (
                        <button
                          key={it.view}
                          type="button"
                          onClick={() => go({ route: g.id, view: it.view })}
                          className="nav-item block w-full rounded-md border-l-[3px] px-3 py-2 text-left"
                          style={{ borderLeftColor: current ? 'var(--selected-blue)' : 'transparent' }}
                        >
                          <span className="block text-sm font-semibold" style={{ color: current ? 'var(--link-blue)' : 'var(--text-primary)' }}>
                            {it.label}
                          </span>
                          <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                            {it.hint}
                          </span>
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => go({ route: g.id, view: g.id === 'about' ? 'about' : undefined })}
                    className="nav-item block w-full rounded-md border-l-[3px] px-3 py-2 text-left text-sm font-semibold"
                    style={{
                      borderLeftColor: location.route === g.id ? 'var(--selected-blue)' : 'transparent',
                      color: location.route === g.id ? 'var(--link-blue)' : 'var(--text-primary)',
                    }}
                  >
                    {g.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
};