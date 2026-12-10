import type { Labels } from '@perses-dev/spec';
import type { PanelData } from '../../hooks/usePanelData';
import type { Series } from '../../utils/data';
import { compareIdentity } from '../../utils/data';
import type { Reading, Scalar } from '../../utils/display';
import { missingReading, reading, seriesReading } from '../../utils/display';
import type { CircleTableOptions, TableColumn, TableSort } from './circle-table-types';

type JsonRecord = Record<string, unknown>;

interface Source {
  id: string;
  query: number;
  name: string;
  labels: Labels;
  series?: Series;
  record?: JsonRecord;
  time?: number;
}

export interface TableRow {
  id: string;
  labels: Labels;
  cells: Record<string, Reading>;
}

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function property(value: JsonRecord, key?: string): unknown {
  return key && Object.hasOwn(value, key) ? value[key] : undefined;
}

function scalar(value: unknown): Scalar | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'boolean' || (typeof value === 'string' && value.trim())) return value;
}

function timestamp(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/i.test(value)) return;
  const parsed = Date.parse(value);
  if (Number.isFinite(parsed)) return parsed;
}

function sourcesFor(data: PanelData, spec: CircleTableOptions): Source[] {
  const sources: Source[] = data.series.map((series) => ({
    id: `series:${series.id}`, query: series.query, labels: series.labels,
    name: series.name, time: series.samples.at(-1)?.[0], series,
  }));
  for (const { query, data: result } of data.json) {
    const root = result.data;
    const records = spec.jsonRowsKey && isRecord(root) ? property(root, spec.jsonRowsKey) : root;
    const rows = Array.isArray(records) ? records : [records];
    rows.forEach((record, index) => {
      if (!isRecord(record)) return;
      const labels = Object.fromEntries(Object.entries(record).flatMap(([key, value]) => {
        const field = scalar(value);
        return field === undefined ? [] : [[key, String(field)]];
      }));
      sources.push({
        id: `json:${query}:${index}`, name: `JSON row ${index + 1}`, query, record, labels,
        time: timestamp(property(record, spec.jsonTimestampKey)),
      });
    });
  }
  return sources;
}

function joinIdentity(keys: string[], source: Source): string | undefined {
  const parts = keys.map((key) => property(source.labels, key));
  if (parts.every((value) => typeof value === 'string' && value.trim())) return `join:${JSON.stringify(parts)}`;
}

function resolve(sources: Source[]): Source | undefined {
  if (sources.length <= 1) return sources[0];
  if (sources.some(({ time }) => time === undefined)) return;
  let latest: Source | undefined;
  let newest = -Infinity;
  for (const candidate of sources) {
    const time = candidate.time ?? -Infinity;
    if (time === newest) latest = undefined;
    if (time > newest) {
      newest = time;
      latest = candidate;
    }
  }
  return latest;
}

function cellValue(
  column: TableColumn, sources: Source[], labels: Labels, newest: number | undefined,
  end: number | undefined, skew: number | undefined,
): Reading {
  const candidates = sources.filter(({ query, series, record }) => {
    if (column.query !== undefined && query !== column.query) return false;
    if (column.source === 'value') return !!series;
    if (column.source === 'json') return !!record;
    return true;
  });
  if (column.source === 'label' && column.query === undefined) {
    const value = scalar(property(labels, column.key));
    const hadLabel = candidates.some((candidate) => property(candidate.labels, column.key) !== undefined);
    if (value === undefined && hadLabel) return missingReading('unknown');
    return reading(value, column);
  }
  const chosen = column.source === 'name' && column.query === undefined
    ? candidates.toSorted((a, b) => a.query - b.query || compareIdentity(a.id, b.id))[0]
    : resolve(candidates);
  if (!chosen) return missingReading(candidates.length ? 'unknown' : 'missing');
  if (column.source === 'name') return reading(chosen.name, column);
  const { time } = chosen;
  if (time !== undefined && skew !== undefined && newest !== undefined && newest - time > skew * 1000) {
    return missingReading('stale', time);
  }
  if (column.source === 'json') {
    if (time !== undefined && end !== undefined) {
      if (time > end) return missingReading('unknown', time);
      if (column.staleAfterSeconds !== undefined && end - time > column.staleAfterSeconds * 1000) {
        return missingReading('stale', time);
      }
    }
    return reading(scalar(property(chosen.record ?? {}, column.key)), column, time);
  }
  if (chosen.series) {
    return seriesReading(
      chosen.series, { ...chosen.series.options, ...column }, end,
      column.source === 'label' ? column.key : undefined,
    );
  }
  return reading(scalar(property(chosen.labels, column.key)), column, time);
}

export function tableRows(data: PanelData, spec: CircleTableOptions, columns: TableColumn[]): {
  rows: TableRow[];
  unjoined: number;
  partial: boolean;
} {
  const groups = new Map<string, Source[]>();
  const keys = spec.joinKeys ?? [];
  let unjoined = 0;
  for (const source of sourcesFor(data, spec)) {
    const joined = keys.length ? joinIdentity(keys, source) : undefined;
    if (keys.length && !joined) unjoined++;
    const id = joined ?? source.id;
    const group = groups.get(id);
    if (group) group.push(source);
    else groups.set(id, [source]);
  }
  let partial = unjoined > 0;
  const rows = [...groups.entries()].map(([id, sources]) => {
    const labels = new Map<string, string | undefined>();
    let newest: number | undefined;
    for (const source of sources) {
      for (const [key, value] of Object.entries(source.labels)) {
        if (!labels.has(key)) labels.set(key, value);
        else if (labels.get(key) !== value) labels.set(key, undefined);
      }
      if (source.time !== undefined) newest = Math.max(source.time, newest ?? -Infinity);
    }
    const common = Object.fromEntries([...labels].filter((entry): entry is [string, string] => entry[1] !== undefined));
    const cells = Object.fromEntries(columns.map((column) => {
      const cell = cellValue(column, sources, common, newest, data.range?.[1], spec.maxSkewSeconds);
      if (cell.quality) partial = true;
      return [column.id, cell];
    }));
    return { id, labels: common, cells };
  });
  return { rows, unjoined, partial };
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function selectRows(rows: TableRow[], search: string, filters: Record<string, string>, sort: TableSort): TableRow[] {
  const words = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const active = Object.entries(filters).filter(([, value]) => value !== '');
  return rows.filter(({ cells, labels }) => {
    if (!active.every(([key, value]) => Object.hasOwn(cells, key) && cells[key]?.text === value)) return false;
    if (!words.length) return true;
    const haystack = [...Object.values(cells).map(({ text }) => text), ...Object.values(labels)].join(' ').toLocaleLowerCase();
    return words.every((word) => haystack.includes(word));
  }).toSorted((a, b) => {
    const left = property(a.cells, sort.column) as Reading | undefined;
    const right = property(b.cells, sort.column) as Reading | undefined;
    const aMissing = !left || !!left.quality;
    const bMissing = !right || !!right.quality;
    if (aMissing !== bMissing) return aMissing ? 1 : -1;
    if (left && right && !aMissing) {
      const comparison = typeof left.raw === 'number' && typeof right.raw === 'number'
        ? left.raw - right.raw
        : collator.compare(left.text, right.text);
      if (comparison) return sort.direction === 'asc' ? comparison : -comparison;
    }
    return compareIdentity(a.id, b.id);
  });
}

export function rowSummary(rows: TableRow[], columns: TableColumn[]): { errors: number; updates: number } {
  const health = columns.filter(({ summary }) => summary === 'health');
  const update = columns.filter(({ summary }) => summary === 'update');
  return {
    errors: rows.filter(({ cells }) => health.some(({ id }) => cells[id]?.state === 'critical')).length,
    updates: rows.filter(({ cells }) => update.some(({ id }) => cells[id]?.state === 'warning')).length,
  };
}
