import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, Flag, FormGrid, ListEditor, NumberField, SelectField, TextField, updateOption } from '../../components/editors/Fields';
import { idPattern, PresentationEditor } from '../../components/editors/PresentationEditor';
import { SeriesEditor } from '../../components/editors/SeriesEditor';
import { validLinkTemplate } from '../../utils/options';
import type { CircleTableOptions, TableColumn } from './circle-table-types';

export function CircleTableSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleTableOptions>): ReactElement {
  const ids = value.columns?.map(({ id, title }) => ({ value: id, label: title })) ?? [
    { value: 'name', label: 'Series' }, { value: 'value', label: 'Value' },
  ];
  return (
    <EditorFrame title="Table options" readonly={isReadonly}>
      <FormGrid>
        <DensityField value={value} onChange={onChange} />
        <TextField label="Join keys, separated by commas" value={value.joinKeys?.join(', ')}
          hint="Example: system, container. All keys must be present."
          validate={(next) => {
            const keys = next.split(',').map((key) => key.trim());
            return keys.every(Boolean) && keys.length === new Set(keys).size;
          }}
          onChange={(next) => onChange(updateOption(value, 'joinKeys', next?.split(',').map((key) => key.trim())))} />
        <TextField label="Detail link on the first column" value={value.link} validate={validLinkTemplate}
          hint="Example: /projects/demo/dashboards/detail?host={{system}}"
          onChange={(next) => onChange(updateOption(value, 'link', next))} />
        <NumberField label="Maximum timestamp skew (seconds)" value={value.maxSkewSeconds} min={0}
          hint="Blank: do not compare timestamps across queries."
          onChange={(next) => onChange(updateOption(value, 'maxSkewSeconds', next))} />
        <Flag label="Show search" value={value.search ?? true} onChange={(next) => onChange({ ...value, search: next })} />
        <Flag label="Show summary" value={value.summary} onChange={(next) => onChange({ ...value, summary: next })} />
        <SelectField label="Default sort column" value={value.sort?.column} options={ids} fallback="First column"
          onChange={(next) => onChange(updateOption(value, 'sort', next ? { column: next, direction: value.sort?.direction ?? 'asc' } : undefined))} />
        {value.sort && <SelectField label="Default sort direction" value={value.sort.direction} options={['asc', 'desc']}
          onChange={(next) => onChange(updateOption(value, 'sort', value.sort && { ...value.sort, direction: next ?? 'asc' }))} />}
      </FormGrid>
      <details>
        <summary>JSON query settings</summary>
        <FormGrid>
          <TextField label="Rows property" value={value.jsonRowsKey} hint="A top-level array property. Blank: use response root."
            onChange={(next) => onChange(updateOption(value, 'jsonRowsKey', next))} />
          <TextField label="Observation timestamp property" value={value.jsonTimestampKey} hint="Unix milliseconds or ISO 8601 with timezone."
            onChange={(next) => onChange(updateOption(value, 'jsonTimestampKey', next))} />
        </FormGrid>
      </details>
      <ListEditor<TableColumn> label="Columns" items={value.columns} reorder
        add={(items) => {
          let index = items.length + 1;
          const used = new Set(items.map(({ id }) => id));
          while (used.has(`column${index}`)) index++;
          return { id: `column${index}`, title: `Column ${index}`, source: 'name' };
        }}
        onChange={(next) => {
          const updated = updateOption(value, 'columns', next);
          onChange(value.sort && !next?.some(({ id }) => id === value.sort?.column) ? updateOption(updated, 'sort', undefined) : updated);
        }}>
        {(column, update, index) => (
          <>
            <FormGrid>
              <TextField label="Column title" value={column.title} required
                onChange={(next) => update({ ...column, title: next ?? column.title })} />
              <TextField label="Column ID" value={column.id} required
                validate={(next) => idPattern.test(next) && !value.columns?.some(({ id }, other) => id === next && other !== index)}
                hint="Unique ID for saved sorting." onChange={(next) => update({ ...column, id: next ?? column.id })} />
              <SelectField label="Source" value={column.source} options={[
                { value: 'name', label: 'Series name' }, { value: 'label', label: 'Label' },
                { value: 'value', label: 'Time-series value' }, { value: 'json', label: 'JSON property' },
              ]} onChange={(next) => {
                const source = next ?? 'name';
                update({ ...column, source, key: source === 'label' || source === 'json' ? column.key ?? 'instance' : undefined });
              }} />
              {(column.source === 'label' || column.source === 'json') && (
                <TextField label="Label or property key" value={column.key} required
                  onChange={(next) => update({ ...column, key: next ?? column.key })} />
              )}
              <NumberField label="Query number" value={column.query === undefined ? undefined : column.query + 1} min={1} max={1000} integer
                hint="1 is the first Perses query. Blank: all matching queries."
                onChange={(next) => update(updateOption(column, 'query', next === undefined ? undefined : next - 1))} />
              <Flag label="Add a filter for this column" value={column.filter} onChange={(next) => update({ ...column, filter: next })} />
              <SelectField label="Summary role" value={column.summary}
                options={[{ value: 'health', label: 'Critical values count as errors' }, { value: 'update', label: 'Warnings count as updates' }]}
                fallback="No summary role" onChange={(next) => update(updateOption(column, 'summary', next))} />
            </FormGrid>
            <PresentationEditor value={column} onChange={update} numeric={column.source === 'value' || column.source === 'json'}
              reduce={column.source === 'value'} />
          </>
        )}
      </ListEditor>
      <SeriesEditor value={value} onChange={onChange} />
    </EditorFrame>
  );
}
