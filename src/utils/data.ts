import { getCalculations } from '@perses-dev/plugin-system';
import type { QueryData, DataQueriesContextType } from '@perses-dev/plugin-system';
import type { JsonData, Labels, TimeSeriesData, TimeSeriesValueTuple } from '@perses-dev/spec';
import type { BaseOptions, Calculation, SeriesOptions } from './options';
import { calculations, nameTemplate, seriesOptions } from './options';

export type TimeWindow = readonly [start: number, end: number];
export type Sample = TimeSeriesValueTuple;

export interface Series {
  id: string;
  query: number;
  labels: Labels;
  name: string;
  fallbackName: string;
  samples: Sample[];
  step?: number;
  end?: number;
  options: SeriesOptions;
  lastValidTime?: number;
  statistics: Record<Calculation, number | undefined>;
}

/** The SDK groups results by kind, and PanelProps removes failed/pending results. */
export function orderedQueries(ctx: DataQueriesContextType): Array<QueryData | undefined> {
  const indices = new Map(ctx.queryDefinitions.map((definition, index) => [definition, index]));
  const ordered: Array<QueryData | undefined> = Array.from({ length: ctx.queryDefinitions.length });
  for (const result of ctx.queryResults) {
    const index = indices.get(result.definition);
    if (index !== undefined) ordered[index] = result;
  }
  return ordered;
}

export function normalizeSamples(samples: Sample[]): Sample[] {
  const result: Sample[] = [];
  let unordered = false;
  let previous = -Infinity;
  for (const [time, value] of samples) {
    if (!Number.isFinite(time)) continue;
    if (time <= previous) unordered = true;
    previous = time;
    result.push([time, Number.isFinite(value) ? value : null]);
  }
  if (!unordered) return result;
  // Preserve the last observation when a datasource repeats a timestamp.
  return [...new Map(result).entries()].toSorted(([left], [right]) => left - right);
}

const labelSignature = (labels: Labels): string =>
  JSON.stringify(Object.keys(labels).toSorted().map((key) => [key, labels[key]]));

export function seriesFrom(data: TimeSeriesData, query: number, options: BaseOptions): Series[] {
  const seen = new Map<string, number>();
  const series = data.series.map((source) => {
    const labels = source.labels ?? {};
    const signature = Object.keys(labels).length ? labelSignature(labels) : JSON.stringify(source.name);
    const occurrence = seen.get(signature) ?? 0;
    seen.set(signature, occurrence + 1);
    const samples = normalizeSamples(source.values);
    const settings = seriesOptions(options, query, labels);
    const values = getCalculations(samples, [...calculations]);
    const statistics = Object.fromEntries(
      calculations.map((calculation) => [
        calculation,
        Number.isFinite(values[calculation]) ? values[calculation] : undefined,
      ]),
    ) as Series['statistics'];
    const fallbackName = source.formattedName || source.name || `Query ${query + 1}`;
    return {
      id: `${query}:${signature}:${occurrence}`,
      name: nameTemplate(settings.name, labels, fallbackName),
      fallbackName,
      query,
      labels,
      samples,
      options: settings,
      step: data.stepMs && data.stepMs > 0 && Number.isFinite(data.stepMs) ? data.stepMs : undefined,
      end: data.timeRange?.end.getTime(),
      lastValidTime: samples.findLast(([, value]) => value !== null)?.[0],
      statistics,
    };
  });
  return series.toSorted((left, right) => compareIdentity(left.id, right.id));
}

export function compareIdentity(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function isSeriesData(data: unknown): data is TimeSeriesData {
  return !!data && typeof data === 'object' && 'series' in data && Array.isArray(data.series);
}

export function isJsonData(data: unknown): data is JsonData {
  return !!data && typeof data === 'object' && Object.hasOwn(data, 'data');
}

export function isStale(series: Series, windowEnd?: number, staleAfterSeconds?: number): boolean {
  if (series.lastValidTime === undefined) return false;
  const target = windowEnd ?? series.end;
  const queryEnd = series.end;
  // Prometheus aligns range queries down to the grid by at most one step.
  const alignedEnd =
    target !== undefined && queryEnd !== undefined && series.step &&
    target >= queryEnd && target - queryEnd <= series.step
      ? queryEnd
      : target;
  const tolerance = staleAfterSeconds === undefined ? (series.step ?? Infinity) * 1.5 : staleAfterSeconds * 1000;
  return alignedEnd !== undefined && alignedEnd - series.lastValidTime > tolerance;
}

export function windowFor(series: Series[], selected?: TimeWindow): TimeWindow {
  if (selected && selected[0] < selected[1]) return selected;
  let start = Infinity;
  let end = -Infinity;
  for (const item of series) {
    const first = item.samples[0]?.[0];
    const last = item.samples.at(-1)?.[0];
    if (first !== undefined) start = Math.min(start, first);
    if (last !== undefined) end = Math.max(end, last);
  }
  if (!Number.isFinite(start)) return [0, 1];
  if (start === end) return [start - 1, end + 1];
  return [start, end];
}
