import React from 'react';
import { TOPIC_DIRECTORY } from '../../data/cycloneData';
import { RouteId } from '../../types/cyclone';

interface FooterProps {
  onNavigate: (route: RouteId) => void;
}

const TEAM_MEMBERS = [
  {
    name: 'Arnob Kumar Sen',
    github: 'https://github.com/',
    linkedin: 'https://linkedin.com/',
    facebook: 'https://facebook.com/',
  },
  {
    name: 'Mazadul Amin Shafi',
    github: 'https://github.com/',
    linkedin: 'https://linkedin.com/',
    facebook: 'https://facebook.com/',
  },
  {
    name: 'MD. Abu Basir Mojumder',
    github: 'https://github.com/',
    linkedin: 'https://linkedin.com/',
    facebook: 'https://facebook.com/',
  },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer
      className="flex flex-col justify-between lg:min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--page-bg)' }}
    >
      {/* 1. Research Topic Directory */}
      <div className="py-6" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div className="container-nio">
          <h2
            className="font-serif-display text-lg font-bold sm:text-xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Research Topic Directory
          </h2>
          <div className="mt-3.5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TOPIC_DIRECTORY.map((group) => (
              <div key={group.heading}>
                <h3
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {group.heading}
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {group.items.map((item) => (
                    <li key={item}>
                      <button
                        type="button"
                        onClick={() => onNavigate('archive')}
                        className="text-left text-xs leading-snug transition hover:underline"
                        style={{ color: 'var(--link-blue)' }}
                      >
                        {item}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Contributors */}
      <div
        className="py-5"
        style={{
          backgroundColor: 'var(--page-bg)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div className="container-nio">
          <h2
            className="font-serif-display text-lg font-bold sm:text-xl"
            style={{ color: 'var(--text-primary)' }}
          >
            All Contributors
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="flex flex-col justify-between rounded-xl border px-4 py-3 shadow-sm"
                style={{
                  backgroundColor: 'var(--card-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {member.name}
                </span>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium">
                  <a
                    href={member.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--link-blue)' }}
                  >
                    GitHub
                  </a>
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--link-blue)' }}
                  >
                    LinkedIn
                  </a>
                  <a
                    href={member.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--link-blue)' }}
                  >
                    Facebook
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Open-Source Strip + 4. Dark Footer */}
      <div>
        <div className="py-3.5" style={{ backgroundColor: '#F2A900', color: '#002147' }}>
          <div className="container-nio flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <p className="text-sm font-bold">
              NIO Cyclone Tracker is free, open-source, and built for students and researchers.
            </p>
            <a
              href="https://github.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#002147] px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              Explore on GitHub →
            </a>
          </div>
        </div>

        <div style={{ backgroundColor: '#0B0D11', color: '#E9ECEF' }} className="py-6">
          <div className="container-nio grid grid-cols-1 gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Mission & Mandatory Disclaimer
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                All analyses, AI outputs, and WRF simulations on NIO Cyclone Tracker are
                experimental research and educational products. They do not replace official cyclone
                warnings issued by RSMC New Delhi (IMD) or the Bangladesh Meteorological Department
                (BMD).
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Platform Navigation
              </h3>
              <ul className="mt-2 space-y-1 text-xs">
                {(['archive', 'analysis', 'monitor', 'prediction', 'about'] as const).map((r) => (
                  <li key={r}>
                    <button
                      type="button"
                      onClick={() => onNavigate(r)}
                      className="capitalize text-slate-300 hover:text-amber-300"
                    >
                      {r}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Primary Data Attributions & License
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                NOAA IBTrACS v04r01 • Google ARCO-ERA5 • NOAA OISST v2.1 • ECMWF Open Data • NASA
                GIBS • Open-Meteo
              </p>
              <p className="mt-2 font-mono-data text-xs text-amber-300">
                Licensed under CC-BY-4.0 / MIT
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};