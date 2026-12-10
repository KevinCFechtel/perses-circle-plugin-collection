import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { PanelFrame } from '../../components/PanelFrame';
import { Reading } from '../../components/Reading';
import { SafeLink } from '../../components/SafeLink';
import { usePanelData } from '../../hooks/usePanelData';
import { missingReading } from '../../utils/display';
import { linkTemplate } from '../../utils/options';
import type { CircleTableProps, TableColumn, TableSort } from './circle-table-types';
import type { TableRow } from './rows';
import { rowSummary, selectRows, tableRows } from './rows';

const defaultColumns: TableColumn[] = [
  { id: 'name', title: 'Series', source: 'name' },
  { id: 'value', title: 'Value', source: 'value' },
];

export function CircleTableComponent(props: CircleTableProps): ReactElement {
  const { spec } = props;
  const data = usePanelData(props);
  const columns = spec.columns?.length ? spec.columns : defaultColumns;
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [userSort, setUserSort] = useState<TableSort>();
  const sort = [userSort, spec.sort].find((item) => columns.some((column) => column.id === item?.column))
    ?? { column: columns[0]?.id ?? 'name', direction: 'asc' };
  const { series, json, range } = data;
  const end = range?.[1];
  const { rows, unjoined, partial } = useMemo(
    () => tableRows({ series, json, range: end === undefined ? undefined : [end, end], errors: 0, loading: false, partial: false }, spec, columns),
    [series, json, end, spec, columns],
  );
  const filterColumns = columns.filter(({ filter }) => filter);
  const activeFilters = Object.fromEntries(filterColumns.map(({ id }) => [id, Object.hasOwn(filters, id) ? filters[id] ?? '' : '']));
  const visible = selectRows(rows, spec.search === false ? '' : search, activeFilters, sort);
  const counts = spec.summary ? rowSummary(rows, columns) : undefined;
  const ariaDirection = sort.direction === 'asc' ? 'ascending' : 'descending';

  function cell(row: TableRow, column: TableColumn, link = false): ReactElement {
    const value = row.cells[column.id] ?? missingReading();
    return <SafeLink href={link && !value.quality ? linkTemplate(spec.link, row.labels) : undefined}><Reading value={value} /></SafeLink>;
  }

  return (
    <PanelFrame data={data} density={spec.density} partial={partial} hasContent={rows.length > 0}>
      <div className="cp-stack">
        {counts && <div className="cp-details" aria-label="Summary">{rows.length} entries · {counts.errors} errors · {counts.updates} updates</div>}
        {unjoined > 0 && <div className="cp-details">{unjoined} without complete join keys · shown separately</div>}
        <div className="cp-table-controls">
          {spec.search !== false && (
            <label>Search<input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} /></label>
          )}
          {filterColumns.map((column) => {
            const choices = [...new Set(rows.flatMap(({ cells }) => cells[column.id]?.text ?? []))].toSorted();
            const value = activeFilters[column.id] ?? '';
            if (value && !choices.includes(value)) choices.push(value);
            return (
              <label key={column.id}>
                Filter: {column.title}
                <select value={value} onChange={(event) => setFilters({ ...filters, [column.id]: event.currentTarget.value })}>
                  <option value="">All</option>
                  {choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                </select>
              </label>
            );
          })}
          <label>
            Sort
            <select value={JSON.stringify([sort.column, sort.direction])} onChange={(event) => {
              const [index, direction] = JSON.parse(event.currentTarget.value) as [string, TableSort['direction']];
              setUserSort({ column: index, direction });
            }}>
              {columns.flatMap(({ id, title }) => (['asc', 'desc'] as const).map((direction) => (
                <option key={`${id}:${direction}`} value={JSON.stringify([id, direction])}>{title} {direction === 'asc' ? '↑' : '↓'}</option>
              )))}
            </select>
          </label>
        </div>
        {visible.length === 0 ? <output className="cp-notice">No matching entries</output> : (
          <>
            <table className="cp-table cp-table-desktop" aria-label="Monitoring entries">
              <thead><tr>{columns.map(({ id, title }) => (
                <th scope="col" key={id} aria-sort={sort.column === id ? ariaDirection : undefined}>
                  <button type="button" onClick={() => setUserSort({ column: id, direction: sort.column === id && sort.direction === 'asc' ? 'desc' : 'asc' })}>
                    {title}{sort.column === id && (sort.direction === 'asc' ? ' ↑' : ' ↓')}
                  </button>
                </th>
              ))}</tr></thead>
              <tbody>{visible.map((row) => (
                <tr key={row.id}>{columns.map((column, index) => (
                  <td key={column.id}>{cell(row, column, index === 0)}</td>
                ))}</tr>
              ))}</tbody>
            </table>
            <ul className="cp-table-mobile" aria-label="Monitoring entries">
              {visible.map((row) => (
                <li key={row.id}>
                  <strong>{columns[0] && cell(row, columns[0], true)}</strong>
                  <dl>{columns.slice(1).map((column) => (
                    <div key={column.id}><dt className="cp-caption">{column.title}</dt><dd>{cell(row, column)}</dd></div>
                  ))}</dl>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </PanelFrame>
  );
}
