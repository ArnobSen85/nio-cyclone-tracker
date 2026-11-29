import React, { useEffect, useState } from 'react';

interface HeroSectionProps {
  darkMode: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ darkMode }) => {
  // BASE_URL makes paths work both locally and on GitHub Pages (/nio-cyclone-tracker/)
  const base = import.meta.env.BASE_URL;
  const primarySrc = darkMode
    ? `${base}assets/nio_hero_dark.webp`
    : `${base}assets/nio_hero_light.webp`;
  const fallbackSrc = `${base}assets/nio_hero_light.png`;

  const [imgSrc, setImgSrc] = useState(primarySrc);

  useEffect(() => {
    setImgSrc(primarySrc);
  }, [primarySrc]);

  return (
    <section
      className="relative flex w-full items-center justify-center overflow-hidden transition-colors duration-200"
      style={{
        minHeight: 'calc(100vh - 64px)',
        backgroundColor: 'var(--map-sea)',
        borderBottom: '1px solid var(--border-color)',
      }}
    >
      {/* Full-Viewport Slightly Blurred Cartopy Banner */}
      <img
        src={imgSrc}
        alt="North Indian Ocean historical cyclone tracks map"
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          }
        }}
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover object-center blur-[1px]"
      />

      {/* Centered Editorial Box Matching Navbar Palette */}
      <div className="container-nio relative z-10 flex w-full justify-center px-4 py-12">
        <div
          className="max-w-3xl rounded-2xl px-7 py-6 text-center transition-colors duration-200 sm:px-11 sm:py-8"
          style={{
            background: 'var(--header-bg)',
            border: darkMode ? '4px solid var(--header-border)' : '4px solid #FACC15',
            boxShadow: darkMode
              ? '0 0 0 2px rgba(11, 13, 17, 0.85), 0 20px 50px rgba(0, 0, 0, 0.72)'
              : '0 0 0 2px rgba(255, 255, 255, 0.9), 0 20px 44px rgba(0, 33, 71, 0.34)',
          }}
        >
          <h1 className="font-serif-display text-2xl font-bold leading-snug tracking-tight text-white sm:text-4xl">
            Tracking, Analyzing and Forecasting of North Indian Ocean Cyclones
          </h1>
        </div>
      </div>
    </section>
  );
};