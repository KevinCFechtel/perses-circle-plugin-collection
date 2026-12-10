import { useTimeZone } from '@perses-dev/components';
import type { ReactElement } from 'react';
import type { TimeWindow } from '../utils/data';
import { timeTicks } from '../utils/display';

export function TimeAxis({ range, width }: { range: TimeWindow; width: number }): ReactElement {
  const { formatWithUserTimeZone } = useTimeZone();
  const duration = range[1] - range[0];
  const withDate = duration >= 86_400_000;
  let format = 'HH:mm:ss';
  if (withDate) format = 'MMM d HH:mm';
  else if (duration >= 60_000) format = 'HH:mm';
  let count = 2;
  if (width >= (withDate ? 510 : 420)) count = 4;
  else if (width >= 320) count = 3;
  return (
    <div className="cp-time-axis" aria-label="Time axis">
      {timeTicks(range, count).map((tick) => (
        <time key={tick} dateTime={new Date(tick).toISOString()}>
          {formatWithUserTimeZone(new Date(tick), format)}
        </time>
      ))}
    </div>
  );
}
