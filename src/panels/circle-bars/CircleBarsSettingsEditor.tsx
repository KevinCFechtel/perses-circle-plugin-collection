import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, FormGrid, NumberField, SelectField, updateOption } from '../../components/editors/Fields';
import { SeriesEditor } from '../../components/editors/SeriesEditor';
import type { CircleBarsOptions } from './circle-bars-types';

export function CircleBarsSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleBarsOptions>): ReactElement {
  return (
    <EditorFrame title="Ranking" readonly={isReadonly}>
      <FormGrid>
        <DensityField value={value} onChange={onChange} />
        <SelectField label="Order" value={value.sort} options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]}
          fallback="Descending" onChange={(next) => onChange(updateOption(value, 'sort', next))} />
        <NumberField label="Top N per unit" value={value.top} min={1} integer
          onChange={(next) => onChange(updateOption(value, 'top', next))} />
        <SelectField label="Scale" value={value.scale} fallback="Automatic" options={[
          { value: 'auto', label: 'Absolute values' }, { value: 'percent100', label: 'Percent 0–100' }, { value: 'percent1', label: 'Ratio 0–1' },
        ]} onChange={(next) => onChange(updateOption(value, 'scale', next))} />
        {(!value.scale || value.scale === 'auto') && (
          <NumberField label="Fixed maximum" value={value.max} accept={(next) => next > 0} hint="Blank: largest visible value."
            onChange={(next) => onChange(updateOption(value, 'max', next))} />
        )}
      </FormGrid>
      <SeriesEditor value={value} onChange={onChange} />
    </EditorFrame>
  );
}
