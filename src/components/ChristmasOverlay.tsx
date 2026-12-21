import React, { useMemo } from 'react';

interface SnowflakeConfig {
  id: number;
  x: string;
  size: string;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  isCrystal: boolean;
}

const SNOWFLAKE_COUNT = 34;

// Deterministic pseudo-random helper so flake positions remain stable across renders
function seededValue(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Lightweight, GPU-composited snowfall overlay rendered on top of the existing canvas.
 * Uses icy slate-blue tint in light mode and luminous frost white in dark mode.
 */
export const ChristmasSnowfall: React.FC = () => {
  const flakes = useMemo<SnowflakeConfig[]>(() => {
    return Array.from({ length: SNOWFLAKE_COUNT }, (_, idx) => {
      const r1 = seededValue(idx + 1);
      const r2 = seededValue(idx + 101);
      const r3 = seededValue(idx + 201);
      const r4 = seededValue(idx + 301);
      const isCrystal = idx % 3 === 0;
      const sizePx = isCrystal ? Math.round(9 + r2 * 8) : Math.round(3 + r2 * 5);

      return {
        id: idx,
        x: `${(r1 * 98 + 1).toFixed(2)}%`,
        size: `${sizePx}px`,
        duration: `${(10 + r3 * 12).toFixed(2)}s`,
        delay: `-${(r4 * 18).toFixed(2)}s`,
        drift: `${Math.round((r1 - 0.5) * 76)}px`,
        opacity: Number((isCrystal ? 0.58 + r2 * 0.28 : 0.48 + r2 * 0.36).toFixed(2)),
        isCrystal,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="christmas-snowfall"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="zs-snowflake text-sky-400/75 dark:text-white/90 drop-shadow-[0_0_4px_rgba(125,211,252,0.55)] dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.65)]"
          style={
            {
              '--flake-x': flake.x,
              '--flake-size': flake.size,
              '--flake-duration': flake.duration,
              '--flake-delay': flake.delay,
              '--flake-drift': flake.drift,
              '--flake-opacity': flake.opacity,
            } as React.CSSProperties
          }
        >
          {flake.isCrystal ? (
            <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07" />
              <path d="M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5 12l-2-2M5 12l-2 2M19 12l2-2M19 12l2 2" />
            </svg>
          ) : (
            <span className="block h-full w-full rounded-full bg-current" />
          )}
        </span>
      ))}
    </div>
  );
};

interface BulbSpec {
  cx: number;
  cy: number;
  color: string;
  glow: string;
  group: 'a' | 'b';
  delay: string;
}

const GARLAND_SEGMENT_BULBS: BulbSpec[] = [
  { cx: 28, cy: 9, color: '#ef4444', glow: 'rgba(239,68,68,0.72)', group: 'a', delay: '0s' },
  { cx: 74, cy: 12.5, color: '#facc15', glow: 'rgba(250,204,21,0.78)', group: 'b', delay: '0.45s' },
  { cx: 122, cy: 8, color: '#22c55e', glow: 'rgba(34,197,94,0.68)', group: 'a', delay: '0.9s' },
  { cx: 170, cy: 8.6, color: '#38bdf8', glow: 'rgba(56,189,248,0.72)', group: 'b', delay: '1.25s' },
  { cx: 218, cy: 12.5, color: '#f59e0b', glow: 'rgba(245,158,11,0.75)', group: 'a', delay: '0.3s' },
  { cx: 264, cy: 8.3, color: '#ef4444', glow: 'rgba(239,68,68,0.72)', group: 'b', delay: '0.75s' },
];

const GARLAND_REPEAT_COUNT = 10;

/**
 * Draped string of glowing Christmas fairy lights hugging directly beneath the sticky header.
 * Repeats fixed-aspect SVG segments so bulbs stay crisp and round on every viewport width.
 */
export const ChristmasFairyLights: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      data-testid="christmas-lights"
      className="pointer-events-none fixed top-14 left-0 right-0 z-20 overflow-hidden select-none"
    >
      {/* Thin glowing festive gradient ribbon along header underside */}
      <div className="h-[2px] w-full zs-festive-hairline" />

      <div className="flex flex-nowrap -mt-px">
        {Array.from({ length: GARLAND_REPEAT_COUNT }, (_, segIdx) => (
          <svg
            key={segIdx}
            viewBox="0 0 288 32"
            className="block h-8 w-[288px] shrink-0 overflow-visible"
            fill="none"
          >
            {/* Scalloped pine cord connecting seamlessly across tiles */}
            <path
              d="M0 3 Q72 22 144 3 Q216 22 288 3"
              stroke="currentColor"
              strokeWidth="1.6"
              className="text-emerald-900/75 dark:text-emerald-400/35"
            />

            {GARLAND_SEGMENT_BULBS.map((bulb, i) => (
              <g key={i}>
                <line
                  x1={bulb.cx}
                  y1={bulb.cy - 0.4}
                  x2={bulb.cx}
                  y2={bulb.cy + 2.4}
                  stroke="currentColor"
                  strokeWidth="1.2"
                  className="text-emerald-900/80 dark:text-zinc-500"
                />
                <rect
                  x={bulb.cx - 2.2}
                  y={bulb.cy + 1.8}
                  width="4.4"
                  height="3.2"
                  rx="0.8"
                  fill="#334155"
                />

                <g
                  className={bulb.group === 'a' ? 'zs-bulb-a' : 'zs-bulb-b'}
                  style={{ animationDelay: bulb.delay }}
                >
                  <circle
                    cx={bulb.cx}
                    cy={bulb.cy + 8.8}
                    r="8"
                    fill={bulb.glow}
                    opacity="0.34"
                  />
                  <ellipse
                    cx={bulb.cx}
                    cy={bulb.cy + 8.8}
                    rx="3.6"
                    ry="4.8"
                    fill={bulb.color}
                  />
                  <ellipse
                    cx={bulb.cx - 1.1}
                    cy={bulb.cy + 7.2}
                    rx="1.0"
                    ry="1.7"
                    fill="rgba(255,255,255,0.75)"
                  />
                </g>
              </g>
            ))}
          </svg>
        ))}
      </div>
    </div>
  );
};

/**
 * Festive evergreen pine sprig with holly berries & swaying gold/ruby ornaments
 * positioned cleanly in the top-right corner below the header lights.
 */
export const ChristmasCornerGarland: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden md:block fixed top-14 right-0 z-20 w-44 h-44 overflow-hidden select-none"
    >
      <svg viewBox="0 0 180 180" className="h-full w-full" fill="none">
        {/* Pine branch needles */}
        <path
          d="M182 4 C150 18, 118 28, 86 24"
          stroke="#14532d"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M178 14 C158 40, 144 68, 146 98"
          stroke="#14532d"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Stylized evergreen fronds */}
        <path
          d="M176 8 L152 24 L158 4 Z"
          fill="#15803d"
          opacity="0.92"
        />
        <path
          d="M164 14 L132 30 L146 6 Z"
          fill="#166534"
          opacity="0.95"
        />
        <path
          d="M142 18 L112 36 L124 10 Z"
          fill="#16a34a"
          opacity="0.9"
        />
        <path
          d="M122 22 L92 34 L104 12 Z"
          fill="#15803d"
          opacity="0.88"
        />
        <path
          d="M172 22 L148 50 L176 42 Z"
          fill="#166534"
          opacity="0.92"
        />
        <path
          d="M164 46 L142 74 L172 68 Z"
          fill="#16a34a"
          opacity="0.86"
        />

        {/* Dangling Ruby Ornament */}
        <g className="zs-ornament-sway" style={{ animationDelay: '0.2s' }}>
          <line x1="128" y1="24" x2="128" y2="56" stroke="#facc15" strokeWidth="1.2" />
          <rect x="124" y="54" width="8" height="4" rx="1" fill="#eab308" />
          <circle cx="128" cy="69" r="12" fill="#dc2626" />
          <circle cx="128" cy="69" r="12" fill="url(#zsRubyShade)" />
          <ellipse cx="123.5" cy="64" rx="3.2" ry="4.5" fill="rgba(255,255,255,0.45)" transform="rotate(-25 123.5 64)" />
        </g>

        {/* Dangling Gold Bauble */}
        <g className="zs-ornament-sway" style={{ animationDelay: '1.1s' }}>
          <line x1="154" y1="36" x2="154" y2="82" stroke="#facc15" strokeWidth="1.1" />
          <rect x="151" y="80" width="6" height="3.5" rx="1" fill="#fde047" />
          <circle cx="154" cy="92" r="9.5" fill="#eab308" />
          <circle cx="154" cy="92" r="9.5" fill="url(#zsGoldShade)" />
          <ellipse cx="150.5" cy="88" rx="2.4" ry="3.4" fill="rgba(255,255,255,0.55)" transform="rotate(-25 150.5 88)" />
        </g>

        {/* Classic Red Holly Berries Cluster */}
        <circle cx="156" cy="20" r="4.2" fill="#dc2626" />
        <circle cx="163" cy="24" r="3.8" fill="#ef4444" />
        <circle cx="157" cy="27" r="3.6" fill="#b91c1c" />
        <circle cx="155" cy="18.8" r="1" fill="rgba(255,255,255,0.65)" />
        <circle cx="162" cy="22.8" r="0.9" fill="rgba(255,255,255,0.65)" />

        <defs>
          <radialGradient id="zsRubyShade" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fca5a5" stopOpacity="0.4" />
            <stop offset="70%" stopColor="#dc2626" stopOpacity="0" />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0.5" />
          </radialGradient>
          <radialGradient id="zsGoldShade" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#eab308" stopOpacity="0" />
            <stop offset="100%" stopColor="#713f12" stopOpacity="0.48" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
};

/**
 * Playful crisp Santa Hat perched over the top-left corner of the ZS monogram logo.
 */
export const SantaHatAccent: React.FC = () => (
  <svg
    viewBox="0 0 36 28"
    aria-hidden="true"
    className="pointer-events-none absolute -top-2.5 -left-2 h-5 w-6 -rotate-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
  >
    {/* Red felt cone */}
    <path
      d="M5 21 C8 9, 17 3, 29 5 C24 8, 22 14, 24 21 Z"
      fill="#dc2626"
    />
    {/* Shading fold */}
    <path
      d="M12 19 C15 11, 20 7, 29 5 C23 8, 22 13, 23 19 Z"
      fill="#b91c1c"
      opacity="0.55"
    />
    {/* White fluffy trim */}
    <rect x="3" y="18.5" width="22.5" height="6" rx="3" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.6" />
    {/* Fluffy pom-pom */}
    <circle cx="30" cy="6.5" r="3.8" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.6" />
  </svg>
);

/**
 * Soft scalloped snow drift edge resting subtly across the top of featured cards.
 */
export const FestiveSnowEdge: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 -top-[2px] h-3 overflow-hidden rounded-t-xl select-none"
  >
    <svg
      viewBox="0 0 600 16"
      preserveAspectRatio="none"
      className="block h-full w-full text-sky-100/90 dark:text-white/25"
    >
      <path
        d="M0 0 H600 V4 C565 11, 520 2, 475 7 C430 13, 385 3, 340 6 C295 10, 250 1, 200 8 C155 13, 110 2, 65 7 C35 10, 15 5, 0 4 Z"
        fill="currentColor"
      />
    </svg>
  </div>
);

/**
 * Delicate holly leaves & red berries accent for corners of featured cards & widgets.
 */
export const FestiveHollyBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 44 26"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    {/* Left holly leaf */}
    <path
      d="M21 15 C14 10, 6 12, 2 18 C7 19, 12 22, 16 24 C18 20, 20 18, 21 15 Z"
      fill="#15803d"
    />
    {/* Right holly leaf */}
    <path
      d="M23 15 C30 10, 38 12, 42 18 C37 19, 32 22, 28 24 C26 20, 24 18, 23 15 Z"
      fill="#16a34a"
    />
    {/* Leaf midribs */}
    <path d="M20 16 L8 18" stroke="#bbf7d0" strokeWidth="0.7" opacity="0.65" />
    <path d="M24 16 L36 18" stroke="#bbf7d0" strokeWidth="0.7" opacity="0.65" />
    {/* Berries */}
    <circle cx="22" cy="11" r="3.4" fill="#dc2626" />
    <circle cx="18.6" cy="14.5" r="3.1" fill="#ef4444" />
    <circle cx="25.4" cy="14.5" r="3.1" fill="#b91c1c" />
    <circle cx="21" cy="9.8" r="0.9" fill="rgba(255,255,255,0.75)" />
    <circle cx="17.8" cy="13.4" r="0.8" fill="rgba(255,255,255,0.75)" />
  </svg>
);

/**
 * Shimmering golden holiday star beside the section title.
 */
export const FestiveTitleStar: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="zs-star-shimmer inline-block h-5 w-5 sm:h-6 sm:w-6 text-amber-500 dark:text-amber-400 shrink-0 align-middle -mt-0.5 drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]"
    fill="currentColor"
  >
    <path d="M12 1.5c.3 4.9 1.6 6.2 6.5 6.5-4.9.3-6.2 1.6-6.5 6.5-.3-4.9-1.6-6.2-6.5-6.5 4.9-.3 6.2-1.6 6.5-6.5Z" />
    <path d="M18.5 13.5c.15 2.45.8 3.1 3.25 3.25-2.45.15-3.1.8-3.25 3.25-.15-2.45-.8-3.1-3.25-3.25 2.45-.15 3.1-.8 3.25-3.25Z" opacity="0.85" />
    <path d="M6.5 15.5c.12 1.95.64 2.47 2.6 2.6-1.96.13-2.48.65-2.6 2.6-.12-1.95-.64-2.47-2.6-2.6 1.96-.13 2.48-.65 2.6-2.6Z" opacity="0.7" />
  </svg>
);
