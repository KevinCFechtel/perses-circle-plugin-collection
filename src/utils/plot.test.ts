import type { TimeSeriesValueTuple } from '@perses-dev/spec';
import { describe, expect, it } from 'vitest';
import { timelineHistory, timelinePaths, timelineStatus } from '../panels/circle-timeline/timeline';
import { seriesFrom } from './data';
import { downsample, extentFor, fraction, plotPaths } from './plot';

describe('trend geometry', () => {
  it('limits points independently of input size, preserving short extrema and end points', () => {
    const spikes = new Map([[1234, 250], [1235, -250]]);
    const input: TimeSeriesValueTuple[] = Array.from({ length: 10_000 }, (_, time) => [
      time, spikes.get(time) ?? 9,
    ]);
    const points = downsample(input, [0, 10_000], 50, 1);
    expect(points.length).toBeLessThanOrEqual(200);
    expect(points.map(({ value }) => value)).toEqual(expect.arrayContaining([250, -250]));
    expect(points[0]?.time).toBe(0);
    expect(points.at(-1)?.time).toBe(9999);
    expect(points).toEqual(downsample(input, [0, 10_000], 50, 1));
  });

  it('does not join explicit or absent nulls, even inside one visual bucket', () => {
    const input: TimeSeriesValueTuple[] = [[0, 1], [1, null], [2, -3], [3, 2], [6, 9], [7, 0], [8, 2]];
    const points = downsample(input, [0, 10], 1, 1);
    expect(points.map(({ segment }) => segment)).toEqual([0, 1, 2, 2]);
    expect(plotPaths({ samples: input, step: 1 }, [0, 10], [-3, 9], 40, 30, false, true).line.match(/M/g)).toHaveLength(3);
    expect(plotPaths({ samples: input, step: 1 }, [0, 10], [-3, 9], 40, 30, true, true).line.match(/M/g)).toHaveLength(1);
  });

  it('handles constant, negative, fixed and extreme scales', () => {
    const series = seriesFrom({ series: [{ name: 'constant', values: [[0, -10], [1, -10]] }] }, 0, {});
    const extent = extentFor(series, {});
    expect(fraction(-10, ...extent)).toBeCloseTo(0.5);
    expect(extentFor(series, { min: -100, max: 20 })).toEqual([-100, 20]);
    expect(fraction(0, -Number.MAX_VALUE, Number.MAX_VALUE)).toBe(0.5);
    expect(plotPaths(series[0]!, [0, 2], extent, 50, 30, false, true).line).not.toMatch(/NaN|Infinity/);
    expect(extentFor([], {})).toEqual([0, 1]);
  });
});

describe('timeline aggregation', () => {
  it('prioritizes critical events and overlays mixed data gaps', () => {
    const [series] = seriesFrom({ stepMs: 1, series: [{ name: 'history', values: [[0, 1], [1, 1], [2, 0], [3, 1], [5, 1]] }] }, 0, {});
    const history = timelineHistory(series!, [0, 8], 2);
    expect(history.bins).toEqual([{ state: 'critical', missing: true }, { state: 'ok', missing: true }]);
    expect(timelinePaths(history.bins).has('gap')).toBe(true);
    expect(history.ok).toBeCloseTo(3.5 / 8);
    expect(history.coverage).toBeCloseTo(4.5 / 8);
    expect(timelineHistory(series!, [6, 8], 2).bins.every((bin) => bin.state === 'noData')).toBe(true);
  });

  it('applies WireGuard boundaries and keeps unclassified states distinct from missing', () => {
    const settings = { thresholds: [{ value: 180, state: 'warning' }, { value: 300, state: 'critical' }] } as const;
    const options = { thresholds: [...settings.thresholds] };
    expect([179, 180, 299, 300, null].map((value) => timelineStatus(value, options, 'ok')))
      .toEqual(['ok', 'warning', 'warning', 'critical', 'noData']);
    expect(timelineStatus(4, {})).toBe('unknown');
  });
});
