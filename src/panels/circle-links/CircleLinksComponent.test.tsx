import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CircleLinks } from './CircleLinks';
import { CircleLinksComponent } from './CircleLinksComponent';
import type { CircleLinksOptions } from './circle-links-types';

const groups = [
  { links: [{ name: 'Perses home', url: '/' }] },
  { title: 'Infrastructure', description: 'Network services', links: [
    { name: 'Gateway', url: 'https://gateway.example.org/', icon: 'router', description: 'Route traffic' },
    { name: 'Network dashboard', url: './network' },
  ] },
  { title: 'Empty group', links: [] },
  { title: 'Tools', links: [{ name: 'Git', url: 'https://git.example.org/', icon: 'git' }] },
] satisfies CircleLinksOptions['groups'];

describe('CircleLinks', () => {
  it.each(['grid', 'list'] as const)('renders %s with configured group and link order', (layout) => {
    render(<CircleLinksComponent spec={{ layout, groups, density: 'compact' }} queryResults={[]} />);
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Infrastructure', 'Tools']);
    expect(screen.getAllByRole('list')).toHaveLength(3);
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href')))
      .toEqual(['/', 'https://gateway.example.org/', './network', 'https://git.example.org/']);
    expect(screen.getByText('Network services')).toBeVisible();
    const gateway = screen.getByRole('link', { name: /^Gateway/ });
    expect(gateway.closest('ul')).toHaveAttribute('data-layout', layout);
    expect(gateway.closest('.cp-panel')).toHaveAttribute('data-density', 'compact');
    expect(within(gateway).getByText('Route traffic')).toBeVisible();
    expect(within(gateway).queryByText('(external link)') !== null).toBe(layout === 'list');
    expect(screen.getByRole('link', { name: 'Perses home' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('starts out query-free and shows a useful empty state', () => {
    expect(CircleLinks.hideQueryEditor).toBe(true);
    expect(CircleLinks.supportedQueryTypes).toEqual([]);
    const { rerender } = render(<CircleLinksComponent spec={CircleLinks.createInitialOptions()} queryResults={[]} />);
    expect(screen.getByText('No links configured')).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
    rerender(<CircleLinksComponent spec={{ groups: [{ title: 'Empty group', links: [] }] }} queryResults={[]} />);
    expect(screen.getByText('No links configured')).toBeVisible();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('inherits the tab option and supports explicit overrides in either direction', () => {
    const entries = [{ links: [
      { name: 'Inherit', url: '/default' },
      { name: 'Same tab', url: './same', openInNewTab: false },
      { name: 'New tab', url: '#new', openInNewTab: true },
    ] }];
    const { rerender } = render(<CircleLinksComponent spec={{ groups: entries }} queryResults={[]} />);
    const inherited = screen.getByRole('link', { name: 'Inherit' });
    expect(inherited.closest('ul')).toHaveAttribute('data-layout', 'grid');
    expect(inherited).not.toHaveAttribute('target');
    const explicitNewTab = screen.getByRole('link', { name: 'New tab (opens in a new tab)' });
    expect(explicitNewTab).toHaveAttribute('href', '#new');
    expect(explicitNewTab).toHaveAttribute('target', '_blank');
    expect(explicitNewTab).toHaveAttribute('rel', 'noopener noreferrer');
    rerender(<CircleLinksComponent spec={{ groups: entries, openInNewTab: true }} queryResults={[]} />);
    expect(inherited).toHaveAttribute('target', '_blank');
    expect(inherited).toHaveAttribute('rel', 'noopener noreferrer');
    const sameTab = screen.getByRole('link', { name: 'Same tab' });
    expect(sameTab).toHaveAttribute('href', './same');
    expect(sameTab).not.toHaveAttribute('target');
    expect(sameTab).not.toHaveAttribute('rel');
  });

  it('marks only cross-origin links in List and lets the marker be hidden', () => {
    const entries = [{ links: [
      { name: 'Same origin', url: `${window.location.origin}/projects` },
      { name: 'Different origin', url: 'https://gateway.example.org/' },
    ] }];
    const { rerender } = render(<CircleLinksComponent spec={{ layout: 'list', groups: entries }} queryResults={[]} />);
    expect(screen.getByRole('link', { name: 'Same origin' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Different origin (external link)' }).querySelector('.cp-links-external')).not.toBeNull();
    rerender(<CircleLinksComponent spec={{ layout: 'list', groups: entries, showExternalIcon: false }} queryResults={[]} />);
    expect(screen.queryByText('(external link)')).toBeNull();
  });

  it('displays unsafe destinations as noninteractive text', () => {
    const entries = [{ links: [{ name: '<img src="bad">', url: 'javascript:alert(1)' }] }];
    const { container } = render(<CircleLinksComponent spec={{ groups: entries }} queryResults={[]} />);
    expect(screen.getByText('<img src="bad">')).toBeVisible();
    expect(screen.getByText('Invalid URL')).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
