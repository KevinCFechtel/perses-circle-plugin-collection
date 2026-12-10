import { UNIT_CONFIG, supportsCustomLabel, UNIT_GROUP_CONFIG } from '@perses-dev/components';
import type { FormatOptions } from '@perses-dev/components';
import type { ReactElement } from 'react';
import { stateLabels } from '../../utils/display';
import { calculations, states } from '../../utils/options';
import type { LabelMatch, Mapping, Presentation, SeriesOptions, SeriesRule, Threshold } from '../../utils/options';
import { Flag, FormGrid, ListEditor, NumberField, SelectField, TextField, updateOption } from './Fields';

export const stateChoices = states.map((value) => ({ value, label: stateLabels[value] }));
const calculationChoices = [
  'Last sample', 'Last valid sample', 'Minimum', 'Maximum', 'Average', 'Sum of samples',
].map((label, index) => ({ value: calculations[index] ?? 'last-number', label }));
const unitChoices = (Object.keys(UNIT_CONFIG) as Array<NonNullable<FormatOptions['unit']>>)
  .filter((value) => !('disableSelectorOption' in UNIT_CONFIG[value] && UNIT_CONFIG[value].disableSelectorOption))
  .map((value) => ({ value, label: UNIT_CONFIG[value].label }));

export const labelKeyPattern = /^[\w.:-]+$/u;
export const idPattern = /^[a-zA-Z][\w-]*$/u;

export function PresentationEditor<T extends Presentation>({ value, onChange, numeric = true, status = true, reduce = numeric }: {
  value: T;
  onChange: (next: T) => void;
  numeric?: boolean;
  status?: boolean;
  reduce?: boolean;
}): ReactElement {
  const format = value.format;
  const unit = format?.unit;
  const unitGroup = unit ? UNIT_CONFIG[unit]?.group : undefined;
  const group = unitGroup ? UNIT_GROUP_CONFIG[unitGroup] : undefined;
  function setFormat(next: FormatOptions | undefined): void {
    if (next) onChange({ ...value, format: next });
    else onChange(updateOption(value, 'format', undefined));
  }
  return (
    <>
      <FormGrid>
        {numeric && (
          <SelectField label="Unit" value={unit} options={unitChoices} fallback="Inherit / number"
            onChange={(next) => setFormat(next ? { unit: next } as FormatOptions : undefined)} />
        )}
        {numeric && (group?.decimalPlaces || unit === 'decimal') && (
          <NumberField label="Decimal places" min={0} max={12} integer value={format && 'decimalPlaces' in format ? format.decimalPlaces : undefined}
            onChange={(next) => setFormat({ ...format, decimalPlaces: next } as FormatOptions)} />
        )}
        {numeric && group && (group.shortValues || unitGroup === 'Bytes' || unitGroup === 'Bits') && (
          <Flag label="Abbreviate large values" value={format && 'shortValues' in format ? format.shortValues : undefined}
            onChange={(next) => setFormat({ ...format, shortValues: next } as FormatOptions)} />
        )}
        {numeric && unit && supportsCustomLabel(unit) && (
          <TextField label="Unit label override" value={format?.customLabel}
            onChange={(next) => setFormat({ ...format, customLabel: next } as FormatOptions)} />
        )}
        {reduce && (
          <SelectField label="Calculation" value={value.calculation} options={calculationChoices}
            fallback="Inherit / last valid" onChange={(next) => onChange(updateOption(value, 'calculation', next))} />
        )}
        <NumberField label="Stale after (seconds)" min={0} value={value.staleAfterSeconds}
          hint="Blank: inherit, or 1.5 query steps before the selected end."
          onChange={(next) => onChange(updateOption(value, 'staleAfterSeconds', next))} />
      </FormGrid>
      {status && (
        <>
          <ListEditor<Mapping> label="Value mappings" items={value.mappings} add={() => ({ equals: 0 })}
            onChange={(next) => onChange(updateOption(value, 'mappings', next))}>
            {(item, update) => (
              <FormGrid>
                <SelectField label="Match type" value={typeof item.equals}
                  options={[{ value: 'number', label: 'Number' }, { value: 'string', label: 'Text' }, { value: 'boolean', label: 'Boolean' }]}
                  onChange={(kind) => {
                    if (kind === 'number') update({ ...item, equals: Number(item.equals) || 0 });
                    if (kind === 'string') update({ ...item, equals: String(item.equals) });
                    if (kind === 'boolean') update({ ...item, equals: item.equals === true || item.equals === 1 || item.equals === 'true' });
                  }} />
                {typeof item.equals === 'number' && <NumberField label="Equals" required value={item.equals} onChange={(next) => update({ ...item, equals: next ?? 0 })} />}
                {typeof item.equals === 'string' && <TextField label="Equals" value={item.equals} onChange={(next) => update({ ...item, equals: next ?? '' })} />}
                {typeof item.equals === 'boolean' && <Flag label="Equals true" value={item.equals} onChange={(next) => update({ ...item, equals: next })} />}
                <TextField label="Display text" value={item.text} onChange={(next) => update(updateOption(item, 'text', next))} />
                <SelectField label="State and icon" value={item.state} options={stateChoices} fallback="No state"
                  onChange={(next) => update(updateOption(item, 'state', next))} />
              </FormGrid>
            )}
          </ListEditor>
          <ListEditor<Threshold> label="Thresholds (at or above)" items={value.thresholds} add={() => ({ value: 0, state: 'warning' })}
            onChange={(next) => onChange(updateOption(value, 'thresholds', next))}>
            {(item, update) => (
              <FormGrid>
                <NumberField label="Threshold" required value={item.value} onChange={(next) => update({ ...item, value: next ?? 0 })} />
                <SelectField label="State" value={item.state} options={stateChoices} onChange={(next) => update({ ...item, state: next ?? 'warning' })} />
              </FormGrid>
            )}
          </ListEditor>
        </>
      )}
    </>
  );
}

export function SeriesFields<T extends SeriesOptions>({ value, onChange }: { value: T; onChange: (next: T) => void }): ReactElement {
  return (
    <FormGrid>
      <TextField label="Display name" value={value.name} hint="Use {{label}} for dynamic names."
        onChange={(next) => onChange(updateOption(value, 'name', next))} />
      <TextField label="Series color" value={value.color} hint="Optional #RGB or #RRGGBB."
        validate={(next) => /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(next)}
        onChange={(next) => onChange(updateOption(value, 'color', next))} />
    </FormGrid>
  );
}

export function QuerySelector<T extends SeriesRule>({ value, onChange }: { value: T; onChange: (next: T) => void }): ReactElement {
  return (
    <>
      <FormGrid>
        <NumberField label="Query number" value={value.query + 1} min={1} max={1000} integer required
          hint="1 is the first query in the Perses query editor."
          onChange={(next) => onChange({ ...value, query: (next ?? 1) - 1 })} />
      </FormGrid>
      <ListEditor<LabelMatch> label="Match labels (all)" items={value.match} add={() => ({ label: 'instance', value: '' })}
        onChange={(next) => onChange(updateOption(value, 'match', next))}>
        {(match, update) => (
          <FormGrid>
            <TextField label="Label key" value={match.label} required validate={(next) => labelKeyPattern.test(next)}
              onChange={(next) => update({ ...match, label: next ?? match.label })} />
            <TextField label="Label value" value={match.value} onChange={(next) => update({ ...match, value: next ?? '' })} />
          </FormGrid>
        )}
      </ListEditor>
    </>
  );
}
