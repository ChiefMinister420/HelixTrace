import { useEffect, useState } from 'react';

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      setDisplay(value);
      return;
    }

    const duration = 520;
    const start = performance.now();
    const initial = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(initial + (value - initial) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <span className="tabular-nums">
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function LabLoader({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-cyan-600 dark:bg-cyan-400 animate-scan-dot" />
        <span className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
        <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-scan-dot [animation-delay:0.3s]" />
        <span className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
        <span className="w-2 h-2 rounded-full bg-cyan-600 dark:bg-cyan-400 animate-scan-dot [animation-delay:0.6s]" />
      </div>
      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

export function MiniHelixMark({ className = '' }: { className?: string }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * 0.85) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const rungs = 9;
  const width = 200;
  const height = 160;
  const cx = width / 2;
  const amp = 46;
  const topPad = 14;
  const stepY = (height - topPad * 2) / (rungs - 1);

  const strandA: string[] = [];
  const strandB: string[] = [];

  const nodes = Array.from({ length: rungs }).map((_, i) => {
    const y = topPad + i * stepY;
    const angle = phase + i * 0.62;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const x1 = cx + sinA * amp;
    const x2 = cx - sinA * amp;
    const depth = (cosA + 1) / 2;
    strandA.push(`${i === 0 ? 'M' : 'L'} ${x1.toFixed(1)} ${y.toFixed(1)}`);
    strandB.push(`${i === 0 ? 'M' : 'L'} ${x2.toFixed(1)} ${y.toFixed(1)}`);
    return { i, y, x1, x2, depth };
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label="DNA double helix schematic"
    >
      {nodes.map((n) => (
        <line
          key={`r-${n.i}`}
          x1={n.x1}
          y1={n.y}
          x2={n.x2}
          y2={n.y}
          stroke={n.i % 2 === 0 ? '#06B6D4' : '#10B981'}
          strokeWidth={1.1}
          strokeDasharray="2.5 2"
          opacity={0.25 + n.depth * 0.55}
        />
      ))}
      <path d={strandA.join(' ')} fill="none" stroke="#22D3EE" strokeWidth={1.75} opacity={0.85} />
      <path d={strandB.join(' ')} fill="none" stroke="#10B981" strokeWidth={1.75} opacity={0.85} />
      {nodes.map((n) => (
        <g key={`n-${n.i}`}>
          <circle cx={n.x1} cy={n.y} r={2 + n.depth * 1.6} fill="#22D3EE" opacity={0.4 + n.depth * 0.6} />
          <circle cx={n.x2} cy={n.y} r={2 + (1 - n.depth) * 1.6} fill="#10B981" opacity={0.4 + (1 - n.depth) * 0.6} />
        </g>
      ))}
    </svg>
  );
}
