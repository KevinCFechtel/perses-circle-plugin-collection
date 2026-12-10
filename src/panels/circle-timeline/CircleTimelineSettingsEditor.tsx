import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, Flag, FormGrid, NumberField, SelectField, updateOption } from '../../components/editors/Fields';
import { stateChoices } from '../../components/editors/PresentationEditor';
import { SeriesEditor } from '../../components/editors/SeriesEditor';
import type { CircleTimelineOptions } from './circle-timeline-types';

export function CircleTimelineSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleTimelineOptions>): ReactElement {
  return (
    <EditorFrame title="Status history" readonly={isReadonly}>
      <FormGrid>
        <DensityField value={value} onChange={onChange} />
        <Flag label="Show status at the end of the range" value={value.showLast ?? true}
          onChange={(next) => onChange(updateOption(value, 'showLast', next))} />
        <Flag label="Show availability and coverage" value={value.showAvailability}
          onChange={(next) => onChange(updateOption(value, 'showAvailability', next))} />
        <Flag label="Show time labels" value={value.showX ?? true} onChange={(next) => onChange(updateOption(value, 'showX', next))} />
        <SelectField label="State for unmatched samples" value={value.baseState} options={stateChoices} fallback="Automatic"
          onChange={(next) => onChange(updateOption(value, 'baseState', next))} />
        <NumberField label="Evaluation step override (seconds)" value={value.sampleSeconds} accept={(next) => next > 0}
          hint="Blank: use the datasource query step." onChange={(next) => onChange(updateOption(value, 'sampleSeconds', next))} />
      </FormGrid>
      <small>Without mappings or thresholds, 1 means OK, 0 means Critical, and other values are Unknown.</small>
      <SeriesEditor value={value} onChange={onChange} numeric={false} />
    </EditorFrame>
  );
}
