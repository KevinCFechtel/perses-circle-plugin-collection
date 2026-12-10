import type { PanelProps } from '@perses-dev/plugin-system';
import type { BaseOptions } from '../../utils/options';

export interface CircleBarsOptions extends BaseOptions {
  sort?: 'asc' | 'desc';
  top?: number;
  scale?: 'auto' | 'percent100' | 'percent1';
  max?: number;
}

export type CircleBarsProps = PanelProps<CircleBarsOptions>;
