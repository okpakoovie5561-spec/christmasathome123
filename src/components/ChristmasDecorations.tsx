import type { CSSProperties } from 'react';

/**
 * Glossy 3D crossed red-and-white striped candy canes with silky velvet bow & mistletoe.
 */
export function CrossedCandyCanes({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative mx-auto flex items-center justify-center w-[220px] h-[200px] sm:w-[270px] sm:h-[240px] ${className}`}
    >
      {/* Multi-layered luminous backdrop halo */}
      <div className="animate-wrapped-glow pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(232,44,59,0.52)_0%,rgba(140,12,23,0.22)_44%,transparent_72%)] blur-2xl" />
      <div className="pointer-events-none absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.18)_0%,transparent_68%)] blur-xl" />

      {/* Sparkle glints behind crossing */}
      <svg
        viewBox="0 0 24 24"
        fill="#FFFFFF"
        className="animate-bulb-twinkle absolute top-5 left-7 w-4 h-4 opacity-80"
        style={{ animationDuration: '2.8s' }}
      >
        <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="#FFE4E7"
        className="animate-bulb-twinkle absolute top-7 right-6 w-3.5 h-3.5 opacity-75"
        style={{ animationDuration: '3.4s', animationDelay: '-1.2s' }}
      >
        <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" />
      </svg>

      {/* Left candy cane */}
      <svg
        viewBox="0 0 120 200"
        fill="none"
        className="animate-cane-left absolute w-[112px] h-[188px] sm:w-[134px] sm:h-[224px] drop-shadow-[0_14px_30px_rgba(200,25,39,0.5)]"
        style={{ transformOrigin: '52% 62%' }}
      >
        <defs>
          <pattern
            id="cane-stripe-l"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(38)"
          >
            <rect width="24" height="24" fill="#FFFFFF" />
            <rect width="11" height="24" fill="#C81927" />
            <rect x="11" width="2.5" height="24" fill="#6E0A13" opacity="0.32" />
            <rect x="18" width="1.5" height="24" fill="#E82C3B" opacity="0.65" />
          </pattern>
          <linearGradient id="cane-gloss-l" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
            <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <path
          d="M66 184 L66 64 C66 36 48 22 32 28 C18 33 14 48 20 62"
          stroke="url(#cane-stripe-l)"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <path
          d="M66 184 L66 64 C66 36 48 22 32 28 C18 33 14 48 20 62"
          stroke="url(#cane-gloss-l)"
          strokeWidth="21"
          strokeLinecap="round"
        />
      </svg>

      {/* Right candy cane */}
      <svg
        viewBox="0 0 120 200"
        fill="none"
        className="animate-cane-right absolute w-[112px] h-[188px] sm:w-[134px] sm:h-[224px] drop-shadow-[0_14px_30px_rgba(200,25,39,0.5)]"
        style={{ transformOrigin: '48% 62%' }}
      >
        <defs>
          <pattern
            id="cane-stripe-r"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-38)"
          >
            <rect width="24" height="24" fill="#FFFFFF" />
            <rect width="11" height="24" fill="#C81927" />
            <rect x="11" width="2.5" height="24" fill="#6E0A13" opacity="0.32" />
            <rect x="18" width="1.5" height="24" fill="#E82C3B" opacity="0.65" />
          </pattern>
          <linearGradient id="cane-gloss-r" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
            <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <path
          d="M54 184 L54 64 C54 36 72 22 88 28 C102 33 106 48 100 62"
          stroke="url(#cane-stripe-r)"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <path
          d="M54 184 L54 64 C54 36 72 22 88 28 C102 33 106 48 100 62"
          stroke="url(#cane-gloss-r)"
          strokeWidth="21"
          strokeLinecap="round"
        />
      </svg>

      {/* Lush mistletoe & velvet bow at crossing */}
      <svg
        viewBox="0 0 130 96"
        fill="none"
        className="animate-mistletoe relative z-10 mt-11 w-[112px] h-[82px] sm:w-[128px] sm:h-[94px] drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]"
      >
        {/* Left holly leaf */}
        <path
          d="M63 45 C46 23 20 18 7 31 C17 40 15 51 8 58 C26 67 48 63 63 45 Z"
          fill="#1B6138"
          stroke="#0A2B17"
          strokeWidth="1.6"
        />
        <path d="M60 45 C41 40 24 38 11 33" stroke="#5AC684" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />

        {/* Right holly leaf */}
        <path
          d="M67 45 C84 23 110 18 123 31 C113 40 115 51 122 58 C104 67 82 63 67 45 Z"
          fill="#227545"
          stroke="#0A2B17"
          strokeWidth="1.6"
        />
        <path d="M70 45 C89 40 106 38 119 33" stroke="#6CE09A" strokeWidth="1.6" strokeLinecap="round" opacity="0.62" />

        {/* Lower mistletoe leaf */}
        <path
          d="M65 48 C52 60 52 78 65 89 C78 78 78 60 65 48 Z"
          fill="#15502D"
          stroke="#0A2B17"
          strokeWidth="1.6"
        />

        {/* Velvet bow tails & loops */}
        <path d="M61 50 L50 76" stroke="#8C0C17" strokeWidth="6" strokeLinecap="round" />
        <path d="M69 50 L80 76" stroke="#8C0C17" strokeWidth="6" strokeLinecap="round" />
        <path d="M61 50 L51 74" stroke="#E82C3B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M69 50 L79 74" stroke="#E82C3B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M65 45 C50 32 34 32 37 46 C40 55 53 51 65 45 Z" fill="#C41624" stroke="#6E0A13" strokeWidth="1" />
        <path d="M65 45 C80 32 96 32 93 46 C90 55 77 51 65 45 Z" fill="#E82C3B" stroke="#6E0A13" strokeWidth="1" />

        {/* Pearlescent white & crimson berries */}
        <circle cx="65" cy="43" r="6.8" fill="#FFFFFF" stroke="#E2DADA" strokeWidth="1" />
        <circle cx="57" cy="50" r="5.8" fill="#E82C3B" stroke="#6E0A13" strokeWidth="1" />
        <circle cx="73" cy="50" r="5.8" fill="#E82C3B" stroke="#6E0A13" strokeWidth="1" />
        <circle cx="63" cy="41" r="2" fill="#FFFFFF" opacity="0.95" />
        <circle cx="55" cy="48" r="1.6" fill="#FFFFFF" opacity="0.9" />
        <circle cx="71" cy="48" r="1.6" fill="#FFFFFF" opacity="0.9" />
      </svg>
    </div>
  );
}

interface BulbConfig {
  color: string;
  glow: string;
  duration: string;
  delay: string;
  dropPx?: number;
}

const BULB_PALETTE = [
  { color: '#FF3B4B', glow: 'rgba(255, 59, 75, 0.92)' },
  { color: '#FFFFFF', glow: 'rgba(255, 255, 255, 0.9)' },
  { color: '#FFE8D6', glow: 'rgba(255, 224, 194, 0.85)' },
  { color: '#D91929', glow: 'rgba(217, 25, 41, 0.92)' },
];

function makeBulbs(count: number, offset: number, arched = false): BulbConfig[] {
  return Array.from({ length: count }, (_, idx) => {
    const palette = BULB_PALETTE[(idx + offset) % BULB_PALETTE.length];
    const duration = (1.5 + ((idx * 37 + offset * 13) % 19) * 0.15).toFixed(2);
    const delay = (-((idx * 17 + offset * 7) % 23) * 0.19).toFixed(2);
    // Scalloped festoon drape for horizontal strings
    const t = idx % 4;
    const dropPx = arched ? [0, 6, 8, 6][t] : 0;
    return {
      color: palette.color,
      glow: palette.glow,
      duration: `${duration}s`,
      delay: `${delay}s`,
      dropPx,
    };
  });
}

const TOP_BULBS = makeBulbs(16, 0, true);
const BOTTOM_BULBS = makeBulbs(16, 2, true);
const LEFT_BULBS = makeBulbs(10, 1);
const RIGHT_BULBS = makeBulbs(10, 3);

function TeardropBulb({ config, inverted = false }: { config: BulbConfig; inverted?: boolean }) {
  const style: CSSProperties = {
    background: `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${config.color} 56%, rgba(80,8,16,0.9) 100%)`,
    boxShadow: `0 0 14px 4px ${config.glow}`,
    animationDuration: config.duration,
    animationDelay: config.delay,
  };
  return (
    <span
      className={`flex items-center ${inverted ? 'flex-col-reverse' : 'flex-col'}`}
      style={{ transform: config.dropPx ? `translateY(${inverted ? -config.dropPx : config.dropPx}px)` : undefined }}
    >
      <span className="w-1.5 h-1.5 rounded-[1px] bg-white/45 border border-white/25" />
      <span
        style={style}
        className={`animate-bulb-twinkle block w-2.5 h-3.5 sm:w-3 sm:h-4 ${
          inverted ? 'rounded-t-full rounded-b-md' : 'rounded-b-full rounded-t-md'
        }`}
      />
    </span>
  );
}

/**
 * Animated scalloped Christmas fairy lights framing all four edges of the viewport.
 */
export function ChristmasLightsBorder() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Top festoon cord & teardrop bulbs */}
      <svg
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 w-full h-7 opacity-45"
      >
        <path
          d="M0 4 Q150 26 300 4 T600 4 T900 4 T1200 4"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.6"
          fill="none"
        />
      </svg>
      <div className="absolute top-0.5 left-0 right-0 flex items-start justify-around px-3 sm:px-6">
        {TOP_BULBS.map((bulb, i) => (
          <TeardropBulb key={`t-${i}`} config={bulb} />
        ))}
      </div>

      {/* Bottom festoon cord & bulbs */}
      <svg
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-7 opacity-40"
      >
        <path
          d="M0 24 Q150 2 300 24 T600 24 T900 24 T1200 24"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.6"
          fill="none"
        />
      </svg>
      <div className="absolute bottom-0.5 left-0 right-0 flex items-end justify-around px-3 sm:px-6">
        {BOTTOM_BULBS.map((bulb, i) => (
          <TeardropBulb key={`b-${i}`} config={bulb} inverted />
        ))}
      </div>

      {/* Left edge string */}
      <div className="hidden sm:flex absolute top-10 bottom-10 left-0 w-5 flex-col items-center justify-around border-l border-white/20">
        {LEFT_BULBS.map((bulb, i) => (
          <div key={`l-${i}`} className="flex items-center">
            <span className="h-[2px] w-1.5 bg-white/35" />
            <span
              style={{
                background: `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${bulb.color} 58%, rgba(80,8,16,0.9) 100%)`,
                boxShadow: `0 0 12px 3px ${bulb.glow}`,
                animationDuration: bulb.duration,
                animationDelay: bulb.delay,
              }}
              className="animate-bulb-twinkle block w-3 h-2.5 rounded-r-full rounded-l-sm"
            />
          </div>
        ))}
      </div>

      {/* Right edge string */}
      <div className="hidden sm:flex absolute top-10 bottom-10 right-0 w-5 flex-col items-center justify-around border-r border-white/20">
        {RIGHT_BULBS.map((bulb, i) => (
          <div key={`r-${i}`} className="flex flex-row-reverse items-center">
            <span className="h-[2px] w-1.5 bg-white/35" />
            <span
              style={{
                background: `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${bulb.color} 58%, rgba(80,8,16,0.9) 100%)`,
                boxShadow: `0 0 12px 3px ${bulb.glow}`,
                animationDuration: bulb.duration,
                animationDelay: bulb.delay,
              }}
              className="animate-bulb-twinkle block w-3 h-2.5 rounded-l-full rounded-r-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Drifting luxury dark-glass Christmas ornaments, frosted rings & aurora ambient pools.
 */
export function FloatingOrnaments() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Moving ambient burgundy-crimson aurora pools */}
      <div className="animate-aurora absolute -top-32 left-[-10%] w-[58vw] h-[58vw] max-w-[760px] max-h-[760px] rounded-full bg-[radial-gradient(circle,rgba(196,22,36,0.28)_0%,rgba(90,8,16,0.1)_48%,transparent_72%)] blur-3xl" />
      <div
        className="animate-aurora absolute -bottom-36 right-[-8%] w-[54vw] h-[54vw] max-w-[700px] max-h-[700px] rounded-full bg-[radial-gradient(circle,rgba(140,12,23,0.3)_0%,rgba(255,255,255,0.06)_44%,transparent_72%)] blur-3xl"
        style={{ animationDelay: '-7s' }}
      />

      {/* Top-left glossy crimson bauble */}
      <div
        className="animate-float-a absolute -left-8 sm:left-[4%] top-[11%] w-24 h-24 sm:w-32 sm:h-32 rounded-full border border-white/22 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.52),rgba(210,24,38,0.82)_38%,rgba(54,6,11,0.96)_86%)] shadow-[0_24px_65px_rgba(200,25,39,0.36)] opacity-80"
        style={{ ['--orn-rot' as string]: '-12deg' }}
      />

      {/* Top-right frosted pearl ornament */}
      <div
        className="animate-float-b absolute -right-10 sm:right-[6%] top-[15%] w-20 h-20 sm:w-28 sm:h-28 rounded-full border border-white/28 bg-[radial-gradient(circle_at_30%_24%,rgba(255,255,255,0.95),rgba(225,208,210,0.48)_42%,rgba(34,14,18,0.94)_88%)] shadow-[0_20px_54px_rgba(255,255,255,0.14)] opacity-62"
        style={{ ['--orn-rot' as string]: '10deg' }}
      />

      {/* Bottom-left luminous garnet ring */}
      <div
        className="animate-float-b absolute -left-6 sm:left-[8%] bottom-[13%] w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[6px] border-[#e82c3b]/42 shadow-[0_0_46px_rgba(200,25,39,0.3)] opacity-75"
        style={{ ['--orn-rot' as string]: '16deg' }}
      />

      {/* Bottom-right velvet crimson bauble */}
      <div
        className="animate-float-a absolute -right-8 sm:right-[5%] bottom-[10%] w-24 h-24 sm:w-32 sm:h-32 rounded-full border border-white/20 bg-[radial-gradient(circle_at_30%_26%,rgba(255,255,255,0.4),rgba(182,18,30,0.78)_44%,rgba(26,5,8,0.96)_86%)] shadow-[0_24px_65px_rgba(200,25,39,0.3)] opacity-75"
        style={{ ['--orn-rot' as string]: '-8deg' }}
      />

      {/* Subtle twinkling star silhouettes */}
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="animate-bulb-twinkle hidden md:block absolute left-[18%] top-[24%] w-5 h-5 text-white/75"
        style={{ animationDuration: '3.2s', animationDelay: '-0.8s' }}
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="animate-bulb-twinkle hidden md:block absolute right-[20%] top-[28%] w-4 h-4 text-[#ff4757]/85"
        style={{ animationDuration: '2.6s', animationDelay: '-1.5s' }}
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="animate-bulb-twinkle hidden md:block absolute left-[22%] bottom-[22%] w-4 h-4 text-[#ff4757]/80"
        style={{ animationDuration: '3.7s', animationDelay: '-2.1s' }}
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="animate-bulb-twinkle hidden md:block absolute right-[17%] bottom-[26%] w-5 h-5 text-white/70"
        style={{ animationDuration: '2.9s', animationDelay: '-0.4s' }}
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
    </div>
  );
}
