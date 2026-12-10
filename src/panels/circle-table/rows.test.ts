import type { Labels } from '@perses-dev/spec';
import { describe, expect, it } from 'vitest';
import type { PanelData } from '../../hooks/usePanelData';
import { seriesFrom } from '../../utils/data';
import type { CircleTableOptions, TableColumn } from './circle-table-types';
import { rowSummary, selectRows, tableRows } from './rows';

const options: CircleTableOptions = { joinKeys: ['host', 'container'], maxSkewSeconds: 30, jsonTimestampKey: 'observed' };
const columns: TableColumn[] = [
  { id: 'container', title: 'Container', source: 'label', key: 'container' },
  { id: 'host', title: 'Host', source: 'label', key: 'host' },
  { id: 'cpu', title: 'CPU', source: 'value', query: 1, format: { unit: 'percent' } },
  { id: 'update', title: 'Update', source: 'json', key: 'updatable', query: 2, summary: 'update', mappings: [
    { equals: true, text: 'Update available', state: 'warning' },
    { equals: false, text: 'No update reported', state: 'unknown' },
  ] },
];

function samples(query: number, inputs: Array<[Labels, number, number]>): PanelData['series'] {
  return seriesFrom({ series: inputs.map(([labels, time, value]) => ({ name: 'Prometheus', labels, values: [[time, value]] })) }, query, {});
}

const edge = { host: 'Edge', container: 'Prometheus' };
const nas = { host: 'NAS', container: 'Prometheus' };
const panel: PanelData = {
  series: [
    ...samples(0, [[edge, 100_000, 1], [nas, 100_000, 1], [{ container: 'Orphan' }, 100_000, 1]]),
    ...samples(1, [[edge, 100_000, 0], [nas, 100_000, 10], [nas, 99_000, 50]]),
  ],
  json: [{ query: 2, data: { data: [{ ...nas, updatable: true, observed: 100_000 }, { ...edge, updatable: false, observed: 60_000 }] } }],
  loading: false, errors: 0, partial: false, range: [0, 100_000],
};

describe('CircleTable', () => {
  it('joins time series and JSON by all keys, keeping incomplete IDs separate', () => {
    const { rows, unjoined, partial } = tableRows(panel, options, columns);
    expect(unjoined).toBe(1);
    expect(partial).toBe(true);
    expect(rows).toHaveLength(3);
    expect(rows.find(({ labels }) => labels.host === 'Edge')?.cells).toMatchObject({
      cpu: { raw: 0 }, update: { quality: 'stale' },
    });
    expect(rows.find(({ labels }) => labels.host === 'NAS')?.cells).toMatchObject({
      cpu: { raw: 10 }, update: { text: 'Update available', state: 'warning' },
    });
    expect(rowSummary(rows, columns)).toEqual({ errors: 0, updates: 1 });
  });

  it('treats equally recent duplicates as ambiguous and missing values as unavailable', () => {
    const mocked: PanelData = { ...panel, series: [...panel.series, ...samples(1, [[edge, 100_000, 30]])], json: [] };
    const { rows } = tableRows(mocked, options, columns);
    expect(rows.find(({ labels }) => labels.host === 'Edge')?.cells).toMatchObject({
      cpu: { quality: 'unknown' }, update: { quality: 'missing' },
    });
  });

  it('filters by host and search words, sorts numerically, and places missing values last', () => {
    const { rows } = tableRows(panel, options, columns);
    const sort = { column: 'cpu', direction: 'asc' } as const;
    expect(selectRows(rows, '', {}, sort).map(({ labels }) => labels.host)).toEqual(['Edge', 'NAS', undefined]);
    expect(selectRows(rows, '', {}, { ...sort, direction: 'desc' }).map(({ labels }) => labels.host)).toEqual(['NAS', 'Edge', undefined]);
    expect(selectRows(rows, 'prom NAS', { host: 'NAS' }, sort)).toHaveLength(1);
    expect(selectRows(rows, 'DNS', { host: 'NAS' }, sort)).toEqual([]);
  });
});
