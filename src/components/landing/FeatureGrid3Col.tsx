import React from 'react';
import { FEATURE_CAPABILITIES, PLATFORM_UPDATES } from '../../data/cycloneData';

export const FeatureGrid3Col: React.FC = () => {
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
            Platform Architecture & Governance
          </p>
          <h2
            className="font-serif-display mt-1 text-2xl font-bold sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Why NIO Cyclone Tracker Matters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2">
            {FEATURE_CAPABILITIES.map((cap) => (
              <div
                key={cap.title}
                className="rounded-xl border p-5 shadow-sm"
                style={{
                  backgroundColor: 'var(--card-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <span
                  className="inline-block rounded border px-2 py-0.5 font-mono-data text-[11px] font-semibold"
                  style={{
                    backgroundColor: 'var(--control-bg)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--link-blue)',
                  }}
                >
                  {cap.badge}
                </span>
                <h3
                  className="mt-2.5 text-base font-bold leading-snug"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {cap.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {cap.description}
                </p>
              </div>
            ))}
          </div>

          <div
            className="rounded-xl border p-5 shadow-sm lg:col-span-1"
            style={{
              backgroundColor: 'var(--card-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Automated Updates
              </h3>
              <span
                className="font-mono-data text-[11px]"
                style={{ color: 'var(--chart-line-a)' }}
              >
                updates.json
              </span>
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              GitHub Actions sync & QC log
            </p>
            <ul className="mt-4 space-y-3.5">
              {PLATFORM_UPDATES.map((item) => (
                <li
                  key={item.id}
                  className="pl-3"
                  style={{ borderLeft: '2px solid var(--accent-gold)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {item.title}
                    </span>
                    <span
                      className="font-mono-data text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="flex flex-col justify-between rounded-xl border p-5 shadow-sm lg:col-span-1"
            style={{
              backgroundColor: 'var(--card-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Open Science & Official Agencies
              </h3>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Students and researchers across South Asia often lack high-storage servers or clean
                multi-agency datasets. NIO Cyclone Tracker delivers reproducible browser-side tools
                with zero server overhead.
              </p>

              <div
                className="mt-4 rounded-lg border p-3.5"
                style={{
                  backgroundColor: 'var(--control-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <p
                  className="text-xs font-bold uppercase tracking-wide"
                  style={{ color: 'var(--alert-red)' }}
                >
                  Official Warning Agencies
                </p>
                <ul className="mt-2 space-y-2 text-xs">
                  <li>
                    <a
                      href="https://rsmcnewdelhi.imd.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline"
                      style={{ color: 'var(--link-blue)' }}
                    >
                      RSMC New Delhi (IMD) →
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://live6.bmd.gov.bd/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline"
                      style={{ color: 'var(--link-blue)' }}
                    >
                      Bangladesh Meteorological Dept (BMD) →
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <p
              className="mt-4 rounded border p-2.5 text-[11px] leading-normal"
              style={{
                backgroundColor: 'var(--control-bg)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-muted)',
              }}
            >
              For academic research and education only—not operational public cyclone warnings.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};