import type { CSSProperties, ReactElement } from 'react';
import { Meter } from '../../components/Meter';
import { PanelFrame } from '../../components/PanelFrame';
import { Reading } from '../../components/Reading';
import { SafeLink } from '../../components/SafeLink';
import { TrendChart } from '../../components/TrendChart';
import { usePanelData } from '../../hooks/usePanelData';
import type { Series } from '../../utils/data';
import { windowFor } from '../../utils/data';
import { missingReading, seriesColor, seriesReading } from '../../utils/display';
import { linkTemplate, matches, nameTemplate } from '../../utils/options';
import { extentFor } from '../../utils/plot';
import type { CircleStatProps, StatItem } from './circle-stat-types';

const icons: Record<NonNullable<StatItem['icon']>, string> = {
  host: '▣', network: '⇄', disk: '◉', clock: '◷', chip: '▦', info: 'ⓘ',
};

interface Item {
  id: string;
  series?: Series;
  options: Omit<StatItem, 'query'> & { query?: number };
}

export function CircleStatComponent(props: CircleStatProps): ReactElement {
  const { spec, contentDimensions } = props;
  const data = usePanelData(props);
  const layout = spec.layout ?? 'grid';
  const width = (contentDimensions?.width ?? 300) - 24;
  const range = windowFor(data.series, data.range);
  const items: Item[] = spec.items?.length
    ? spec.items.flatMap((options, index): Item[] => {
        const found = data.series.filter((series) => series.query === options.query && matches(series.labels, options.match));
        if (!found.length) return [{ options, id: `missing:${index}` }];
        return found.map((series) => ({
          id: `${index}:${series.id}`,
          series,
          options: { ...series.options, ...options },
        }));
      })
    : data.series.map((series) => ({ id: series.id, series, options: series.options }));
  const headers = items.filter(({ options }) => options.header);
  const body = items.filter(({ options }) => !options.header);
  const visible = layout === 'single' ? body.slice(0, 1) : body;

  function item({ id, series, options }: Item, header = false): ReactElement {
    const labels = series?.labels ?? {};
    const fallback = options.query === undefined ? 'Metric' : `Query ${options.query + 1}`;
    const name = nameTemplate(options.name, labels, series?.name ?? fallback);
    const value = series ? seriesReading(series, options, range[1], options.valueLabel) : missingReading();
    const color = series ? seriesColor(series, options.color) : 'var(--cp-series-0)';
    return (
      <div className="cp-stat-item" key={id}>
        <div className={layout === 'key-value' || header ? 'cp-line' : 'cp-stat-item'}>
          <div className="cp-key">
            {options.icon && <span aria-hidden="true">{icons[options.icon]} </span>}
            <SafeLink href={linkTemplate(options.link, labels)}>{name}</SafeLink>
          </div>
          <span className="cp-number"><Reading value={value} /></span>
        </div>
        {typeof value.raw === 'number' && options.progressMax !== undefined && options.progressMax > 0 && (
          <Meter value={value.raw} max={options.progressMax} color={color} state={value.state} />
        )}
        {options.sparkline && series && series.lastValidTime !== undefined && (
          <TrendChart series={[series]} range={range} extent={extentFor([series], {})}
            width={layout === 'grid' || layout === 'grouped' ? Math.min(width, 180) : width} height={24} />
        )}
      </div>
    );
  }

  const columns = spec.columns ? { '--cp-columns': spec.columns } as CSSProperties : undefined;
  const groups = Map.groupBy(visible, ({ options }) => layout === 'grouped' ? options.group || '' : '');
  let listClass = 'cp-stack';
  if (layout === 'grid' || layout === 'grouped') listClass = 'cp-grid';
  else if (layout === 'horizontal') listClass = 'cp-stat-horizontal';
  return (
    <PanelFrame data={data} density={spec.density} hasContent={items.length > 0} partial={items.some(({ series }) => !series) && !!data.series.length}>
      <div className="cp-stack">
        {headers.length > 0 && <div className="cp-stat-header">{headers.map((entry) => item(entry, true))}</div>}
        {[...groups.entries()].map(([group, entries]) => (
          <section key={group} aria-label={group || 'Metrics'}>
            {group && <h3 className="cp-stat-heading">{group}</h3>}
            <div className={listClass} data-columns={columns ? '' : undefined} style={columns}>
              {entries.map((entry) => item(entry))}
            </div>
          </section>
        ))}
      </div>
    </PanelFrame>
  );
}
