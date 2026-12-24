import type { CSSProperties } from 'react';

interface Flake {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  blur?: boolean;
}

const FLAKES: Flake[] = [
  { left: '3%', size: 3, duration: '13s', delay: '-2s', drift: '28px', opacity: 0.7 },
  { left: '8%', size: 5, duration: '19s', delay: '-9s', drift: '-26px', opacity: 0.42, blur: true },
  { left: '14%', size: 2, duration: '11s', delay: '-4s', drift: '18px', opacity: 0.8 },
  { left: '20%', size: 3, duration: '15s', delay: '-1s', drift: '-22px', opacity: 0.55 },
  { left: '26%', size: 6, duration: '22s', delay: '-12s', drift: '36px', opacity: 0.35, blur: true },
  { left: '32%', size: 2, duration: '12s', delay: '-6s', drift: '-14px', opacity: 0.75 },
  { left: '38%', size: 4, duration: '17s', delay: '-8s', drift: '22px', opacity: 0.5 },
  { left: '44%', size: 2, duration: '14s', delay: '-3s', drift: '-20px', opacity: 0.72 },
  { left: '50%', size: 3, duration: '16s', delay: '-10s', drift: '24px', opacity: 0.6 },
  { left: '56%', size: 5, duration: '21s', delay: '-5s', drift: '-32px', opacity: 0.38, blur: true },
  { left: '62%', size: 2, duration: '12s', delay: '-7s', drift: '16px', opacity: 0.78 },
  { left: '68%', size: 4, duration: '18s', delay: '-13s', drift: '-26px', opacity: 0.48 },
  { left: '74%', size: 3, duration: '15s', delay: '-2s', drift: '20px', opacity: 0.65 },
  { left: '80%', size: 2, duration: '13s', delay: '-11s', drift: '-18px', opacity: 0.74 },
  { left: '86%', size: 5, duration: '20s', delay: '-6s', drift: '30px', opacity: 0.4, blur: true },
  { left: '92%', size: 3, duration: '16s', delay: '-14s', drift: '-24px', opacity: 0.62 },
  { left: '96%', size: 2, duration: '12s', delay: '-4s', drift: '14px', opacity: 0.76 },
  { left: '17%', size: 3, duration: '18s', delay: '-15s', drift: '24px', opacity: 0.45 },
  { left: '47%', size: 4, duration: '20s', delay: '-9s', drift: '-18px', opacity: 0.42 },
  { left: '71%', size: 2, duration: '14s', delay: '-12s', drift: '12px', opacity: 0.68 },
  { left: '29%', size: 3, duration: '15s', delay: '-5s', drift: '-20px', opacity: 0.58 },
  { left: '60%', size: 2, duration: '13s', delay: '-1s', drift: '22px', opacity: 0.66 },
];

export function Snowfall() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {FLAKES.map((flake, index) => {
        const style: CSSProperties = {
          left: flake.left,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          opacity: flake.opacity,
          filter: flake.blur ? 'blur(1px)' : undefined,
          boxShadow: '0 0 8px rgba(255,255,255,0.45)',
          ['--snow-drift' as string]: flake.drift,
        };
        return (
          <span
            key={index}
            style={style}
            className="snow-flake absolute top-0 rounded-full bg-white"
          />
        );
      })}
    </div>
  );
}
