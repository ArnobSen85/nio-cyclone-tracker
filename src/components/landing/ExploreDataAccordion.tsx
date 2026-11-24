import React, { useState } from 'react';
import { ACCORDION_TOPICS } from '../../data/cycloneData';
import { RouteId } from '../../types/cyclone';

interface ExploreDataAccordionProps {
  onOpenArchive: () => void;
  onNavigate: (route: RouteId) => void;
}

type WorkbenchTab = 'chart' | 'map' | 'table' | 'code';

const MONTHLY_COUNTS = [
  { month: 'Jan', count: 4 },
  { month: 'Feb', count: 1 },
  { month: 'Mar', count: 2 },
  { month: 'Apr', count: 14 },
  { month: 'May', count: 46 },
  { month: 'Jun', count: 24 },
  { month: 'Jul', count: 16 },
  { month: 'Aug', count: 15 },
  { month: 'Sep', count: 21 },
  { month: 'Oct', count: 42 },
  { month: 'Nov', count: 54 },
  { month: 'Dec', count: 19 },
];

const IMD_CLASSES = [
  { label: 'Low', colorVar: 'var(--imd-low)' },
  { label: 'D', colorVar: 'var(--imd-d)' },
  { label: 'DD', colorVar: 'var(--imd-dd)' },
  { label: 'CS', colorVar: 'var(--imd-cs)' },
  { label: 'SCS', colorVar: 'var(--imd-scs)' },
  { label: 'VSCS', colorVar: 'var(--imd-vscs)' },
  { label: 'ESCS', colorVar: 'var(--imd-escs)' },
  { label: 'SuCS', colorVar: 'var(--imd-sucs)' },
];

export const ExploreDataAccordion: React.FC<ExploreDataAccordionProps> = ({ onOpenArchive }) => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('chart');
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(ACCORDION_TOPICS[0].id);

  const downloadCsv = () => {
    const csv = ['Month,NIO_Cyclone_Count', ...MONTHLY_COUNTS.map((r) => `${r.month},${r.count}`)].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nio_monthly_cyclone_preview.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  /* Journal-style figure export: always white background with black text in both Light & Dark modes */
  const downloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px Inter, Arial, sans-serif';
    ctx.fillText('North Indian Ocean Monthly Cyclone Frequency (NOAA IBTrACS v04r01)', 48, 34);

    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = 70 + i * 52;
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(720, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(48, 278);
    ctx.lineTo(720, 278);
    ctx.stroke();

    MONTHLY_COUNTS.forEach((item, idx) => {
      const barH = Math.round((item.count / 58) * 195);
      const x = 62 + idx * 54;
      const y = 278 - barH;
      ctx.fillStyle = item.count >= 40 ? '#EB6834' : '#2A78D6';
      ctx.fillRect(x, y, 32, barH);

      ctx.fillStyle = '#000000';
      ctx.font = '11px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(item.count), x + 16, y - 6);
      ctx.fillText(item.month, x + 16, 298);
    });

    ctx.textAlign = 'left';
    ctx.font = '11px Inter, Arial, sans-serif';
    ctx.fillText('Source: NOAA IBTrACS v04r01 (NI Basin) • NIO Cyclone Tracker', 48, 336);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'nio_seasonal_bimodality_journal.png';
    a.click();
  };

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
            Interactive Workbench Preview
          </p>
          <h2
            className="font-serif-display mt-1 text-2xl font-bold sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Explore Our Data
          </h2>
        </div>

        <div
          className="grid grid-cols-1 gap-6 rounded-xl border p-6 shadow-sm lg:grid-cols-12"
          style={{
            backgroundColor: 'var(--card-bg)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <span
                className="inline-block rounded border px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--control-bg)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--link-blue)',
                }}
              >
                Seasonal Bimodality
              </span>
              <h3
                className="font-serif-display mt-3 text-xl font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                Pre-Monsoon (April–May) & Post-Monsoon (October–December) Peaks
              </h3>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Unlike single-peak ocean basins, the North Indian Ocean exhibits two distinct cyclone
                seasons separated by the southwest monsoon trough. Warm sea-surface temperatures,
                low vertical wind shear, and intraseasonal oscillations drive sharp intensity
                surges in May and October–November.
              </p>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={onOpenArchive}
                className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
                style={{ backgroundColor: 'var(--selected-blue)' }}
              >
                Open Full Archive Explorer →
              </button>
            </div>
          </div>

          <div
            className="flex flex-col justify-between rounded-xl border p-4 lg:col-span-7"
            style={{
              backgroundColor: 'var(--chart-bg)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex gap-1.5">
                {(['chart', 'map', 'table', 'code'] as WorkbenchTab[]).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className="rounded-md border px-3 py-1.5 text-xs font-semibold capitalize transition"
                      style={{
                        backgroundColor: isActive ? 'var(--selected-blue)' : 'var(--control-bg)',
                        borderColor: isActive ? 'var(--selected-blue)' : 'var(--border-color)',
                        color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      {tab === 'code' ? 'Source & Code' : tab}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono-data text-[11px]" style={{ color: 'var(--text-muted)' }}>
                NOAA IBTrACS v04r01 (NI)
              </span>
            </div>

            <div className="my-4 min-h-[220px]">
              {activeTab === 'chart' && (
                <svg
                  id="nio-preview-chart-svg"
                  viewBox="0 0 600 220"
                  className="h-56 w-full"
                  role="img"
                  aria-label="Monthly North Indian Ocean cyclone frequency chart"
                >
                  {/* Grid lines */}
                  {[40, 88, 136, 185].map((yPos) => (
                    <line
                      key={yPos}
                      x1="20"
                      y1={yPos}
                      x2="580"
                      y2={yPos}
                      stroke="var(--chart-grid)"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Peak season highlight bands */}
                  <rect
                    x="156"
                    y="26"
                    width="88"
                    height="159"
                    fill="var(--chart-ri-band)"
                    rx="4"
                  />
                  <rect
                    x="432"
                    y="26"
                    width="134"
                    height="159"
                    fill="var(--chart-ri-band)"
                    rx="4"
                  />

                  {MONTHLY_COUNTS.map((item, idx) => {
                    const barHeight = Math.round((item.count / 58) * 155);
                    const x = 24 + idx * 46;
                    const y = 185 - barHeight;
                    const isPeak = item.count >= 40;
                    return (
                      <g key={item.month}>
                        <rect
                          x={x}
                          y={y}
                          width="28"
                          height={barHeight}
                          rx="4"
                          fill={isPeak ? 'var(--chart-line-b)' : 'var(--chart-line-a)'}
                        />
                        <text
                          x={x + 14}
                          y={y - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--text-primary)"
                        >
                          {item.count}
                        </text>
                        <text
                          x={x + 14}
                          y="204"
                          textAnchor="middle"
                          fontSize="11"
                          fill="var(--text-muted)"
                        >
                          {item.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}

              {activeTab === 'map' && (
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      North Indian Ocean Track Density Preview (40°E–106°E, 0°N–32°N)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {IMD_CLASSES.map((cls) => (
                        <span
                          key={cls.label}
                          className="inline-flex items-center gap-1 font-mono-data text-[10px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cls.colorVar }}
                          />
                          {cls.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <svg viewBox="0 0 560 175" className="mt-2 h-40 w-full rounded">
                    <rect width="560" height="175" rx="6" fill="var(--map-sea)" />
                    <path
                      d="M 180,25 L 235,45 L 295,40 L 350,75 L 405,65 L 455,105 L 430,150 L 340,155 L 245,125 L 180,85 Z"
                      fill="var(--map-land)"
                      stroke="var(--map-coast)"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M 295,40 L 340,155"
                      stroke="var(--map-border)"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    <path
                      d="M 270,155 C 325,115 375,75 425,42"
                      fill="none"
                      stroke="var(--imd-escs)"
                      strokeWidth="3"
                    />
                    <path
                      d="M 210,150 C 245,105 280,68 318,38"
                      fill="none"
                      stroke="var(--imd-scs)"
                      strokeWidth="2.4"
                    />
                    <path
                      d="M 140,140 C 175,115 215,95 255,80"
                      fill="none"
                      stroke="var(--map-track)"
                      strokeWidth="1.8"
                    />
                  </svg>
                </div>
              )}

              {activeTab === 'table' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <th className="py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                          Season Window
                        </th>
                        <th className="py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                          Indexed Systems
                        </th>
                        <th className="py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                          Primary Landfall Zone
                        </th>
                      </tr>
                    </thead>
                    <tbody style={{ color: 'var(--text-muted)' }}>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <td className="py-2">Pre-Monsoon (Apr–May)</td>
                        <td className="py-2 font-mono-data">62</td>
                        <td className="py-2">Odisha, West Bengal, Bangladesh, Myanmar</td>
                      </tr>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <td className="py-2">Monsoon (Jun–Sep)</td>
                        <td className="py-2 font-mono-data">76</td>
                        <td className="py-2">East & Central India, Bangladesh Delta</td>
                      </tr>
                      <tr>
                        <td className="py-2">Post-Monsoon (Oct–Dec)</td>
                        <td className="py-2 font-mono-data">115</td>
                        <td className="py-2">Tamil Nadu, Andhra Pradesh, Bangladesh, Sri Lanka</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'code' && (
                <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3.5 font-mono-data text-xs text-slate-100">
{`import pandas as pd

url = "https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-ibtracs/v04r01/access/csv/ibtracs.NI.list.v04r01.csv"
df = pd.read_csv(url, skiprows=[1], low_memory=False)
print(df[["SID", "NAME", "SEASON", "NEWDELHI_WIND", "USA_WIND"]].head())`}
                </pre>
              )}
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
            >
              <span>Source: NOAA IBTrACS v04r01 (North Indian Ocean Basin)</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="rounded border px-2.5 py-1 font-medium transition hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--control-bg)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={downloadPng}
                  className="rounded border px-2.5 py-1 font-medium transition hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--control-bg)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Download PNG
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {ACCORDION_TOPICS.map((topic) => {
            const isOpen = openAccordionId === topic.id;
            return (
              <div
                key={topic.id}
                className="overflow-hidden rounded-xl border shadow-sm"
                style={{
                  backgroundColor: 'var(--card-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenAccordionId(isOpen ? null : topic.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span
                    className="text-sm font-bold sm:text-base"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {topic.title}
                  </span>
                  <span
                    className="font-mono-data shrink-0 text-xs font-semibold"
                    style={{ color: 'var(--link-blue)' }}
                  >
                    {isOpen ? '− Collapse' : '+ Expand'}
                  </span>
                </button>

                {isOpen && (
                  <div
                    className="border-t px-5 py-4"
                    style={{
                      borderColor: 'var(--border-color)',
                      backgroundColor: 'var(--card-bg)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className="text-xs leading-relaxed sm:text-sm"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {topic.summary}
                      </p>
                      <span
                        className="rounded border px-2.5 py-1 font-mono-data text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--control-bg)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--link-blue)',
                        }}
                      >
                        {topic.metricHighlight}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {topic.rows.map((r) => (
                        <div
                          key={r.label}
                          className="rounded-lg border p-3"
                          style={{
                            backgroundColor: 'var(--control-bg)',
                            borderColor: 'var(--border-color)',
                          }}
                        >
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {r.label}
                          </div>
                          <div
                            className="font-mono-data mt-1 text-sm font-bold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {r.value}
                          </div>
                          <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {r.note}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};