import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CircleLinksSettingsEditor } from './CircleLinksSettingsEditor';
import type { CircleLinksOptions } from './circle-links-types';

function Editor({ initial = {}, onChange }: {
  initial?: CircleLinksOptions;
  onChange: (value: CircleLinksOptions) => void;
}): ReactElement {
  const [value, setValue] = useState(initial);
  return <CircleLinksSettingsEditor value={value} onChange={(next) => {
    setValue(next);
    onChange(next);
  }} />;
}

function edit(input: HTMLElement, value: string): void {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe('CircleLinks Settings', () => {
  it('creates and edits a launcher from empty options', () => {
    const onChange = vi.fn<(value: CircleLinksOptions) => void>();
    render(<Editor onChange={onChange} />);
    const layout = screen.getByRole('combobox', { name: 'Layout' });
    expect(layout).toHaveDisplayValue('Grid (default)');
    fireEvent.change(layout, { target: { value: 'list' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Density' }), { target: { value: 'compact' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Open links in a new tab by default' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show an icon for external links in List' }));

    fireEvent.click(screen.getByText('Groups (0)'));
    fireEvent.click(screen.getByRole('button', { name: 'Add group' }));
    const group = within(screen.getByRole('group', { name: 'Groups · 1' }));
    edit(group.getByRole('textbox', { name: 'Group title' }), 'Infrastructure');
    edit(group.getByRole('textbox', { name: 'Group description' }), 'Core services');
    fireEvent.click(group.getByText('Links (0)'));
    fireEvent.click(group.getByRole('button', { name: 'Add link' }));

    const link = within(group.getByRole('group', { name: 'Links · 1' }));
    edit(link.getByRole('textbox', { name: 'Name' }), 'Gateway');
    const url = link.getByRole('textbox', { name: /^URL/ });
    edit(url, 'https://gateway.example.org:9443/');
    edit(link.getByRole('textbox', { name: 'Description' }), 'Router admin');
    fireEvent.change(link.getByRole('combobox', { name: 'Icon' }), { target: { value: 'router' } });
    const openIn = link.getByRole('combobox', { name: 'Open in' });
    expect(openIn).toHaveDisplayValue('Use panel default');
    fireEvent.change(openIn, { target: { value: 'same-tab' } });
    expect(onChange).toHaveBeenLastCalledWith({
      layout: 'list', density: 'compact', openInNewTab: true, showExternalIcon: false,
      groups: [{ title: 'Infrastructure', description: 'Core services', links: [{
        name: 'Gateway', url: 'https://gateway.example.org:9443/', description: 'Router admin', icon: 'router', openInNewTab: false,
      }] }],
    });

    onChange.mockClear();
    edit(url, 'javascript:alert(1)');
    expect(url).toHaveAttribute('aria-invalid', 'true');
    expect(link.getByRole('alert')).toHaveTextContent('the previous setting was kept');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(openIn, { target: { value: 'new-tab' } });
    expect(onChange.mock.lastCall?.[0].groups?.[0]?.links[0]).toHaveProperty('openInNewTab', true);
    fireEvent.change(openIn, { target: { value: '' } });
    expect(onChange.mock.lastCall?.[0].groups?.[0]?.links[0]).not.toHaveProperty('openInNewTab');
  });

  it('moves and removes groups and links in the configured order', () => {
    const onChange = vi.fn<(value: CircleLinksOptions) => void>();
    const first = { title: 'First', links: [] };
    const second = { title: 'Second', links: [{ name: 'One', url: '/one' }, { name: 'Two', url: '/two' }] };
    render(<Editor initial={{ groups: [first, second] }} onChange={onChange} />);
    fireEvent.click(screen.getByText('Groups (2)'));
    fireEvent.click(screen.getByRole('button', { name: 'Move group up' }));
    expect(onChange).toHaveBeenLastCalledWith({ groups: [second, first] });

    const group = within(screen.getByRole('group', { name: 'Groups · 1' }));
    fireEvent.click(group.getByText('Links (2)'));
    fireEvent.click(group.getByRole('button', { name: 'Move link up' }));
    const movedLinks = second.links.toReversed();
    expect(onChange).toHaveBeenLastCalledWith({ groups: [{ ...second, links: movedLinks }, first] });

    const secondLink = within(group.getByRole('group', { name: 'Links · 2' }));
    fireEvent.click(secondLink.getByRole('button', { name: 'Remove link' }));
    expect(onChange).toHaveBeenLastCalledWith({ groups: [{ ...second, links: movedLinks.slice(0, 1) }, first] });
    fireEvent.click(group.getByRole('button', { name: 'Remove group' }));
    expect(onChange).toHaveBeenLastCalledWith({ groups: [first] });
    fireEvent.click(screen.getByRole('button', { name: 'Remove group' }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it('respects the Perses read-only editor state', () => {
    render(<CircleLinksSettingsEditor value={{}} onChange={vi.fn()} isReadonly />);
    expect(screen.getByRole('combobox', { name: 'Layout' })).toBeDisabled();
    fireEvent.click(screen.getByText('Groups (0)'));
    expect(screen.getByRole('button', { name: 'Add group' })).toBeDisabled();
  });
});
