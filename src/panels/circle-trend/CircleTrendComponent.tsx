import type { ReactElement } from 'react';
import { PanelFrame } from '../../components/PanelFrame';
import { Reading } from '../../components/Reading';
import { TrendChart } from '../../components/TrendChart';
import { usePanelData } from '../../hooks/usePanelData';
import { windowFor } from '../../utils/data';
import type { Series } from '../../utils/data';
import { formatNumber, seriesColor, seriesReading, unitKey } from '../../utils/display';
import { extentFor } from '../../utils/plot';
import type { CircleTrendProps } from './circle-trend-types';

export function CircleTrendComponent(props: CircleTrendProps): ReactElement {
  const { spec, contentDimensions } = props;
  const data = usePanelData(props);
  const range = windowFor(data.series, data.range);
  const mode = spec.mode ?? 'combined';
  const width = Math.max(50, (contentDimensions?.width ?? 300) - 24);
  const hasData = data.series.some((series) => series.lastValidTime !== undefined);
  const byUnit = Map.groupBy(data.series, (item) => unitKey(item.options.format));

  function summary(item: Series): ReactElement {
    return (
      <div className="cp-trend-item" key={item.id}>
        <div className="cp-key">
          <span className="cp-swatch" aria-hidden="true" style={{ backgroundColor: seriesColor(item, item.options.color) }} />
          {item.name}
        </div>
        <div className="cp-number">
          <Reading value={seriesReading(item, { ...item.options, calculation: 'last-number' }, range[1])} />
        </div>
        {spec.showStats && (
          <div className="cp-details">
            Min {formatNumber(item.statistics.min ?? NaN, item.options.format)} ·{' '}
            Max {formatNumber(item.statistics.max ?? NaN, item.options.format)} ·{' '}
            Avg {formatNumber(item.statistics.mean ?? NaN, item.options.format)}
          </div>
        )}
      </div>
    );
  }

  function chart(items: Series[], shared: Series[], graphWidth: number): ReactElement {
    const guides = spec.showThresholds ? items.flatMap((item) => item.options.thresholds ?? []) : undefined;
    const distinctGuides = guides && [...new Map(guides.map((guide) => [`${guide.value}:${guide.state}`, guide])).values()];
    const scaleGuides = spec.showThresholds
      ? shared.flatMap((item) => item.options.thresholds?.map((guide) => guide.value) ?? [])
      : [];
    const maxHeight = Math.floor((contentDimensions?.height ?? 220) * 0.45);
    let height = 42;
    if (spec.style === 'sparkline' && !spec.showY) height = 28;
    else if (mode === 'combined') height = Math.min(115, Math.max(44, maxHeight));
    return (
      <TrendChart series={items} range={range} extent={extentFor(shared, spec, scaleGuides)} height={height}
        width={graphWidth} xAxis={spec.showX} yAxis={spec.showY} area={spec.style === 'area'}
        connectGaps={spec.connectGaps} guides={distinctGuides} />
    );
  }

  return (
    <PanelFrame data={data} density={spec.density} hasContent={hasData}>
      {mode === 'combined' ? (
        <div className="cp-stack">
          {[...byUnit.entries()].map(([key, items]) => (
            <section key={key} className="cp-stack" aria-label="Series with a common unit">
              <div className="cp-grid">{items.map(summary)}</div>
              {chart(items, items, width)}
            </section>
          ))}
        </div>
      ) : (
        <div className={mode === 'separate' ? 'cp-grid' : 'cp-stack'}>
          {data.series.map((item) => {
            const shared = spec.sharedScale ? byUnit.get(unitKey(item.options.format)) ?? [item] : [item];
            const columns = Math.min(data.series.length, Math.max(1, Math.floor((width + 10) / 122)));
            return (
              <div className="cp-trend-item" key={item.id}>
                {summary(item)}
                {chart([item], shared, mode === 'separate' ? width / columns : width)}
              </div>
            );
          })}
        </div>
      )}
    </PanelFrame>
  );
}
