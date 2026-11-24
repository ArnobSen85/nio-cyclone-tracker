export type RouteId = 'landing' | 'archive' | 'analysis' | 'monitor' | 'prediction' | 'about';

/** Views of the embedded tracker (public/tracker). */
export type TrackerView = 'explorer' | 'compare' | 'enso' | 'climatology' | 'about';

/** Where the app is: a landing-page route, plus the tracker view and an optional cyclone (address or IBTrACS ID). */
export interface AppLocation {
  route: RouteId;
  view?: TrackerView;
  storm?: string;
}

export interface CatalogueStorm {
  sid: string;
  name: string;
  year: number;
  subBasin: 'Bay of Bengal' | 'Arabian Sea' | 'North Indian Ocean';
  peakGrade: string;
  peakWindKt: number;
  minPressureHpa: number;
  landfallRegion: string;
}

export interface DecadeStormCard {
  id: string;
  sid: string;
  name: string;
  year: number;
  subBasin: 'Bay of Bengal' | 'Arabian Sea' | 'North Indian Ocean';
  peakGrade: string;
  peakIntensityLabel: string;
  livesLost: string;
  economicLoss: string;
  infrastructureToll: string;
  trackPath: string;
  genesisPoint: [number, number];
  landfallPoint: [number, number];
}

export interface UpdateEntry {
  id: string;
  category: 'Dataset Sync' | 'Quality Control' | 'Roadmap Status';
  title: string;
  detail: string;
  timestamp: string;
}

export interface AccordionTopic {
  id: string;
  title: string;
  summary: string;
  metricHighlight: string;
  rows: { label: string; value: string; note: string }[];
}