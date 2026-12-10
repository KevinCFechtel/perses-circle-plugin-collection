import type { PanelProps } from '@perses-dev/plugin-system';
import type { BaseOptions, Presentation } from '../../utils/options';

export interface TableColumn extends Presentation {
  id: string;
  title: string;
  source: 'name' | 'label' | 'value' | 'json';
  key?: string;
  query?: number;
  filter?: boolean;
  summary?: 'health' | 'update';
}

export interface TableSort {
  column: string;
  direction: 'asc' | 'desc';
}

export interface CircleTableOptions extends BaseOptions {
  joinKeys?: string[];
  columns?: TableColumn[];
  sort?: TableSort;
  search?: boolean;
  summary?: boolean;
  link?: string;
  maxSkewSeconds?: number;
  jsonRowsKey?: string;
  jsonTimestampKey?: string;
}

export type CircleTableProps = PanelProps<CircleTableOptions>;
