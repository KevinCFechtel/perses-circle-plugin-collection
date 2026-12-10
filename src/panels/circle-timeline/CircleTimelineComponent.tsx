import { useId, useMemo } from 'react';
import type { ReactElement } from 'react';
import { PanelFrame } from '../../components/PanelFrame';
import { Reading } from '../../components/Reading';
import { TimeAxis } from '../../components/TimeAxis';
import { usePanelData } from '../../hooks/usePanelData';
import { isStale, windowFor } from '../../utils/data';
import { classify, missingReading, stateLabels } from '../../utils/display';
import type { Reading as ReadingValue } from '../../utils/display';
import { states } from '../../utils/options';
import type { State } from '../../utils/options';
import type { CircleTimelineProps } from './circle-timeline-types';
import { timelineHistory, timelinePaths, timelineStatus } from './timeline';

const colors: Record<State, string> = {
  ok: 'var(--cp-ok)',
  warning: 'var(--cp-warning)',
  critical: 'var(--cp-critical)',
  unknown: 'var(--cp-unknown)',
  noData: 'var(--cp-track)',
};
const availability = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });

export function CircleTimelineComponent(props: CircleTimelineProps): ReactElement {
  const { spec, contentDimensions } = props;
  const data = usePanelData(props);
  const window = windowFor(data.series, data.range);
  const [start, end] = window;
  const width = Math.max(50, (contentDimensions?.width ?? 300) - 24);
  const count = Math.min(300, Math.max(12, Math.floor(width / 3)));
  const id = useId();
  const { baseState, sampleSeconds } = spec;
  const histories = useMemo(() => data.series.map((series) => {
    const history = timelineHistory(series, [start, end], count, baseState, sampleSeconds ? sampleSeconds * 1000 : series.step);
    return { series, history, paths: timelinePaths(history.bins) };
  }), [data.series, start, end, count, baseState, sampleSeconds]);
  const legend = new Set(histories.flatMap(({ paths }) => [...paths.keys()]));
  return (
    <PanelFrame data={data} density={spec.density} hasContent={histories.length > 0}>
      <div className="cp-stack">
        {histories.map(({ series, history, paths }, index) => {
          const sample = series.samples.at(-1)?.[1] ?? null;
          const state = timelineStatus(sample, series.options, baseState);
          let latest: ReadingValue = { state, text: stateLabels[state] };
          if (sample !== null) latest = { state, text: classify(sample, series.options).text ?? stateLabels[state] };
          const effectiveStep = sampleSeconds ? sampleSeconds * 1000 : series.step;
          if (isStale({ ...series, step: effectiveStep }, end, series.options.staleAfterSeconds)) latest = missingReading('stale');
          const pattern = `${id}-gap-${index}`;
          return (
            <section key={series.id} className="cp-timeline">
              <div className="cp-line">
                <span>{series.name}</span>
                {spec.showLast !== false && <Reading value={latest} />}
              </div>
              <svg viewBox={`0 0 ${count} 8`} height="8" preserveAspectRatio="none"
                aria-label={`${series.name}: ${[...paths.keys()].map((key) => key === 'gap' ? 'contains gaps' : stateLabels[key]).join(', ')}`}>
                <defs>
                  <pattern id={pattern} width="6" height="4" patternUnits="userSpaceOnUse">
                    <path d="M0 0L2 4M3 0L5 4" stroke="var(--cp-unknown)" strokeWidth="1.25" opacity=".8" />
                  </pattern>
                </defs>
                {[...paths].map(([key, path]) => (
                  <path key={key} d={path} fill={key === 'gap' ? `url(#${pattern})` : colors[key]} />
                ))}
              </svg>
              {spec.showAvailability && (
                <div className="cp-details">
                  {history.coverage > 0 ? `OK ${availability.format(history.ok)} of range · coverage ${availability.format(history.coverage)}` : 'Availability unknown · no classified duration'}
                </div>
              )}
            </section>
          );
        })}
        {spec.showX !== false && <TimeAxis range={window} width={width} />}
        <div className="cp-details" aria-label="Status legend">
          {states.filter((state) => legend.has(state)).map((state) => (
            <span className="cp-status-legend" key={state}>
              <span className="cp-swatch" aria-hidden="true" style={{ backgroundColor: colors[state] }} />
              {stateLabels[state]}
            </span>
          ))}
          {legend.has('gap') && <span className="cp-status-legend">▨ Contains gaps</span>}
        </div>
      </div>
    </PanelFrame>
  );
}
