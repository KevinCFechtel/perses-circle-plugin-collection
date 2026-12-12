import type { PanelProps } from '@perses-dev/plugin-system';
import type { Density } from '../../utils/options';
import type { LinkIcon } from './icons';

export interface CircleLink {
  name: string;
  url: string;
  icon?: LinkIcon;
  description?: string;
  openInNewTab?: boolean;
}

export interface LinkGroup {
  title?: string;
  description?: string;
  links: CircleLink[];
}

export interface CircleLinksOptions {
  layout?: 'grid' | 'list';
  density?: Density;
  openInNewTab?: boolean;
  showExternalIcon?: boolean;
  groups?: LinkGroup[];
}

export type CircleLinksProps = PanelProps<CircleLinksOptions>;
