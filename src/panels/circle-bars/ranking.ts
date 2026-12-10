import type { Series } from '../../utils/data';
import { compareIdentity } from '../../utils/data';
import type { Reading } from '../../utils/display';

export interface BarRow {
  series: Series;
  value: Reading;
}

export function rankBars(rows: BarRow[], direction: 'asc' | 'desc', limit?: number): BarRow[] {
  return rows.toSorted((a, b) => {
    const left = a.value.raw;
    const right = b.value.raw;
    if (typeof left !== 'number' && typeof right === 'number') return 1;
    if (typeof left === 'number' && typeof right !== 'number') return -1;
    if (typeof left === 'number' && typeof right === 'number' && left !== right) {
      return direction === 'asc' ? left - right : right - left;
    }
    return a.series.query - b.series.query || compareIdentity(a.series.id, b.series.id);
  }).slice(0, limit ?? rows.length);
}
