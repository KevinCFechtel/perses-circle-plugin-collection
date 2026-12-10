import type { FormatOptions } from '@perses-dev/components';
import type { Labels } from '@perses-dev/spec';

export const states = ['ok', 'warning', 'critical', 'unknown', 'noData'] as const;
export type State = (typeof states)[number];
export const calculations = ['last', 'last-number', 'min', 'max', 'mean', 'sum'] as const;
export type Calculation = (typeof calculations)[number];
export type Density = 'normal' | 'compact';

export interface Mapping {
  equals: number | string | boolean;
  text?: string;
  state?: State;
}

export interface Threshold {
  value: number;
  state: State;
}

export interface Presentation {
  format?: FormatOptions;
  calculation?: Calculation;
  mappings?: Mapping[];
  thresholds?: Threshold[];
  staleAfterSeconds?: number;
}

export interface LabelMatch {
  label: string;
  value: string;
}

export interface SeriesOptions extends Presentation {
  name?: string;
  color?: string;
}

export interface SeriesRule extends SeriesOptions {
  query: number;
  match?: LabelMatch[];
}

export interface BaseOptions extends SeriesOptions {
  density?: Density;
  series?: SeriesRule[];
}

export interface ScaleOptions {
  min?: number;
  max?: number;
}

export function labelValue(labels: Labels, key: string): string | undefined {
  return Object.hasOwn(labels, key) ? labels[key] : undefined;
}

export function matches(labels: Labels, conditions?: LabelMatch[]): boolean {
  return conditions?.every(({ label, value }) => labelValue(labels, label) === value) ?? true;
}

export function seriesOptions(options: BaseOptions, query: number, labels: Labels): SeriesOptions {
  const rules = options.series?.filter((rule) => rule.query === query && matches(labels, rule.match)) ?? [];
  return Object.assign(
    {},
    options,
    ...rules.filter((rule) => !rule.match?.length),
    ...rules.filter((rule) => rule.match?.length),
  );
}

export function nameTemplate(template: string | undefined, labels: Labels, fallback: string): string {
  const result = template?.replace(/\{\{\s*([\w.:-]+)\s*\}\}/g, (_match, key: string) => labelValue(labels, key) ?? '')?.trim();
  return result || fallback;
}

export function safeLink(input?: string): string | undefined {
  if (!input || /[\p{Cc}\s\\]/u.test(input)) return undefined;
  if (input.startsWith('/') && !input.startsWith('//')) return input;
  if (!/^https?:\/\//i.test(input)) return undefined;
  try {
    const url = new URL(input);
    if (!url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

export function linkTemplate(template: string | undefined, labels: Labels): string | undefined {
  if (!template || !validLinkTemplate(template)) return undefined;
  let missing = false;
  const url = template.replace(/\{\{\s*([\w.:-]+)\s*\}\}/g, (_match, key: string) => {
    const value = labelValue(labels, key);
    if (value === undefined) missing = true;
    return encodeURIComponent((value ?? '').toWellFormed());
  });
  return missing ? undefined : safeLink(url);
}

export function validLinkTemplate(template: string): boolean {
  // Keep the destination origin independent of query data. Substitutions are path/query/fragment components.
  const authority = template.match(/^https?:\/\/([^/?#]*)/i)?.[1];
  if (authority?.includes('{')) return false;
  const expanded = template.replace(/\{\{[\w.:-]+\}\}/g, 'label');
  return !/[{}]/.test(expanded) && safeLink(expanded) !== undefined && safeLink(template) !== undefined;
}
