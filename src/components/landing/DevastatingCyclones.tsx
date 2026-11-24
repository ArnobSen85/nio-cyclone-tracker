import React from 'react';
import { DECADE_IMPACT_STORMS } from '../../data/cycloneData';
import { DecadeStormCard } from '../../types/cyclone';

interface DevastatingCyclonesProps {
  onInspectStorm: (storm: DecadeStormCard) => void;
}

const getImdClassVar = (grade: string): string => {
  if (grade.includes('Super Cyclonic')) return 'var(--imd-sucs)';
  if (grade.includes('Extremely Severe')) return 'var(--imd-escs)';
  if (grade.includes('Very Severe')) return 'var(--imd-vscs)';
  if (grade.includes('Severe Cyclonic')) return 'var(--imd-scs)';
  return 'var(--imd-cs)';
};

export const DevastatingCyclones: React.FC<DevastatingCyclonesProps> = ({ onInspectStorm }) => {
  return (
    <section
      className="py-14"
      style={{
        backgroundColor: 'var(--page-bg)',
        borderBottom: '1px solid var(--border-color)',
      }}
    >
      <div className="container-nio">
        <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--link-blue)' }}
            >
              2016–2026 Benchmark Catalogue
            </p>
            <h2
              className="font-serif-display mt-1 text-2xl font-bold sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Devastating Cyclones of the Past Decade
            </h2>
          </div>
          <p className="max-w-xl text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Meteorological intensities sourced from NOAA IBTrACS v04r01 (NEWDELHI_* and USA_*);
            casualties and economic/infrastructure losses cited from EM-DAT, World Bank, ReliefWeb,
            and BMD post-disaster reports.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {DECADE_IMPACT_STORMS.map((storm) => {
            const imdColor = getImdClassVar(storm.peakGrade);
            return (
              <article
                key={storm.id}
                className="flex flex-col justify-between rounded-xl border p-5 shadow-sm transition"
                style={{
                  backgroundColor: 'var(--card-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                        {storm.name} ({storm.year})
                      </h3>
                      <p className="font-mono-data text-xs" style={{ color: 'var(--text-muted)' }}>
                        SID: {storm.sid}
                      </p>
                    </div>
                    <span
                      className="rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--control-bg)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {storm.subBasin}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--control-bg)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: imdColor }}
                      />
                      {storm.peakGrade}
                    </span>
                  </div>
                  <p
                    className="font-mono-data mt-1 text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {storm.peakIntensityLabel}
                  </p>

                  {/* Mini Track Preview using Map Sea/Land/Coast/Track & IMD Class tokens */}
                  <div
                    className="mt-4 overflow-hidden rounded-lg border"
                    style={{
                      backgroundColor: 'var(--map-sea)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <svg viewBox="0 0 210 135" className="h-24 w-full" aria-hidden="true">
                      <path
                        d="M 110,10 L 145,25 L 175,55 L 185,95 L 150,120 L 110,115 L 85,80 L 95,40 Z"
                        fill="var(--map-land)"
                        stroke="var(--map-coast)"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M 110,10 L 150,120"
                        stroke="var(--map-border)"
                        strokeWidth="0.9"
                        strokeDasharray="3 3"
                      />
                      <path
                        d={storm.trackPath}
                        fill="none"
                        stroke="var(--map-track)"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                      <path
                        d={storm.trackPath}
                        fill="none"
                        stroke={imdColor}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle
                        cx={storm.genesisPoint[0]}
                        cy={storm.genesisPoint[1]}
                        r="3.5"
                        fill="var(--chart-line-a)"
                      />
                      <circle
                        cx={storm.landfallPoint[0]}
                        cy={storm.landfallPoint[1]}
                        r="4"
                        fill="var(--chart-line-b)"
                      />
                    </svg>
                  </div>

                  <dl
                    className="mt-4 grid grid-cols-2 gap-3 rounded-lg border p-3"
                    style={{
                      backgroundColor: 'var(--control-bg)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <div>
                      <dt
                        className="text-[11px] uppercase tracking-wide"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Lives Lost
                      </dt>
                      <dd
                        className="mt-0.5 text-sm font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {storm.livesLost}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className="text-[11px] uppercase tracking-wide"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Economic Damage
                      </dt>
                      <dd
                        className="mt-0.5 text-sm font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {storm.economicLoss}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {storm.infrastructureToll}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectStorm(storm)}
                  className="mt-5 inline-flex items-center text-sm font-semibold transition hover:underline"
                  style={{ color: 'var(--link-blue)' }}
                >
                  Inspect Track & Data →
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};