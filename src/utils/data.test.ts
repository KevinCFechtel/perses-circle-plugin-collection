import type { DataQueriesContextType } from '@perses-dev/plugin-system';
import type { Labels, QueryDefinition, TimeSeriesData, TimeSeriesValueTuple } from '@perses-dev/spec';
import { describe, expect, it } from 'vitest';
import { rankBars } from '../panels/circle-bars/ranking';
import { isStale, normalizeSamples, orderedQueries, seriesFrom } from './data';
import { classify, formatNumber, reading, seriesReading } from './display';
import { linkTemplate, safeLink, seriesOptions } from './options';

const query = (kind: 'TimeSeriesQuery' | 'JsonQuery', name: string): QueryDefinition => ({
  kind, spec: { plugin: { kind: name, spec: {} } },
});
const data = (entries: Array<[Labels, TimeSeriesValueTuple[]]>): TimeSeriesData => ({
  series: entries.map(([labels, values]) => ({ name: 'Same display name', labels, values })),
  timeRange: { start: new Date(0), end: new Date(10_000) },
  stepMs: 1000,
});

describe('Perses query and series handling', () => {
  it('preserves panel order for mixed query kinds and leaves failed and pending queries in their slots', () => {
    const first = query('JsonQuery', 'JsonQuery');
    const second = query('TimeSeriesQuery', 'PrometheusTimeSeriesQuery');
    const third = query('TimeSeriesQuery', 'PrometheusTimeSeriesQuery');
    const context: DataQueriesContextType = {
      queryDefinitions: [first, second, third],
      queryResults: [
        { definition: second, error: new Error('test failure'), isFetching: false, isLoading: false },
        { definition: first, data: { data: [] }, error: null as unknown as Error, isFetching: false, isLoading: false },
      ],
      errors: [], isFetching: false, isLoading: false, refetchAll: () => undefined,
    };
    const results = orderedQueries(context);
    expect(results.map((result) => result?.definition)).toEqual([first, second, undefined]);
    expect(results[1]?.error.message).toBe('test failure');
  });

  it('distinguishes zero from non-finite samples, sorts and deduplicates timestamps', () => {
    expect(normalizeSamples([[5, NaN], [1, 0], [3, -Infinity], [3, 5], [0, -2], [Infinity, 5]]))
      .toEqual([[0, -2], [1, 0], [3, 5], [5, null]]);
    const [series] = seriesFrom(data([[{}, [[0, 0], [5, -2], [10, 4], [15, null]]]]), 0, {});
    expect(series?.statistics).toEqual({ last: undefined, 'last-number': 4, min: -2, max: 4, mean: 2 / 3, sum: 2 });
  });

  it('keeps label identities and order when equal-named series appear or disappear', () => {
    const original = seriesFrom(data([[{ host: 'a', device: 'a' }, [[0, 4]]], [{ host: 'b' }, [[0, 5]]]]), 1, {});
    const updated = seriesFrom(data([[{ host: 'c' }, [[0, 0]]], [{ device: 'a', host: 'a' }, [[0, 7]]]]), 1, {});
    expect(original[0]?.id).toBe(updated[0]?.id);
    expect(original[0]?.id).not.toBe(original[1]?.id);
    const rows = [...updated, ...original.slice(1)].map((series) => ({ series, value: reading(1, {}) }));
    expect(rankBars(rows, 'desc', 2).map(({ series }) => series.labels.host)).toEqual(['a', 'b']);
    expect(rankBars(rows, 'asc', 2).map(({ series }) => series.labels.host)).toEqual(['a', 'b']);
  });

  it('does not present stale values as healthy, including text from info metrics', () => {
    const [series] = seriesFrom(data([[{ version: '7.25.2' }, [[7000, 1], [8000, null]]]]), 0, {});
    if (!series) throw new Error('fixture');
    expect(seriesReading(series, {}, 7000, 'version')).toMatchObject({ raw: '7.25.2' });
    expect(seriesReading(series, {}, 10_000, 'version')).toMatchObject({ quality: 'stale', state: 'unknown' });
    expect(isStale({ ...series, lastValidTime: 10_000 }, 10_900, 0)).toBe(false);
    expect(isStale({ ...series, lastValidTime: 10_000 }, 13_000, 1)).toBe(true);
    expect(seriesReading(series, {}, 7000, 'absent')).toMatchObject({ quality: 'unknown' });
    expect(seriesFrom(data([]), 0, {})).toEqual([]);
  });
});

describe('display options', () => {
  it('applies panel, query and matching labels in that order', () => {
    expect(seriesOptions({
      name: 'default', series: [
        { query: 1, match: [{ label: 'host', value: 'a' }], name: '{{host}} special' },
        { query: 1, name: 'query default', format: { unit: 'bytes' } },
      ],
    }, 1, { host: 'a' })).toMatchObject({ name: '{{host}} special', format: { unit: 'bytes' } });
  });

  it('uses exact typed mappings before inclusive thresholds, with configurable labels', () => {
    const options = {
      mappings: [{ equals: 0, text: 'Not checked', state: 'unknown' }, { equals: '0', text: 'Version 0' }],
      thresholds: [{ value: 300, state: 'critical' }, { value: 0, state: 'ok' }, { value: 180, state: 'warning' }],
    } as const;
    const mutable = { mappings: [...options.mappings], thresholds: [...options.thresholds] };
    expect(classify(0, mutable)).toMatchObject({ text: 'Not checked', state: 'unknown' });
    expect(classify('0', mutable)).toMatchObject({ text: 'Version 0' });
    expect(classify(179, mutable).state).toBe('ok');
    expect(classify(180, mutable).state).toBe('warning');
    expect(classify(300, mutable).state).toBe('critical');
    expect(reading(undefined, mutable).quality).toBe('missing');
    expect(reading(Infinity, mutable).quality).toBe('missing');
  });

  it('formats different units and both large and small numbers', () => {
    expect(formatNumber(24.6, { unit: 'percent', decimalPlaces: 1 })).toBe('24.6%');
    expect(formatNumber(1024 ** 2, { unit: 'bytes', decimalPlaces: 1, shortValues: true })).toContain('MiB');
    expect(formatNumber(0.000001)).toBe('0.000001');
    expect(formatNumber(15_826_000, { unit: 'decimal', decimalPlaces: 0, shortValues: false })).toBe('15,826,000');
    expect(formatNumber(NaN)).toBe('—');
  });

  it('only links to allowlisted schemes and safely encodes untrusted names', () => {
    for (const invalid of ['javascript:alert(1)', '//foo', '/\\foo', '/\t/foo', 'https://user:pass@foo', 'https://{{host}}/']) {
      expect(linkTemplate(invalid, { host: 'site.example' })).toBeUndefined();
    }
    expect(linkTemplate('/example?host={{host}}', { host: 'NAS#1&x=3' })).toBe('/example?host=NAS%231%26x%3D3');
    expect(linkTemplate('/target/{{no_such_label}}', {})).toBeUndefined();
    expect(safeLink('https://example.test/')).toBe('https://example.test/');
  });
});
