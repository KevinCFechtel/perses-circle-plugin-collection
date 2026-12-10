import type { ReactElement } from 'react';
import { Meter } from '../../components/Meter';
import { PanelFrame } from '../../components/PanelFrame';
import { Reading } from '../../components/Reading';
import { usePanelData } from '../../hooks/usePanelData';
import { seriesColor, seriesReading, unitKey } from '../../utils/display';
import type { CircleBarsProps } from './circle-bars-types';
import { rankBars } from './ranking';

export function CircleBarsComponent(props: CircleBarsProps): ReactElement {
  const { spec } = props;
  const data = usePanelData(props);
  const percent = spec.scale === 'percent100' || spec.scale === 'percent1';
  const rows = data.series.map((series) => {
    const options = { ...series.options };
    if (percent && !options.format) options.format = { unit: spec.scale === 'percent1' ? 'percent-decimal' : 'percent' };
    return { series: { ...series, options }, value: seriesReading(series, options, data.range?.[1]) };
  });
  const groups = [...Map.groupBy(rows, ({ series }) => unitKey(series.options.format)).entries()];
  return (
    <PanelFrame data={data} density={spec.density} hasContent={rows.length > 0}>
      <div className="cp-stack">
        {groups.map(([key, elements]) => {
          const visible = rankBars(elements, spec.sort ?? 'desc', spec.top);
          let min = 0;
          let max = 0;
          for (const { value } of visible) {
            if (typeof value.raw !== 'number') continue;
            min = Math.min(min, value.raw);
            max = Math.max(max, value.raw);
          }
          if (percent) {
            min = 0;
            max = spec.scale === 'percent1' ? 1 : 100;
          } else {
            max = spec.max ?? max;
          }
          if (min === max) max = 1;
          const format = visible[0]?.series.options.format;
          return (
            <section key={key} className="cp-stack" aria-label="Ranking">
              {groups.length > 1 && <div className="cp-caption">{format?.customLabel || format?.unit || 'Number'}</div>}
              {visible.map(({ series, value }) => (
                <div key={series.id}>
                  <div className="cp-line">
                    <span>{series.name}</span>
                    <strong><Reading value={value} /></strong>
                  </div>
                  {typeof value.raw === 'number' && (
                    <Meter value={value.raw} min={min} max={max} color={seriesColor(series, series.options.color)} state={value.state} />
                  )}
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </PanelFrame>
  );
}
