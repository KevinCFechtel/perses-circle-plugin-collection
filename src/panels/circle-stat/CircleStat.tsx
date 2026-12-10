import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { CircleStatOptions, CircleStatProps } from './circle-stat-types';
import { CircleStatComponent } from './CircleStatComponent';
import { CircleStatSettingsEditor } from './CircleStatSettingsEditor';

export const CircleStat: PanelPlugin<CircleStatOptions, CircleStatProps> = {
  PanelComponent: CircleStatComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleStatSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery'],
  createInitialOptions: () => ({}),
};
