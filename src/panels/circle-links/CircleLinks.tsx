import type { PanelPlugin } from '@perses-dev/plugin-system';
import type { CircleLinksOptions, CircleLinksProps } from './circle-links-types';
import { CircleLinksComponent } from './CircleLinksComponent';
import { CircleLinksSettingsEditor } from './CircleLinksSettingsEditor';

export const CircleLinks: PanelPlugin<CircleLinksOptions, CircleLinksProps> = {
  PanelComponent: CircleLinksComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: CircleLinksSettingsEditor }],
  hideQueryEditor: true,
  supportedQueryTypes: [],
  createInitialOptions: () => ({}),
};
