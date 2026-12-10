import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, Flag, FormGrid, ListEditor, NumberField, SelectField, TextField, updateOption } from '../../components/editors/Fields';
import { PresentationEditor, QuerySelector, SeriesFields } from '../../components/editors/PresentationEditor';
import { SeriesEditor } from '../../components/editors/SeriesEditor';
import { validLinkTemplate } from '../../utils/options';
import type { CircleStatOptions, StatItem } from './circle-stat-types';
import { statIcons } from './circle-stat-types';

export function CircleStatSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleStatOptions>): ReactElement {
  return (
    <EditorFrame title="Stat layout" readonly={isReadonly}>
      <FormGrid>
        <DensityField value={value} onChange={onChange} />
        <SelectField label="Layout" value={value.layout} options={['single', 'horizontal', 'vertical', 'grid', 'key-value', 'grouped']}
          fallback="Responsive grid" onChange={(next) => onChange(updateOption(value, 'layout', next))} />
        <NumberField label="Grid columns" min={1} max={8} integer value={value.columns}
          hint="Blank: automatic. Narrow cards can use fewer columns."
          onChange={(next) => onChange(updateOption(value, 'columns', next))} />
      </FormGrid>
      <small>With no entries configured, one metric is shown for each series.</small>
      <ListEditor<StatItem> label="Metrics" items={value.items} add={() => ({ query: 0 })} reorder
        onChange={(next) => onChange(updateOption(value, 'items', next))}>
        {(item, update) => (
          <>
            <QuerySelector value={item} onChange={update} />
            <SeriesFields value={item} onChange={update} />
            <FormGrid>
              <TextField label="Use label as the value" value={item.valueLabel} hint="Example: version, hostname, public_ip."
                onChange={(next) => update(updateOption(item, 'valueLabel', next))} />
              <SelectField label="Icon" value={item.icon} options={statIcons} fallback="None"
                onChange={(next) => update(updateOption(item, 'icon', next))} />
              <TextField label="Group title" value={item.group} hint="Only used in grouped layout."
                onChange={(next) => update(updateOption(item, 'group', next))} />
              <TextField label="Link" value={item.link} hint="Root-relative or HTTP(S); use {{label}} in a path or query parameter."
                validate={validLinkTemplate} onChange={(next) => update(updateOption(item, 'link', next))} />
              <NumberField label="Progress maximum" value={item.progressMax} accept={(next) => next > 0}
                hint="Raw value for a full bar. Blank: no bar." onChange={(next) => update(updateOption(item, 'progressMax', next))} />
              <Flag label="Show in panel header area" value={item.header} onChange={(next) => update({ ...item, header: next })} />
              <Flag label="Show sparkline" value={item.sparkline} onChange={(next) => update({ ...item, sparkline: next })} />
            </FormGrid>
            <PresentationEditor value={item} onChange={update} numeric={!item.valueLabel} />
          </>
        )}
      </ListEditor>
      <SeriesEditor value={value} onChange={onChange} />
    </EditorFrame>
  );
}
