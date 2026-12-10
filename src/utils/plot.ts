import type { Sample, Series, TimeWindow } from './data';
import type { ScaleOptions } from './options';

type PlotPoint = { time: number; value: number; segment: number };
type Bucket = { first: PlotPoint; min: PlotPoint; max: PlotPoint; last: PlotPoint };
export type PlotSeries = Pick<Series, 'samples' | 'step'>;
export type Extent = readonly [minimum: number, maximum: number];

export function extentFor(series: Series[], settings: ScaleOptions, guideValues: number[] = []): Extent {
  let low = Infinity;
  let high = -Infinity;
  for (const { statistics } of series) {
    if (statistics.min !== undefined) low = Math.min(low, statistics.min);
    if (statistics.max !== undefined) high = Math.max(high, statistics.max);
  }
  for (const value of guideValues) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (!Number.isFinite(low)) [low, high] = [0, 1];
  if (Number.isFinite(settings.min)) low = settings.min as number;
  if (Number.isFinite(settings.max)) high = settings.max as number;
  if (low >= high) {
    const anchor = settings.max ?? low;
    const pad = Math.abs(anchor) * 0.05 || 1;
    if (settings.max === undefined) high = low + pad;
    if (settings.min === undefined) low = anchor - pad;
    if (low >= high) [low, high] = [Math.min(low, high) - pad, Math.max(low, high) + pad];
  }
  return [Math.max(-Number.MAX_VALUE, low), Math.min(Number.MAX_VALUE, high)];
}

export function fraction(value: number, min: number, max: number): number {
  if (max <= min) return 0.5;
  // Use half-values for domains whose width would overflow a JS number.
  const clamped = Math.max(min, Math.min(max, value));
  if (!Number.isFinite(max - min)) return (clamped / 2 - min / 2) / (max / 2 - min / 2);
  return (clamped - min) / (max - min);
}

/** At most four representatives per time bucket, in original time order. */
export function downsample(
  samples: Sample[],
  range: TimeWindow,
  buckets: number,
  step?: number,
  connectGaps = false,
): PlotPoint[] {
  const result: PlotPoint[] = [];
  let bucket: Bucket | undefined;
  let bucketIndex = -1;
  let segment = 0;
  let previous: number | undefined;

  function flush(): void {
    if (!bucket) return;
    const points = [bucket.first, bucket.min, bucket.max, bucket.last].toSorted((a, b) => a.time - b.time);
    for (const point of points) {
      if (result.at(-1) !== point) result.push(point);
    }
  }

  for (const [time, value] of samples) {
    if (time < range[0] || time > range[1]) continue;
    if (value === null) {
      if (!connectGaps && previous !== undefined) segment++;
      previous = undefined;
      continue;
    }
    if (!connectGaps && step && previous !== undefined && time - previous > step * 1.5) segment++;
    previous = time;
    const index = Math.min(buckets - 1, Math.floor(fraction(time, ...range) * buckets));
    const point = { time, value, segment };
    if (!bucket || index !== bucketIndex) {
      flush();
      bucket = { first: point, min: point, max: point, last: point };
      bucketIndex = index;
    } else {
      if (value < bucket.min.value) bucket.min = point;
      if (value > bucket.max.value) bucket.max = point;
      bucket.last = point;
    }
  }
  flush();
  return result;
}

function coordinate(value: number): string {
  return value.toFixed(2);
}

export function plotPaths(
  series: PlotSeries,
  range: TimeWindow,
  extent: Extent,
  width: number,
  height: number,
  connectGaps: boolean,
  fill: boolean,
): { line: string; area: string } {
  const points = downsample(series.samples, range, Math.max(1, Math.min(800, Math.floor(width / 4))), series.step, connectGaps);
  let line = '';
  let area = '';
  let run = '';
  let startX = '';
  let lastX = '';
  let lastY = '';
  let runLength = 0;
  let segment = -1;
  const baseline = coordinate(height - 2 - fraction(0, ...extent) * (height - 4));

  function flush(): void {
    if (runLength === 1) {
      // Round line caps keep an isolated observation visible without a DOM node for each point.
      line += `${run}h.01`;
    } else if (runLength) {
      line += run;
      if (fill) area += `${run}L${lastX},${baseline}L${startX},${baseline}Z`;
    }
  }

  for (const point of points) {
    const x = coordinate(1 + fraction(point.time, ...range) * (width - 2));
    const y = coordinate(height - 2 - fraction(point.value, ...extent) * (height - 4));
    if (point.segment !== segment) {
      flush();
      segment = point.segment;
      startX = x;
      run = `M${x},${y}`;
      runLength = 1;
    } else if (x !== lastX || y !== lastY) {
      run += `L${x},${y}`;
      runLength++;
    }
    lastX = x;
    lastY = y;
  }
  flush();
  return { line, area };
}
