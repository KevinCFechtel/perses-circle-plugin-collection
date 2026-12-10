import type { ReactElement } from 'react';
import type { BaseOptions, SeriesRule } from '../../utils/options';
import { ListEditor, updateOption } from './Fields';
import { PresentationEditor, QuerySelector, SeriesFields } from './PresentationEditor';

export function SeriesEditor<T extends BaseOptions>({ value, onChange, numeric = true, reduce = numeric, visual = true }: {
  value: T;
  onChange: (next: T) => void;
  numeric?: boolean;
  reduce?: boolean;
  visual?: boolean;
}): ReactElement {
  return (
    <>
      <details>
        <summary>Series defaults</summary>
        {visual && <SeriesFields value={value} onChange={onChange} />}
        <PresentationEditor value={value} onChange={onChange} numeric={numeric} reduce={reduce} />
      </details>
      <ListEditor<SeriesRule> label="Query / series overrides" items={value.series} add={() => ({ query: 0 })}
        onChange={(next) => onChange(updateOption(value, 'series', next))}>
        {(rule, update) => (
          <>
            <QuerySelector value={rule} onChange={update} />
            {visual && <SeriesFields value={rule} onChange={update} />}
            <PresentationEditor value={rule} onChange={update} numeric={numeric} reduce={reduce} />
          </>
        )}
      </ListEditor>
    </>
  );
}
