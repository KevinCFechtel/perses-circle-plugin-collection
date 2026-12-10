import type { PanelProps } from '@perses-dev/plugin-system';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CircleBarsComponent, CircleBarsSettingsEditor } from '../panels/circle-bars';
import { CircleStatComponent, CircleStatSettingsEditor } from '../panels/circle-stat';
import { CircleTableComponent, CircleTableSettingsEditor } from '../panels/circle-table';
import { CircleTimelineComponent, CircleTimelineSettingsEditor } from '../panels/circle-timeline';
import { CircleTrendComponent, CircleTrendSettingsEditor } from '../panels/circle-trend';
import type { BaseOptions } from '../utils/options';

const panels = [
  { name: 'CircleBars', Panel: CircleBarsComponent, Editor: CircleBarsSettingsEditor },
  { name: 'CircleStat', Panel: CircleStatComponent, Editor: CircleStatSettingsEditor },
  { name: 'CircleTable', Panel: CircleTableComponent, Editor: CircleTableSettingsEditor },
  { name: 'CircleTimeline', Panel: CircleTimelineComponent, Editor: CircleTimelineSettingsEditor },
  { name: 'CircleTrend', Panel: CircleTrendComponent, Editor: CircleTrendSettingsEditor },
];

const queryResults: PanelProps<BaseOptions>['queryResults'] = [
  {
    definition: {
      kind: 'TimeSeriesQuery',
      spec: { plugin: { kind: 'PrometheusTimeSeriesQuery', spec: { query: 'vector(1)' } } },
    },
    data: {
      series: [{ name: 'Router status', values: [[0, 1], [1000, 1]] }],
      stepMs: 1000,
    },
  },
];

describe.each(panels)('$name density', ({ Panel, Editor }) => {
  it('uses the normal layout for existing specs and retains the same content in compact mode', () => {
    const { container, rerender } = render(<Panel spec={{}} queryResults={queryResults} />);
    const frame = container.firstElementChild;
    expect(frame).toHaveAttribute('data-density', 'normal');
    expect(frame).toHaveTextContent('Router status');
    const defaultContent = frame?.textContent;

    rerender(<Panel spec={{ density: 'normal' }} queryResults={queryResults} />);
    expect(frame).toHaveAttribute('data-density', 'normal');
    expect(frame?.textContent).toBe(defaultContent);

    rerender(<Panel spec={{ density: 'compact' }} queryResults={queryResults} />);
    expect(frame).toHaveAttribute('data-density', 'compact');
    expect(frame?.textContent).toBe(defaultContent);
  });

  it('changes only the panel-level density in Settings', () => {
    const value = { series: [{ query: 0, name: 'Existing series override' }] };
    const onChange = vi.fn<(next: BaseOptions) => void>();
    const { rerender } = render(<Editor value={value} onChange={onChange} />);
    const select = screen.getByRole('combobox', { name: 'Density' });
    expect(select).toHaveDisplayValue('Normal (default)');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(select, { target: { value: 'compact' } });
    expect(onChange).toHaveBeenLastCalledWith({ ...value, density: 'compact' });

    rerender(<Editor value={{ ...value, density: 'compact' }} onChange={onChange} />);
    expect(select).toHaveDisplayValue('Compact');
    fireEvent.change(select, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(value);
  });
});
