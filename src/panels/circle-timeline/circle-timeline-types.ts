import type { PanelProps } from '@perses-dev/plugin-system';
import type { BaseOptions, State } from '../../utils/options';

export interface CircleTimelineOptions extends BaseOptions {
  showLast?: boolean;
  showAvailability?: boolean;
  showX?: boolean;
  baseState?: State;
  sampleSeconds?: number;
}

export type CircleTimelineProps = PanelProps<CircleTimelineOptions>;
