import type { Series, TimeWindow } from '../../utils/data';
import { classify } from '../../utils/display';
import type { Presentation, State } from '../../utils/options';
import { fraction } from '../../utils/plot';

const priority: Record<State, number> = { critical: 5, warning: 4, noData: 3, unknown: 2, ok: 1 };

export function timelineStatus(value: number | null, settings: Presentation, baseState?: State): State {
  if (value === null) return 'noData';
  const { state } = classify(value, settings);
  if (state) return state;
  if (baseState) return baseState;
  if (settings.thresholds?.length || settings.mappings?.length) return 'unknown';
  if (value === 1) return 'ok';
  if (value === 0) return 'critical';
  return 'unknown';
}

export interface TimelineBin {
  state: State;
  missing: boolean;
}

export interface History {
  bins: TimelineBin[];
  ok: number;
  coverage: number;
}

export function timelineHistory(
  series: Series, range: TimeWindow, count: number, baseState?: State, step = series.step,
): History {
  const duration = range[1] - range[0];
  const binWidth = duration / count;
  const bins: Array<{ state?: State; covered: number }> = Array.from({ length: count }, () => ({ covered: 0 }));
  const indexFor = (time: number): number => Math.min(count - 1, Math.floor(fraction(time, ...range) * count));
  let observed = 0;
  let ok = 0;

  function record(index: number, state: State, length: number): void {
    const bin = bins[index];
    if (!bin) return;
    if (!bin.state || priority[state] > priority[bin.state]) bin.state = state;
    if (state !== 'noData') bin.covered += length;
  }

  series.samples.forEach(([time, value], index) => {
    if (value === null) return;
    const state = timelineStatus(value, series.options, baseState);
    if (!step) {
      if (time >= range[0] && time <= range[1]) record(indexFor(time), state, 0);
      return;
    }
    const previous = series.samples[index - 1]?.[0] ?? -Infinity;
    const next = series.samples[index + 1]?.[0] ?? Infinity;
    // A sample represents at most half an evaluation step on either side. Midpoints avoid overlaps.
    const start = Math.max(range[0], time - step / 2, time - (time - previous) / 2);
    const end = Math.min(range[1], time + step / 2, time + (next - time) / 2);
    if (end <= start) return;
    if (state !== 'unknown' && state !== 'noData') observed += end - start;
    if (state === 'ok') ok += end - start;
    for (let bin = indexFor(start); bin <= indexFor(end); bin++) {
      const binStart = range[0] + bin * binWidth;
      const length = Math.min(end, binStart + binWidth) - Math.max(start, binStart);
      if (length > 0) record(bin, state, length);
    }
  });

  return {
    bins: bins.map(({ state, covered }) => {
      const missing = covered < binWidth * 0.99999;
      if (!state) return { state: 'noData', missing };
      return { state, missing };
    }),
    ok: Math.min(1, ok / duration),
    coverage: Math.min(1, observed / duration),
  };
}

export function timelinePaths(bins: TimelineBin[]): Map<State | 'gap', string> {
  const paths = new Map<State | 'gap', string>();
  const tracks: Array<State | 'gap'> = ['ok', 'warning', 'critical', 'unknown', 'noData', 'gap'];
  for (const track of tracks) {
    let start: number | undefined;
    let path = '';
    for (let index = 0; index <= bins.length; index++) {
      const bin = bins[index];
      const active = track === 'gap' ? bin?.missing && bin.state !== 'noData' : bin?.state === track;
      if (active) start ??= index;
      else if (start !== undefined) {
        path += `M${start},0h${index - start}v8h-${index - start}Z`;
        start = undefined;
      }
    }
    if (path) paths.set(track, path);
  }
  return paths;
}
