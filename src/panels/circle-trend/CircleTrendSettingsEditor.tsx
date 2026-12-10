import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, Flag, FormGrid, NumberField, SelectField, updateOption } from '../../components/editors/Fields';
import { SeriesEditor } from '../../components/editors/SeriesEditor';
import type { CircleTrendOptions } from './circle-trend-types';

export function CircleTrendSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleTrendOptions>): ReactElement {
  const set = <K extends keyof CircleTrendOptions>(key: K, next: CircleTrendOptions[K]): void => onChange(updateOption(value, key, next));
  return (
    <EditorFrame title="Trend appearance" readonly={isReadonly}>
      <FormGrid>
        <DensityField value={value} onChange={onChange} />
        <SelectField label="Layout" value={value.mode} options={['combined', 'separate', 'series-list']}
          fallback="Combined" onChange={(next) => set('mode', next)} />
        <SelectField label="Drawing style" value={value.style} options={['line', 'area', 'sparkline']}
          fallback="Line" onChange={(next) => set('style', next)} />
        <NumberField label="Y minimum" value={value.min} onChange={(next) => set('min', next)}
          accept={(next) => value.max === undefined || next < value.max} hint="Blank: automatic. Must be less than the maximum." />
        <NumberField label="Y maximum" value={value.max} onChange={(next) => set('max', next)}
          accept={(next) => value.min === undefined || next > value.min} hint="Blank: automatic. Must be greater than the minimum." />
        <Flag label="Show time labels" value={value.showX} onChange={(next) => set('showX', next)} />
        <Flag label="Show Y limits" value={value.showY} onChange={(next) => set('showY', next)} />
        <Flag label="Show min, max and average" value={value.showStats} onChange={(next) => set('showStats', next)} />
        <Flag label="Draw threshold lines" value={value.showThresholds} onChange={(next) => set('showThresholds', next)} />
        <Flag label="Share scale within the same unit" value={value.sharedScale} onChange={(next) => set('sharedScale', next)} />
        <Flag label="Connect across missing samples" value={value.connectGaps} onChange={(next) => set('connectGaps', next)} />
      </FormGrid>
      <small>Combined plots group series by unit. Axes and limits operate on raw query values.</small>
      <SeriesEditor value={value} onChange={onChange} reduce={false} />
    </EditorFrame>
  );
}
