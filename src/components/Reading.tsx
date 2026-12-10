import type { ReactElement } from 'react';
import type { Reading as ReadingValue } from '../utils/display';
import { stateGlyphs, stateLabels } from '../utils/display';

export function Reading({ value }: { value: ReadingValue }): ReactElement {
  return (
    <span className="cp-reading" data-state={value.state} data-quality={value.quality}>
      {value.state && !value.quality && (
        <>
          <span aria-hidden="true">{stateGlyphs[value.state]} </span>
          {value.text !== stateLabels[value.state] && <span className="cp-sr">{stateLabels[value.state]}: </span>}
        </>
      )}
      {value.text}
    </span>
  );
}
