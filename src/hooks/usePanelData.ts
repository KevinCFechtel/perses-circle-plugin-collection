import { DataQueriesContext, TimeRangeContext } from '@perses-dev/plugin-system';
import type { PanelProps } from '@perses-dev/plugin-system';
import type { JsonData } from '@perses-dev/spec';
import { useContext, useMemo } from 'react';
import { isJsonData, isSeriesData, orderedQueries, seriesFrom } from '../utils/data';
import type { Series, TimeWindow } from '../utils/data';
import type { BaseOptions } from '../utils/options';

export interface PanelData {
  series: Series[];
  json: Array<{ query: number; data: JsonData }>;
  range?: TimeWindow;
  loading: boolean;
  partial: boolean;
  errors: number;
}

export function usePanelData(props: PanelProps<BaseOptions>): PanelData {
  const ctx = useContext(DataQueriesContext);
  const range = useContext(TimeRangeContext)?.absoluteTimeRange;
  const { queryResults, spec } = props;
  const results = useMemo(() => {
    const queries = ctx
      ? orderedQueries(ctx)
      : queryResults.map((result) => ({ ...result, isLoading: false, error: undefined }));
    const series: Series[] = [];
    const json: PanelData['json'] = [];
    let loading = false;
    let errors = 0;
    let incomplete = 0;
    for (const [query, result] of queries.entries()) {
      if (result?.error) {
        errors++;
        continue;
      }
      if (!result?.data) {
        loading = loading || (result?.isLoading ?? false);
        incomplete++;
        continue;
      }
      if (isSeriesData(result.data)) {
        const items = seriesFrom(result.data, query, spec);
        series.push(...items);
        if (!items.some((item) => item.lastValidTime !== undefined)) incomplete++;
      } else if (isJsonData(result.data)) {
        json.push({ query, data: result.data });
        const payload = result.data.data;
        if (payload === null || payload === undefined || (Array.isArray(payload) && payload.length === 0)) incomplete++;
      }
    }
    const hasData = series.some((item) => item.lastValidTime !== undefined) || json.length > 0;
    return { series, json, errors, loading, partial: hasData && (errors > 0 || incomplete > 0) };
  }, [ctx, queryResults, spec]);
  return { ...results, range: range && [range.start.getTime(), range.end.getTime()] };
}
