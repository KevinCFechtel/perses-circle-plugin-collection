import { useMemo } from 'react';
import type { ReactElement } from 'react';
import type { Series, TimeWindow } from '../utils/data';
import { formatNumber, seriesColor } from '../utils/display';
import type { Threshold } from '../utils/options';
import { fraction, plotPaths } from '../utils/plot';
import type { Extent } from '../utils/plot';
import { TimeAxis } from './TimeAxis';

interface Props {
  series: Series[];
  range: TimeWindow;
  extent: Extent;
  width: number;
  height?: number;
  xAxis?: boolean;
  yAxis?: boolean;
  axisLabels?: boolean;
  area?: boolean;
  connectGaps?: boolean;
  guides?: Threshold[];
}

const stateColors = {
  ok: 'var(--cp-ok)',
  warning: 'var(--cp-warning)',
  critical: 'var(--cp-critical)',
  unknown: 'var(--cp-unknown)',
  noData: 'var(--cp-no-data)',
};

export function TrendChart({
  series,
  range,
  extent,
  width,
  height = 50,
  xAxis,
  yAxis,
  axisLabels = true,
  area,
  connectGaps,
  guides,
}: Props): ReactElement {
  const graphWidth = Math.max(40, yAxis ? width - Math.min(90, width * 0.27) : width);
  const paths = useMemo(
    () => series.map((item) => ({
      id: item.id,
      color: seriesColor(item, item.options.color),
      ...plotPaths(item, range, extent, graphWidth, height, !!connectGaps, !!area),
    })),
    [series, range, extent, graphWidth, height, connectGaps, area],
  );
  const format = series[0]?.options.format;
  return (
    <div className="cp-chart" data-y-axis={yAxis || undefined}>
      {yAxis && (
        <div className="cp-y-axis" aria-label="Y-axis limits">
          <span>{formatNumber(extent[1], axisLabels ? format : undefined)}</span>
          <span>{formatNumber(extent[0], axisLabels ? format : undefined)}</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${graphWidth} ${height}`}
        height={height}
        preserveAspectRatio="none"
        aria-label="Time series plot"
      >
        {height >= 42 && (
          <path
            d={[2, height / 2, height - 2].map((y) => `M0,${y}H${graphWidth}`).join('')}
            stroke="var(--cp-line)"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        )}
        {guides?.filter(({ value }) => value >= extent[0] && value <= extent[1]).map(({ value, state }) => {
          const y = height - 2 - fraction(value, ...extent) * (height - 4);
          return (
            <path key={`${value}:${state}`} d={`M0,${y}H${graphWidth}`} stroke={stateColors[state]} opacity={0.65}
              strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
          );
        })}
        {paths.map(({ id, color, line, area: fill }) => (
          <g key={id}>
            {fill && <path d={fill} fill={color} opacity={0.12} />}
            <path d={line} stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
              vectorEffect="non-scaling-stroke" fill="none" />
          </g>
        ))}
      </svg>
      {xAxis && <TimeAxis range={range} width={graphWidth} />}
    </div>
  );
}
