import { formatValue, UNIT_CONFIG } from '@perses-dev/components';
import type { FormatOptions } from '@perses-dev/components';
import type { Series, TimeWindow } from './data';
import { isStale } from './data';
import type { Presentation, State } from './options';

export type Scalar = string | number | boolean;
export type Quality = 'missing' | 'stale' | 'unknown';

export interface Reading {
  text: string;
  raw?: Scalar;
  state?: State;
  quality?: Quality;
  time?: number;
}

export const stateLabels: Record<State, string> = {
  ok: 'OK',
  warning: 'Warning',
  critical: 'Critical',
  unknown: 'Unknown',
  noData: 'No data',
};

const qualityLabels: Record<Quality, string> = { missing: 'No data', stale: 'Stale data', unknown: 'Unknown' };

export const stateGlyphs: Record<State, string> = {
  ok: '✓',
  warning: '▲',
  critical: '✕',
  unknown: '?',
  noData: '–',
};

export function formatNumber(value: number, format?: FormatOptions): string {
  if (!Number.isFinite(value)) return '—';
  const decimalPlaces = format && 'decimalPlaces' in format ? format.decimalPlaces : undefined;
  const validFormat = format && Object.hasOwn(UNIT_CONFIG, format.unit ?? 'decimal') &&
    (decimalPlaces === undefined || (Number.isInteger(decimalPlaces) && decimalPlaces >= 0 && decimalPlaces <= 12));
  if (validFormat) {
    try {
      return formatValue(value, format.unit === undefined ? { ...format, unit: 'decimal' } : format);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return new Intl.NumberFormat(undefined, { maximumSignificantDigits: 8 }).format(value);
}

export function classify(value: Scalar, options: Presentation): { state?: State; text?: string } {
  const mapping = options.mappings?.find(({ equals }) => equals === value);
  if (mapping) return { state: mapping.state, text: mapping.text };
  let best: NonNullable<Presentation['thresholds']>[number] | undefined;
  if (typeof value === 'number') {
    for (const threshold of options.thresholds ?? []) {
      if (value >= threshold.value && (!best || threshold.value >= best.value)) best = threshold;
    }
  }
  return { state: best?.state };
}

export function missingReading(quality: Quality = 'missing', time?: number): Reading {
  return { text: qualityLabels[quality], state: quality === 'missing' ? 'noData' : 'unknown', quality, time };
}

export function reading(raw: Scalar | undefined, options: Presentation, time?: number): Reading {
  if (raw === undefined || (typeof raw === 'number' && !Number.isFinite(raw))) return missingReading('missing', time);
  const { text, state } = classify(raw, options);
  return { raw, state, time, text: text ?? (typeof raw === 'number' ? formatNumber(raw, options.format) : String(raw)) };
}

export function seriesReading(series: Series, options: Presentation, end?: number, label?: string): Reading {
  const time = series.lastValidTime;
  if (isStale(series, end, options.staleAfterSeconds)) return missingReading('stale', time);
  if (time === undefined) return missingReading();
  if (label !== undefined) {
    const value = Object.hasOwn(series.labels, label) ? series.labels[label] : undefined;
    return value ? reading(value, options, time) : missingReading('unknown', time);
  }
  const calculation = options.calculation ?? 'last-number';
  return reading(series.statistics[calculation], options, time);
}

const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

export function seriesColor(series: Series, color?: string): string {
  if (color && HEX_COLOR.test(color)) return color;
  let hash = 0;
  for (let index = 0; index < series.id.length; index++) hash = (Math.imul(31, hash) + series.id.charCodeAt(index)) | 0;
  return `var(--cp-series-${(hash >>> 0) % 8})`;
}

export function timeTicks(range: TimeWindow, count: number): number[] {
  return Array.from({ length: count }, (_, index) => range[0] + (range[1] - range[0]) * index / (count - 1));
}

export function unitKey(format?: FormatOptions): string {
  return JSON.stringify([format?.unit ?? 'decimal', format?.customLabel ?? '']);
}
