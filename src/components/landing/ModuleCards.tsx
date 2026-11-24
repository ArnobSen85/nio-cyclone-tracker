import React from 'react';
import { RouteId } from '../../types/cyclone';

interface ModuleCardsProps {
  onNavigate: (route: RouteId) => void;
}

const MODULES: {
  route: Exclude<RouteId, 'landing'>;
  title: string;
  tag: string;
  description: string;
}[] = [
  {
    route: 'archive',
    title: 'Archive',
    tag: '1860–Present',
    description:
      'Explore 1860–Present NIO Tracks, Storm Profiles, IMD vs. JTWC Comparisons, Climatology & Bangladesh District Hazard.',
  },
  {
    route: 'monitor',
    title: 'Monitor',
    tag: 'Near-Real-Time',
    description:
      'Near-Real-Time Satellite Imagery (NASA GIBS), SST Anomalies (NOAA ERDDAP), and Active Basin Tracking.',
  },
  {
    route: 'prediction',
    title: 'Prediction',
    tag: 'Multi-Model',
    description:
      'ECMWF IFS/AIFS & GFS Forecast Tracks, Multi-Model Verification Centre, and Experimental AI/WRF Case Studies.',
  },
];

export const ModuleCards: React.FC<ModuleCardsProps> = ({ onNavigate }) => {
  return (
    <section
      className="py-14"
      style={{
        backgroundColor: 'var(--page-bg)',
        borderBottom: '1px solid var(--border-color)',
      }}
    >
      <div className="container-nio">
        <div className="mb-8">
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--link-blue)' }}
          >
            Platform Modules
          </p>
          <h2
            className="font-serif-display mt-1 text-2xl font-bold sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Core Research Workspaces
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {MODULES.map((mod) => (
            <div
              key={mod.route}
              className="flex flex-col justify-between rounded-xl border p-6 shadow-sm"
              style={{
                backgroundColor: 'var(--card-bg)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3
                    className="font-serif-display text-2xl font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {mod.title}
                  </h3>
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-mono-data text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--control-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--link-blue)',
                    }}
                  >
                    {mod.tag}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {mod.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(mod.route)}
                className="mt-6 inline-flex w-fit items-center rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
                style={{ backgroundColor: 'var(--selected-blue)' }}
              >
                Enter {mod.title} →
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};