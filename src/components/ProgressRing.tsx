import type { ReactNode } from 'react';

const R = 40;
const LENGTH = 2 * Math.PI * R;

/** Anillo de progreso alrededor de la mascota, del color de la asignatura. */
export function ProgressRing({ percent, children }: { percent: number; children: ReactNode }) {
  const p = Math.min(100, Math.max(0, percent));
  return (
    <span className="ring">
      <svg className="ring-track" viewBox="0 0 92 92" aria-hidden="true">
        <circle className="ring-bg" cx="46" cy="46" r={R} />
        {p > 0 && <circle className="ring-fg" cx="46" cy="46" r={R} strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - p / 100)} />}
      </svg>
      <span className="ring-face">{children}</span>
      <span className="ring-badge">{p >= 100 ? '⭐' : `${p}%`}</span>
    </span>
  );
}
