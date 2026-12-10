import type { ReactElement } from 'react';
import type { State } from '../utils/options';
import { fraction } from '../utils/plot';

export function Meter({ value, min = 0, max, color, state }: {
  value: number;
  min?: number;
  max: number;
  color: string;
  state?: State;
}): ReactElement {
  const baseline = fraction(0, min, max) * 100;
  const point = fraction(value, min, max) * 100;
  const fill = state && state !== 'noData' ? `var(--cp-${state})` : color;
  return (
    <div className="cp-meter" aria-hidden="true">
      <svg viewBox="0 0 100 5" height="5" preserveAspectRatio="none">
        <rect width="100" height="5" fill="var(--cp-track)" />
        <rect x={Math.min(point, baseline)} width={Math.abs(point - baseline)} height="5" fill={fill} />
        {min < 0 && max > 0 && <path d={`M${baseline},0v5`} stroke="var(--cp-unknown)" vectorEffect="non-scaling-stroke" />}
      </svg>
    </div>
  );
}
