import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { CircleTrendOptions, CircleTrendProps } from './circle-trend-types';
import { CircleTrendComponent } from './CircleTrendComponent';
import { CircleTrendSettingsEditor } from './CircleTrendSettingsEditor';

export const CircleTrend: PanelPlugin<CircleTrendOptions, CircleTrendProps> = {
  PanelComponent: CircleTrendComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleTrendSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery'],
  createInitialOptions: () => ({}),
};
