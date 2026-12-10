import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { CircleTableOptions, CircleTableProps } from './circle-table-types';
import { CircleTableComponent } from './CircleTableComponent';
import { CircleTableSettingsEditor } from './CircleTableSettingsEditor';

export const CircleTable: PanelPlugin<CircleTableOptions, CircleTableProps> = {
  PanelComponent: CircleTableComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleTableSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery', 'JsonQuery'],
  createInitialOptions: () => ({}),
};
