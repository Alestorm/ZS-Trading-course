import React, { useMemo } from 'react';

interface ConfettiSpec {
  id: number;
  x: string;
  width: string;
  height: string;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  colorClass: string;
  shape: 'ribbon' | 'spark' | 'dot';
}

const CONFETTI_COUNT = 38;

const CONFETTI_COLORS = [
  'bg-amber-400 dark:bg-amber-300 text-amber-400 dark:text-amber-300',
  'bg-yellow-500 dark:bg-yellow-200 text-yellow-500 dark:text-yellow-200',
  'bg-slate-400 dark:bg-slate-200 text-slate-400 dark:text-slate-200',
  'bg-sky-400 dark:bg-sky-200 text-sky-400 dark:text-sky-200',
  'bg-amber-500 dark:bg-yellow-400 text-amber-500 dark:text-yellow-400',
];

function seededValue(seed: number): number {
  const x = Math.sin(seed * 91.7 + 211.3) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Lightweight, GPU-composited New Year's champagne gold, silver, and icy-blue confetti & sparkles.
 */
export const NewYearConfetti: React.FC = () => {
  const pieces = useMemo<ConfettiSpec[]>(() => {
    return Array.from({ length: CONFETTI_COUNT }, (_, idx) => {
      const r1 = seededValue(idx + 7);
      const r2 = seededValue(idx + 73);
      const r3 = seededValue(idx + 149);
      const r4 = seededValue(idx + 233);
      const shape: ConfettiSpec['shape'] =
        idx % 4 === 0 ? 'spark' : idx % 3 === 0 ? 'dot' : 'ribbon';

      const width = shape === 'spark' ? Math.round(10 + r2 * 7) : shape === 'dot' ? Math.round(4 + r2 * 4) : Math.round(5 + r2 * 4);
      const height = shape === 'ribbon' ? Math.round(width * 2.1) : width;

      return {
        id: idx,
        x: `${(r1 * 97 + 1.5).toFixed(2)}%`,
        width: `${width}px`,
        height: `${height}px`,
        duration: `${(9 + r3 * 11).toFixed(2)}s`,
        delay: `-${(r4 * 16).toFixed(2)}s`,
        drift: `${Math.round((r1 - 0.5) * 90)}px`,
        opacity: Number((0.55 + r2 * 0.35).toFixed(2)),
        colorClass: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        shape,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="newyear-confetti"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={`zs-confetti ${piece.colorClass}`}
          style={
            {
              '--flake-x': piece.x,
              '--flake-w': piece.width,
              '--flake-h': piece.height,
              '--flake-duration': piece.duration,
              '--flake-delay': piece.delay,
              '--flake-drift': piece.drift,
              '--flake-opacity': piece.opacity,
              backgroundColor: piece.shape === 'spark' ? 'transparent' : undefined,
            } as React.CSSProperties
          }
        >
          {piece.shape === 'spark' ? (
            <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_0_5px_rgba(250,204,21,0.55)]" fill="currentColor">
              <path d="M12 1c.5 5.2 1.8 6.5 7 7-5.2.5-6.5 1.8-7 7-.5-5.2-1.8-6.5-7-7 5.2-.5 6.5-1.8 7-7Z" />
            </svg>
          ) : piece.shape === 'dot' ? (
            <span className="block h-full w-full rounded-full bg-current opacity-85" />
          ) : (
            <span className="block h-full w-full rounded-[2px] bg-current shadow-[0_0_6px_rgba(250,204,21,0.35)]" />
          )}
        </span>
      ))}
    </div>
  );
};

interface FireworkSpec {
  id: string;
  className: string;
  color: string;
  delay: string;
  duration: string;
  rays: number;
}

const FIREWORKS: FireworkSpec[] = [
  {
    id: 'fw-left',
    className: 'top-20 left-[14%] h-28 w-28 sm:h-36 sm:w-36',
    color: '#facc15',
    delay: '0s',
    duration: '4.6s',
    rays: 12,
  },
  {
    id: 'fw-right',
    className: 'top-24 right-[10%] h-24 w-24 sm:h-32 sm:w-32',
    color: '#38bdf8',
    delay: '1.8s',
    duration: '5.2s',
    rays: 10,
  },
  {
    id: 'fw-center',
    className: 'top-16 left-[52%] h-20 w-20 sm:h-28 sm:w-28',
    color: '#fbbf24',
    delay: '3.1s',
    duration: '4.9s',
    rays: 12,
  },
];

/**
 * Subtle ambient fireworks bursts rendered high in the background corners without blocking contrast.
 */
export const NewYearFireworks: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      data-testid="newyear-fireworks"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      {FIREWORKS.map((fw) => (
        <svg
          key={fw.id}
          viewBox="0 0 120 120"
          className={`zs-firework absolute ${fw.className} opacity-0`}
          style={{
            animationDelay: fw.delay,
            animationDuration: fw.duration,
          }}
        >
          {Array.from({ length: fw.rays }, (_, idx) => {
            const angle = (idx * 360) / fw.rays;
            return (
              <g key={idx} transform={`rotate(${angle} 60 60)`}>
                <line
                  x1="60"
                  y1="38"
                  x2="60"
                  y2="14"
                  stroke={fw.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="60" cy="10" r="2.2" fill={fw.color} />
              </g>
            );
          })}
          <circle cx="60" cy="60" r="4" fill={fw.color} opacity="0.7" />
        </svg>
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

const NY_SEGMENT_BULBS: BulbSpec[] = [
  { cx: 28, cy: 9, color: '#facc15', glow: 'rgba(250,204,21,0.8)', group: 'a', delay: '0s' },
  { cx: 74, cy: 12.5, color: '#f8fafc', glow: 'rgba(248,250,252,0.85)', group: 'b', delay: '0.45s' },
  { cx: 122, cy: 8, color: '#fbbf24', glow: 'rgba(251,191,36,0.75)', group: 'a', delay: '0.85s' },
  { cx: 170, cy: 8.6, color: '#7dd3fc', glow: 'rgba(125,211,252,0.75)', group: 'b', delay: '1.2s' },
  { cx: 218, cy: 12.5, color: '#fde047', glow: 'rgba(253,224,71,0.82)', group: 'a', delay: '0.25s' },
  { cx: 264, cy: 8.3, color: '#e2e8f0', glow: 'rgba(226,232,240,0.78)', group: 'b', delay: '0.7s' },
];

const GARLAND_REPEAT_COUNT = 10;

/**
 * Draped champagne gold, platinum silver, and sky-crystal celebration lights beneath the header.
 */
export const NewYearLightsBar: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      data-testid="newyear-lights"
      className="pointer-events-none fixed top-14 left-0 right-0 z-20 overflow-hidden select-none"
    >
      <div className="h-[2px] w-full zs-newyear-hairline" />

      <div className="flex flex-nowrap -mt-px">
        {Array.from({ length: GARLAND_REPEAT_COUNT }, (_, segIdx) => (
          <svg
            key={segIdx}
            viewBox="0 0 288 32"
            className="block h-8 w-[288px] shrink-0 overflow-visible"
            fill="none"
          >
            <path
              d="M0 3 Q72 22 144 3 Q216 22 288 3"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-amber-500/60 dark:text-amber-300/35"
            />

            {NY_SEGMENT_BULBS.map((bulb, i) => (
              <g key={i}>
                <line
                  x1={bulb.cx}
                  y1={bulb.cy - 0.4}
                  x2={bulb.cx}
                  y2={bulb.cy + 2.4}
                  stroke="currentColor"
                  strokeWidth="1.2"
                  className="text-amber-600/70 dark:text-amber-200/50"
                />
                <rect
                  x={bulb.cx - 2.2}
                  y={bulb.cy + 1.8}
                  width="4.4"
                  height="3.2"
                  rx="0.8"
                  fill="#b45309"
                />

                <g
                  className={bulb.group === 'a' ? 'zs-bulb-a' : 'zs-bulb-b'}
                  style={{ animationDelay: bulb.delay }}
                >
                  <circle
                    cx={bulb.cx}
                    cy={bulb.cy + 8.8}
                    r="8.5"
                    fill={bulb.glow}
                    opacity="0.38"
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
                    fill="rgba(255,255,255,0.85)"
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
 * Celebratory champagne-gold star garland and metallic streamers tucked into the top-right corner.
 */
export const NewYearCornerAccent: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden md:block fixed top-14 right-0 z-20 w-44 h-44 overflow-hidden select-none"
    >
      <svg viewBox="0 0 180 180" className="h-full w-full" fill="none">
        {/* Flowing metallic champagne ribbons */}
        <path
          d="M180 6 C148 22, 126 12, 102 32 C88 44, 72 34, 58 46"
          stroke="url(#zsNyRibbonGold)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M178 18 C156 44, 170 68, 152 94 C142 108, 154 126, 146 142"
          stroke="url(#zsNyRibbonSilver)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Hanging golden star ornaments */}
        <g className="zs-ornament-sway" style={{ animationDelay: '0.15s' }}>
          <line x1="126" y1="22" x2="126" y2="54" stroke="#facc15" strokeWidth="1.2" />
          <path
            d="M126 50 L129.5 60 L140 60.5 L131.6 67 L134.5 77 L126 71.2 L117.5 77 L120.4 67 L112 60.5 L122.5 60 Z"
            fill="url(#zsNyStarGold)"
          />
        </g>

        <g className="zs-ornament-sway" style={{ animationDelay: '1.15s' }}>
          <line x1="156" y1="30" x2="156" y2="74" stroke="#cbd5e1" strokeWidth="1.1" />
          <circle cx="156" cy="83" r="8.5" fill="url(#zsNyOrbSilver)" />
          <ellipse cx="153" cy="79.5" rx="2.3" ry="3.2" fill="rgba(255,255,255,0.75)" transform="rotate(-25 153 79.5)" />
        </g>

        {/* Sparkles */}
        <path
          d="M142 26c.4 3.4 1.3 4.3 4.7 4.7-3.4.4-4.3 1.3-4.7 4.7-.4-3.4-1.3-4.3-4.7-4.7 3.4-.4 4.3-1.3 4.7-4.7Z"
          fill="#fde047"
          className="zs-star-shimmer"
        />
        <path
          d="M96 18c.3 2.5 1 3.2 3.5 3.5-2.5.3-3.2 1-3.5 3.5-.3-2.5-1-3.2-3.5-3.5 2.5-.3 3.2-1 3.5-3.5Z"
          fill="#7dd3fc"
          className="zs-star-shimmer"
          style={{ animationDelay: '1.4s' }}
        />

        <defs>
          <linearGradient id="zsNyRibbonGold" x1="180" y1="6" x2="58" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#facc15" />
            <stop offset="0.5" stopColor="#fef08a" />
            <stop offset="1" stopColor="#d97706" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="zsNyRibbonSilver" x1="178" y1="18" x2="146" y2="142" gradientUnits="userSpaceOnUse">
            <stop stopColor="#e2e8f0" />
            <stop offset="0.55" stopColor="#7dd3fc" />
            <stop offset="1" stopColor="#94a3b8" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="zsNyStarGold" x1="112" y1="50" x2="140" y2="77" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fef9c3" />
            <stop offset="0.5" stopColor="#facc15" />
            <stop offset="1" stopColor="#b45309" />
          </linearGradient>
          <radialGradient id="zsNyOrbSilver" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
};

/**
 * Playful miniature New Year gala top-hat with a champagne gold band perched over the ZS logo.
 */
export const NewYearTopHatAccent: React.FC = () => (
  <svg
    viewBox="0 0 36 28"
    aria-hidden="true"
    className="pointer-events-none absolute -top-3 -left-2 h-5 w-6 -rotate-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
  >
    {/* Dark gala cylinder */}
    <path d="M10 4 L26 4 L24 19 L12 19 Z" fill="#18181b" stroke="#facc15" strokeWidth="0.7" />
    {/* Champagne gold band */}
    <rect x="11.5" y="13.5" width="13" height="3.8" fill="#facc15" />
    {/* Curved brim */}
    <ellipse cx="18" cy="20" rx="12" ry="3.2" fill="#09090b" stroke="#fde047" strokeWidth="0.8" />
    {/* Tiny celebration sparkle */}
    <path
      d="M28 2c.25 2.1.8 2.65 2.9 2.9-2.1.25-2.65.8-2.9 2.9-.25-2.1-.8-2.65-2.9-2.9 2.1-.25 2.65-.8 2.9-2.9Z"
      fill="#facc15"
    />
  </svg>
);

/**
 * Subtle shimmering champagne-gold wave edge crowning featured cards in New Year mode.
 */
export const NewYearGoldEdge: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 -top-[2px] h-1.5 overflow-hidden rounded-t-xl select-none"
  >
    <div className="h-full w-full zs-newyear-hairline opacity-90" />
  </div>
);

/**
 * Compact golden starburst cluster decorating corners of featured cards & progress ring.
 */
export const NewYearSparkleBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 44 26"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path
      d="M22 2c.7 6.4 2.1 7.8 8.5 8.5-6.4.7-7.8 2.1-8.5 8.5-.7-6.4-2.1-7.8-8.5-8.5 6.4-.7 7.8-2.1 8.5-8.5Z"
      fill="#facc15"
      className="drop-shadow-[0_0_5px_rgba(250,204,21,0.65)]"
    />
    <path
      d="M34 11c.35 3.1 1 3.75 4.1 4.1-3.1.35-3.75 1-4.1 4.1-.35-3.1-1-3.75-4.1-4.1 3.1-.35 3.75-1 4.1-4.1Z"
      fill="#7dd3fc"
    />
    <path
      d="M10 12c.3 2.5.85 3.05 3.35 3.35-2.5.3-3.05.85-3.35 3.35-.3-2.5-.85-3.05-3.35-3.35 2.5-.3 3.05-.85 3.35-3.35Z"
      fill="#e2e8f0"
    />
  </svg>
);

/**
 * Refined celebratory starburst accent beside the section title during New Year's.
 */
export const NewYearTitleSparkle: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="zs-star-shimmer inline-block h-5 w-5 sm:h-6 sm:w-6 text-amber-500 dark:text-amber-300 shrink-0 align-middle -mt-0.5 drop-shadow-[0_0_7px_rgba(250,204,21,0.6)]"
    fill="currentColor"
  >
    <path d="M12 1l1.2 6.8L18 3l-2.6 5.9L22 9l-5.7 3.2L20 17l-6-2.5L12 22l-2-7.5L4 17l3.7-4.8L2 9l6.6-.1L6 3l4.8 4.8L12 1Z" />
  </svg>
);
