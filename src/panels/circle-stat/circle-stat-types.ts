import type { PanelProps } from '@perses-dev/plugin-system';
import type { BaseOptions, SeriesRule } from '../../utils/options';

export const statIcons = ['host', 'network', 'disk', 'clock', 'chip', 'info'] as const;

export interface StatItem extends SeriesRule {
  valueLabel?: string;
  icon?: (typeof statIcons)[number];
  group?: string;
  header?: boolean;
  sparkline?: boolean;
  progressMax?: number;
  link?: string;
}

export interface CircleStatOptions extends BaseOptions {
  layout?: 'single' | 'horizontal' | 'vertical' | 'grid' | 'key-value' | 'grouped';
  columns?: number;
  items?: StatItem[];
}

export type CircleStatProps = PanelProps<CircleStatOptions>;
