import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { CircleTimelineOptions, CircleTimelineProps } from './circle-timeline-types';
import { CircleTimelineComponent } from './CircleTimelineComponent';
import { CircleTimelineSettingsEditor } from './CircleTimelineSettingsEditor';

export const CircleTimeline: PanelPlugin<CircleTimelineOptions, CircleTimelineProps> = {
  PanelComponent: CircleTimelineComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleTimelineSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery'],
  createInitialOptions: () => ({}),
};
