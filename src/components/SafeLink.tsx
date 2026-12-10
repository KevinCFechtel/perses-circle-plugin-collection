import type { ReactElement, ReactNode } from 'react';

export function SafeLink({ href, children }: { href?: string; children: ReactNode }): ReactElement {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <span>{children}</span>
  );
}
