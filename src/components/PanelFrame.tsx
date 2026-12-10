import { useTheme } from '@emotion/react';
import type { Theme } from '@mui/material/styles';
import type { ReactElement, ReactNode } from 'react';
import type { PanelData } from '../hooks/usePanelData';
import type { Density } from '../utils/options';
import '../theme/panels.css';

interface Props {
  data: PanelData;
  hasContent: boolean;
  partial?: boolean;
  density?: Density;
  children?: ReactNode;
}

export function PanelFrame({ data, hasContent, partial, density = 'normal', children }: Props): ReactElement {
  const { palette } = useTheme() as Partial<Theme>;
  let message: string | undefined;
  if (data.errors && !hasContent) message = 'Query error';
  else if (data.loading && !hasContent) message = 'Loading…';
  else if (data.partial || partial || data.errors) message = 'Partial data';
  else if (!hasContent) message = 'No data';

  return (
    <div className="cp-panel" data-density={density} data-mode={palette?.mode} style={{ color: palette?.text.primary }}>
      {message && (
        <output className="cp-notice">
          {message}{data.errors > 0 && hasContent ? ` · ${data.errors} failed ${data.errors === 1 ? 'query' : 'queries'}` : ''}
        </output>
      )}
      {hasContent && children}
    </div>
  );
}
