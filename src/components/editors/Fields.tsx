import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { BaseOptions } from '../../utils/options';

export type Choice<T extends string> = T | { value: T; label: string };

export function SelectField<T extends string>({
  label, value, options, onChange, fallback = 'Default',
}: {
  label: string;
  value?: T;
  options: ReadonlyArray<Choice<T>>;
  onChange: (value: T | undefined) => void;
  fallback?: string;
}): ReactElement {
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(event) => onChange((event.target.value || undefined) as T | undefined)}>
        <option value="">{fallback}</option>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option;
          return <option key={item.value} value={item.value}>{item.label}</option>;
        })}
      </select>
    </label>
  );
}

export function TextField({
  label, value, onChange, validate, hint, type = 'text', required,
}: {
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  validate?: (value: string) => boolean;
  hint?: string;
  type?: 'text' | 'number';
  required?: boolean;
}): ReactElement {
  const [draft, setDraft] = useState<{ original?: string; text: string; invalid: boolean }>();
  const current = draft?.original === value ? draft : undefined;
  return (
    <label>
      {label}
      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        value={current?.text ?? value ?? ''}
        aria-invalid={current?.invalid || undefined}
        onChange={(event) => setDraft({ original: value, text: event.currentTarget.value, invalid: false })}
        onBlur={(event) => {
          const input = event.currentTarget.value.trim();
          if (event.currentTarget.validity.badInput || (input && validate && !validate(input)) || (!input && required)) {
            setDraft({ original: value, text: input, invalid: true });
          } else {
            setDraft(undefined);
            if ((input || undefined) !== value) onChange(input || undefined);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') setDraft(undefined);
        }}
      />
      {hint && <small>{hint}</small>}
      {current?.invalid && <small className="cp-invalid" role="alert">Invalid value; the previous setting was kept.</small>}
    </label>
  );
}

export function NumberField({
  label, value, onChange, min = -Infinity, max = Infinity, integer, hint, required, accept,
}: {
  label: string;
  value?: number;
  onChange: (value: number | undefined) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  hint?: string;
  required?: boolean;
  accept?: (value: number) => boolean;
}): ReactElement {
  return <TextField label={label} type="number" value={value?.toString()} required={required} hint={hint}
    validate={(text) => {
      const number = Number(text);
      return Number.isFinite(number) && number >= min && number <= max
        && (!integer || Number.isInteger(number)) && (accept?.(number) ?? true);
    }}
    onChange={(next) => onChange(next === undefined ? undefined : Number(next))}
  />;
}

export function Flag({ label, value, onChange }: { label: string; value?: boolean; onChange: (value: boolean) => void }): ReactElement {
  return (
    <label className="cp-checkbox">
      <input type="checkbox" checked={value ?? false} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

export function FormGrid({ children }: { children: ReactNode }): ReactElement {
  return <div className="cp-form-grid">{children}</div>;
}

export function DensityField<T extends BaseOptions>({
  value, onChange,
}: {
  value: T;
  onChange: (next: T) => void;
}): ReactElement {
  return (
    <SelectField
      label="Density"
      value={value.density === 'compact' ? 'compact' : undefined}
      options={[{ value: 'compact', label: 'Compact' }]}
      fallback="Normal (default)"
      onChange={(density) => onChange(updateOption(value, 'density', density))}
    />
  );
}

export function EditorFrame({ title, readonly, children }: { title: string; readonly?: boolean; children: ReactNode }): ReactElement {
  return (
    <div className="cp-editor">
      <fieldset disabled={readonly}>
        <legend>{title}</legend>
        {children}
      </fieldset>
    </div>
  );
}

const emptyEntries: never[] = [];

export function ListEditor<T>({ label, entryLabel, add, items = emptyEntries, onChange, children, reorder }: {
  label: string;
  entryLabel?: string;
  add: (items: T[]) => T;
  items?: T[];
  onChange: (items: T[] | undefined) => void;
  children: (item: T, update: (next: T) => void, index: number) => ReactNode;
  reorder?: boolean;
}): ReactElement {
  return (
    <details>
      <summary>{label} ({items.length})</summary>
      {items.map((item, index) => (
        <fieldset key={index}>
          <legend>{label} · {index + 1}</legend>
          {children(item, (value) => onChange(items.with(index, value)), index)}
          {reorder && index > 0 && (
            <button type="button" onClick={() => onChange([...items.slice(0, index - 1), item, ...items.slice(index - 1, index), ...items.slice(index + 1)])}>
              {entryLabel ? `Move ${entryLabel} up` : 'Move up'}
            </button>
          )}
          <button type="button" onClick={() => {
            const next = items.filter((_, position) => position !== index);
            onChange(next.length ? next : undefined);
          }}>{entryLabel ? `Remove ${entryLabel}` : 'Remove'}</button>
        </fieldset>
      ))}
      <button type="button" onClick={() => onChange([...items, add(items)])}>{entryLabel ? `Add ${entryLabel}` : 'Add entry'}</button>
    </details>
  );
}

export function updateOption<T extends object, K extends keyof T>(source: T, key: K, value: T[K] | undefined): T {
  const result = { ...source };
  if (value === undefined) delete result[key];
  else result[key] = value;
  return result;
}
