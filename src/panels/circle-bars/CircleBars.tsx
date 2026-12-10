import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { CircleBarsOptions, CircleBarsProps } from './circle-bars-types';
import { CircleBarsComponent } from './CircleBarsComponent';
import { CircleBarsSettingsEditor } from './CircleBarsSettingsEditor';

export const CircleBars: PanelPlugin<CircleBarsOptions, CircleBarsProps> = {
  PanelComponent: CircleBarsComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleBarsSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery'],
  createInitialOptions: () => ({}),
};
