import { AppLocation, RouteId, TrackerView } from '../types/cyclone';

/** Top-bar section that each tracker view belongs to. */
export const VIEW_ROUTE: Record<TrackerView, RouteId> = {
  explorer: 'archive',
  compare: 'archive',
  enso: 'analysis',
  climatology: 'analysis',
  about: 'about',
};

/** View opened when a section is chosen without a specific item (footer, module cards). */
export const DEFAULT_VIEW: Partial<Record<RouteId, TrackerView>> = {
  archive: 'explorer',
  analysis: 'enso',
  about: 'about',
};

export const isTrackerRoute = (r: RouteId): boolean => r in DEFAULT_VIEW;

const VIEWS = Object.keys(VIEW_ROUTE) as TrackerView[];
const ROUTES: RouteId[] = ['archive', 'analysis', 'monitor', 'prediction', 'about'];

/**
 * Address format (works on GitHub Pages, no server needed):
 *   #/archive/explorer  #/archive/compare  #/archive/mocha-2023  #/archive/2023129N08091
 *   #/analysis/enso     #/analysis/climatology
 *   #/about             #/monitor          #/prediction          (empty = landing page)
 */
export function parseHash(hash: string): AppLocation {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const route = parts[0] as RouteId;
  if (!ROUTES.includes(route)) return { route: 'landing' };
  if (!isTrackerRoute(route)) return { route };
  const second = parts[1];
  if (second && VIEWS.includes(second as TrackerView) && VIEW_ROUTE[second as TrackerView] === route) {
    return { route, view: second as TrackerView };
  }
  if (route === 'archive' && second) return { route, view: 'explorer', storm: second };
  return { route, view: DEFAULT_VIEW[route] };
}

export function toHash(loc: AppLocation): string {
  if (loc.route === 'landing') return '';
  if (loc.route === 'about') return '#/about';
  if (!isTrackerRoute(loc.route)) return `#/${loc.route}`;
  if (loc.storm) return `#/archive/${encodeURIComponent(loc.storm)}`;
  return `#/${loc.route}/${loc.view ?? DEFAULT_VIEW[loc.route]}`;
}
