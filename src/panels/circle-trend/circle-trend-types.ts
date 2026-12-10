import type { PanelProps } from '@perses-dev/plugin-system';
import type { BaseOptions, ScaleOptions } from '../../utils/options';

export interface CircleTrendOptions extends BaseOptions, ScaleOptions {
  mode?: 'combined' | 'separate' | 'series-list';
  style?: 'line' | 'area' | 'sparkline';
  showX?: boolean;
  showY?: boolean;
  showStats?: boolean;
  showThresholds?: boolean;
  sharedScale?: boolean;
  connectGaps?: boolean;
}

export type CircleTrendProps = PanelProps<CircleTrendOptions>;
