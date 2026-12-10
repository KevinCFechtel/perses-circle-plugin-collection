import { mkdirSync, writeFileSync } from 'node:fs';

const directory = new URL('../examples/', import.meta.url);
mkdirSync(directory, { recursive: true });

const decimal = { unit: 'decimal', decimalPlaces: 0 };
const percent = { unit: 'percent', decimalPlaces: 1 };
const bytes = { unit: 'bytes', decimalPlaces: 1, shortValues: true };
const rate = { unit: 'decbits/sec', decimalPlaces: 2, shortValues: true };
const latency = { unit: 'milliseconds', decimalPlaces: 2 };
const binary = [
  { equals: 0, text: 'Offline', state: 'critical' },
  { equals: 1, text: 'Online', state: 'ok' },
];
const handshake = [
  { value: 0, state: 'ok' },
  { value: 180, state: 'warning' },
  { value: 300, state: 'critical' },
];

const signal = (base, amplitude, period = 180, phase = 0) => `${base} + ${amplitude} * sin(time() / ${period} + ${phase})`;

function metric(expression, labels = {}) {
  return Object.entries(labels).reduce(
    (query, [label, value]) => `label_replace(${query}, ${JSON.stringify(label)}, ${JSON.stringify(value)}, "__name__", ".*")`,
    `vector(${expression})`,
  );
}

function query(expression, seriesNameFormat, instant = false) {
  return {
    kind: 'TimeSeriesQuery',
    spec: { plugin: { kind: 'PrometheusTimeSeriesQuery', spec: { query: expression, seriesNameFormat, instant } } },
  };
}

function panel(id, name, kind, spec, queries, width = 8, height = 6, description) {
  return {
    id, width, height,
    definition: { kind: 'Panel', spec: { display: { name, description }, plugin: { kind, spec }, queries } },
  };
}

function dashboard(name, display, groups, variables) {
  const panels = Object.fromEntries(groups.flatMap(([, cards]) => cards.map(({ id, definition }) => [id, definition])));
  const layouts = groups.map(([title, cards]) => {
    let x = 0;
    let y = 0;
    let rowHeight = 0;
    const items = cards.map(({ id, width, height }) => {
      if (x + width > 24) {
        x = 0;
        y += rowHeight;
        rowHeight = 0;
      }
      const item = { x, y, width, height, content: { $ref: `#/spec/panels/${id}` } };
      x += width;
      rowHeight = Math.max(rowHeight, height);
      return item;
    });
    return { kind: 'Grid', spec: { display: { title }, items } };
  });
  return {
    kind: 'Dashboard',
    metadata: { name, project: 'circlepanels-demo' },
    spec: { display: { name: display }, duration: '30m', variables, panels, layouts },
  };
}

function traffic(id = 'traffic', width = 8) {
  return panel(id, 'Internet traffic', 'CircleTrend', {
    mode: 'combined', format: rate, style: 'area', min: 0, showX: true, showY: true,
    series: [{ query: 0, color: '#2981ea' }, { query: 1, color: '#148e87' }],
  }, [
    query(metric(signal(5_320_000, 2_500_000, 88)), 'Download'),
    query(metric(signal(240_000, 200_000, 52)), 'Upload'),
  ], width);
}

const hostResources = panel('cpu-ram', 'CPU and RAM', 'CircleTrend', {
  mode: 'separate', format: percent, min: 0, max: 100, showStats: true,
  series: [{ query: 0, thresholds: [{ value: 85, state: 'warning' }] }], showThresholds: true,
}, [query(metric(signal(7, 4, 80)), 'CPU'), query(metric(signal(24.6, 6, 240)), 'RAM')]);

const targets = { 'Gateway Backbone': 2.3, 'Gateway Backup': 12.1, 'Container Backbone': 1.4 };
const ping = panel('ping', 'Ping latency', 'CircleTrend', {
  mode: 'series-list', style: 'sparkline', format: latency, showX: true, sharedScale: true,
}, [query(Object.entries(targets).map(([target, base], index) =>
  metric(signal(base, base * 0.3, 70 + index * 80), { target }),
).join(' or '), '{{target}}')], 8, 8);

const status = panel('wireguard', 'WireGuard · handshake age', 'CircleTimeline', {
  thresholds: handshake, showAvailability: true, showLast: true, showX: true,
  series: [{ query: 1, match: [{ label: 'target', value: 'Gateway Backup' }], staleAfterSeconds: 30 }],
}, [
  query(metric('time() % 80', { target: 'Container Backbone' }), '{{target}}'),
  query(`(${metric('time() % 480', { target: 'Gateway Backup' })}) and on() (vector(time() % 240) < 198)`, '{{target}}'),
  query(metric('time() % 260', { target: 'Gateway Backbone' }), '{{target}}'),
], 12, 8, 'Simulated handshake age: OK <180 s, Warning ≥180 s, Critical ≥300 s. The backup has gaps.');

const router = panel('router', 'Router overview', 'CircleStat', {
  layout: 'grouped', columns: 3,
  items: [
    { query: 0, name: 'Router', header: true, icon: 'network', mappings: binary, link: '/projects/circlepanels-demo/dashboards/network-monitoring' },
    { query: 1, name: 'Download', group: 'Internet', format: rate, sparkline: true },
    { query: 2, name: 'Upload', group: 'Internet', format: rate, sparkline: true },
    { query: 3, name: 'CPU', group: 'Resources', format: percent, progressMax: 100 },
    { query: 4, name: 'RAM', group: 'Resources', format: percent, progressMax: 100 },
    { query: 5, name: 'Temperature', group: 'Resources', format: { unit: 'celsius', decimalPlaces: 0 } },
    { query: 6, name: 'Uptime', group: 'System', format: { unit: 'seconds' }, icon: 'clock' },
    { query: 7, name: 'RouterOS', group: 'System', valueLabel: 'version' },
    { query: 8, name: 'Latest RouterOS', group: 'System', valueLabel: 'version' },
    { query: 9, name: 'Registry', group: 'System', mappings: [{ equals: 1, text: 'Update available', state: 'warning' }] },
    { query: 10, name: 'Public IP (example)', group: 'System', valueLabel: 'public_ip' },
  ],
}, [
  query(metric(1), 'Reachability', true),
  query(metric(signal(5_320_000, 2_500_000, 88)), 'Download'),
  query(metric(signal(240_000, 200_000, 52)), 'Upload'),
  query(metric(signal(7, 4, 80)), 'CPU', true),
  query(metric(signal(24.6, 6, 240)), 'Memory', true),
  query(metric(35), 'Temperature', true),
  query(metric(172800), 'Uptime', true),
  query(metric(1, { version: '7.25.2' }), 'RouterOS installed', true),
  query(metric(1, { version: '7.25.3' }), 'RouterOS latest', true),
  query(metric(1), 'Registry', true),
  query(metric(1, { public_ip: '198.51.100.42' }), 'Public IP', true),
], 12, 11);

const devices = {
  'Synology NAS — encrypted replication and media archive': 960_285_901,
  'iPad — family network': 574_619_648,
  'MacBook Air': 65_011_712,
  'a-very-long-advertising-endpoint-without-spaces.cdn.example.invalid': 400_000,
};
const bars = panel('top-devices', 'Top devices · downloads', 'CircleBars', {
  format: bytes, sort: 'desc', top: 5,
  series: [{ query: 0, match: [{ label: 'device', value: 'MacBook Air' }], color: '#148e87' }],
}, [query(Object.entries(devices).map(([device, value]) => metric(value, { device })).join(' or '), '{{device}}', true)], 12, 8);

const containers = [
  { system: 'NAS', container: 'Prometheus', status: 1, health: 1, update: 1, cpu: 1.1, ram: 154_140_672 },
  { system: 'NAS', container: 'Perses', status: 1, health: 1, update: 0, cpu: 0.1, ram: 200_278_016 },
  { system: 'Edge', container: 'Prometheus', status: 0, health: 0, cpu: 0, ram: 0 },
  { system: 'Edge', container: 'DNS', status: 1, cpu: 0.2, ram: 21_744_000 },
];

function containerQuery(key, instant = true) {
  return query(containers.filter((row) => row[key] !== undefined).map(({ system, container, [key]: value }) =>
    metric(value, { system, container }),
  ).join(' or '), '{{container}} · {{system}}', instant);
}

const table = panel('containers', 'Containers on multiple hosts', 'CircleTable', {
  joinKeys: ['system', 'container'], sort: { column: 'host', direction: 'asc' }, summary: true,
  link: '/projects/circlepanels-demo/dashboards/server-containers?var-host={{system}}',
  columns: [
    { id: 'container', title: 'Container', source: 'label', key: 'container' },
    { id: 'host', title: 'Host', source: 'label', key: 'system', filter: true },
    { id: 'status', title: 'Status', source: 'value', query: 0, filter: true, summary: 'health', mappings: [
      { equals: 1, text: 'Running', state: 'ok' }, { equals: 0, text: 'Stopped', state: 'critical' },
    ] },
    { id: 'health', title: 'Health', source: 'value', query: 1, summary: 'health', mappings: [
      { equals: 1, text: 'Healthy', state: 'ok' }, { equals: 0, text: 'Unhealthy', state: 'critical' },
    ] },
    { id: 'update', title: 'Update', source: 'value', query: 2, filter: true, summary: 'update', mappings: [
      { equals: 1, text: 'Update available', state: 'warning' }, { equals: 0, text: 'No update reported', state: 'unknown' },
    ] },
    { id: 'cpu', title: 'CPU', source: 'value', query: 3, format: percent },
    { id: 'ram', title: 'RAM', source: 'value', query: 4, format: bytes },
  ],
}, ['status', 'health', 'update', 'cpu', 'ram'].map((key) => containerQuery(key)), 24, 11);

const dns = panel('adguard', 'AdGuard DNS · primary', 'CircleStat', {
  layout: 'grid', columns: 2,
  items: [{ query: 0, header: true, mappings: binary },
    { query: 1, format: decimal }, { query: 2, format: decimal },
    { query: 3, format: decimal }, { query: 4, format: latency }],
}, [query(metric(1), 'Primary', true), query(metric(15826), 'Queries', true),
  query(metric(44), 'Blocked', true), query(metric(0), 'Filtered', true),
  query(metric(2.32), 'Latency', true)], 8, 5);

const interfaces = panel('interfaces', 'Network interfaces · RX/TX', 'CircleTrend', {
  mode: 'series-list', format: rate, sharedScale: true,
}, [query(['eth0 RX', 'eth0 TX', 'wg0 RX', 'wg0 TX'].map((direction, index) =>
  metric(signal(1_200_000 + index * 800_000, 800_000, 48 + index * 40), { direction }),
).join(' or '), '{{direction}}')], 8, 8);

const tls = panel('tls', 'TLS certificate · validity remaining', 'CircleStat', {
  layout: 'key-value', format: { unit: 'days', decimalPlaces: 0 }, thresholds: [
    { value: 0, state: 'critical' }, { value: 7, state: 'warning' }, { value: 21, state: 'ok' },
  ],
}, [query([['Public endpoint', 16], ['Internal endpoint', 48]].map(([target, days]) => metric(days, { target })).join(' or '), '{{target}}', true)]);

const connectivity = panel('connectivity', 'Connectivity · blackbox-style probes', 'CircleTimeline', {
  showAvailability: true,
}, [query(`(${metric(1, { target: 'Primary WAN' })}) or (${metric('(time() % 390 < bool 355)', { target: 'Backup WAN' })})`, '{{target}}')], 12, 7);

const host = panel('host', 'Host overview · $host', 'CircleStat', {
  layout: 'grouped', columns: 2, items: [
    { query: 0, header: true, icon: 'host', mappings: binary },
    { query: 1, group: 'Resources', format: percent, progressMax: 100, sparkline: true },
    { query: 2, group: 'Resources', format: percent, progressMax: 100 },
    { query: 3, group: 'Resources', format: percent, progressMax: 100 },
    { query: 4, group: 'Resources', mappings: [{ equals: 52, text: '52/52', state: 'ok' }] },
  ],
}, [
  query(metric(1, { system: '$host' }), '{{system}}', true),
  query(metric(signal(1.1, 0.7, 80)), 'CPU'),
  query(metric(59.4), 'Memory', true), query(metric(12), 'Disk', true), query(metric(52), 'System services', true),
], 12, 8);

const containerHistory = panel('container-history', 'Container CPU history', 'CircleTrend', {
  mode: 'series-list', format: percent, sharedScale: true, min: 0, max: 4, showX: true,
}, [query(containers.map(({ system, container, cpu }, index) =>
  metric(signal(cpu + index * 0.4, 0.2, 60 + index * 80), { system, container }),
).join(' or '), '{{container}} · {{system}}')], 12, 9);

const containerHealth = panel('container-health', 'Container health check history', 'CircleTimeline', {
  showAvailability: true, showLast: true,
}, [containerQuery('health', false)], 12, 8);

const containerMemory = panel('container-memory', 'Container memory history', 'CircleTrend', {
  mode: 'separate', format: bytes, style: 'area', showStats: true,
}, [query(containers.map(({ system, container, ram }, index) =>
  metric(signal(ram + index * 250_000, index * 100_000, 90 + index * 80), { system, container }),
).join(' or '), '{{container}} · {{system}}')], 12, 8);

const densityComparison = [traffic(), router, bars, status, table].map(({ id, height, definition }) => {
  const { display, plugin, queries } = definition.spec;
  const variants = ['normal', 'compact'].map((density) =>
    panel(
      `${id}-${density}`,
      `${display.name} · ${density === 'compact' ? 'Compact' : 'Normal'}`,
      plugin.kind,
      { ...plugin.spec, density },
      queries,
      12,
      height,
      display.description,
    ),
  );
  return [plugin.kind, variants];
});

const examples = [
  dashboard('circlepanels-demo', 'CirclePanels Demo', [
    ['Overview and trends', [traffic(), hostResources, ping, router, bars]],
    ['Status history', [status, connectivity]],
    ['Joined inventory', [table]],
  ]),
  dashboard('network-monitoring', 'Network Monitoring · synthetic', [
    ['Router and traffic', [router, traffic('traffic', 12), hostResources, tls, dns]],
    ['Interfaces, devices and latency', [interfaces, { ...bars, width: 8 }, ping]],
    ['WireGuard and connectivity', [status, connectivity]],
  ]),
  dashboard('server-containers', 'Server & Container Monitoring · synthetic', [
    ['Host and historical resources', [host, containerHistory, containerMemory, containerHealth]],
    ['Joined inventory', [table]],
  ], [
    { kind: 'ListVariable', spec: { name: 'host', plugin: { kind: 'StaticListVariable', spec: { values: ['NAS', 'Edge'] } } } },
  ]),
  dashboard('density-comparison', 'CirclePanels · Normal vs Compact', densityComparison),
];

for (const example of examples) {
  writeFileSync(new URL(`${example.metadata.name}.json`, directory), `${JSON.stringify(example, null, 2)}\n`);
}
