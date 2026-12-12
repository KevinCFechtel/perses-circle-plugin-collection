import { useTheme } from '@emotion/react';
import type { Theme } from '@mui/material/styles';
import type { ReactElement, ReactNode } from 'react';
import type { PanelData } from '../hooks/usePanelData';
import type { Density } from '../utils/options';
import '../theme/panels.css';

interface Props {
  data?: Pick<PanelData, 'errors' | 'loading' | 'partial'>;
  hasContent: boolean;
  partial?: boolean;
  density?: Density;
  emptyMessage?: string;
  children?: ReactNode;
}

export function PanelFrame({ data, hasContent, partial, density = 'normal', emptyMessage = 'No data', children }: Props): ReactElement {
  const { palette } = useTheme() as Partial<Theme>;
  const { errors = 0, loading, partial: partialData } = data ?? {};
  let message: string | undefined;
  if (errors && !hasContent) message = 'Query error';
  else if (loading && !hasContent) message = 'Loading…';
  else if (partialData || partial || errors) message = 'Partial data';
  else if (!hasContent) message = emptyMessage;

  return (
    <div className="cp-panel" data-density={density} data-mode={palette?.mode} style={{ color: palette?.text.primary }}>
      {message && (
        <output className="cp-notice">
          {message}{errors > 0 && hasContent ? ` · ${errors} failed ${errors === 1 ? 'query' : 'queries'}` : ''}
        </output>
      )}
      {hasContent && children}
    </div>
  );
}
