import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const schema = 'schemas/panels/circle-links/circle-links.cue';
const example = JSON.parse(readFileSync(new URL('../examples/circlelinks-demo.json', import.meta.url), 'utf8'));

function vet(plugin, rejectedField) {
  const { status, stderr, error } = spawnSync('cue', ['vet', '-c', schema, 'json:', '-'], {
    cwd: new URL('../', import.meta.url),
    input: JSON.stringify(plugin),
    encoding: 'utf8',
  });
  if (error) throw error;
  if (rejectedField) {
    assert.equal(status, 1, stderr);
    assert.ok(stderr.includes(`${rejectedField}:`), stderr);
  } else {
    assert.equal(status, 0, stderr);
  }
}

function plugin(spec) {
  return { kind: 'CircleLinks', spec };
}

function withLinks(...links) {
  return plugin({ groups: [{ links }] });
}

test('CircleLinks example panels validate and have no queries', () => {
  const panels = Object.values(example.spec.panels);
  assert.deepEqual(panels.map(({ spec }) => spec.plugin.spec.layout), ['grid', 'list']);
  for (const { spec } of panels) {
    assert.equal(spec.queries, undefined);
    vet(spec.plugin);
  }
});

test('CircleLinks accepts empty specs, empty groups and local references', () => {
  vet(plugin({}));
  vet(plugin({ groups: [] }));
  vet(withLinks());
  vet(withLinks(...['/', '../dashboards/demo', 'demo', '?refresh=off', '#heading', 'http://localhost:3000/']
    .map((url) => ({ name: 'Link', url }))));
});

test('CircleLinks rejects unsupported URL forms', () => {
  for (const url of ['javascript:alert(1)', 'data:text/plain,data', 'ftp://example.org/', '//example.org/', 'https:///example.org/',
    'https://user:pass@example.org/', '/\\example.org/', '/bad\u00A0path', '']) {
    vet(withLinks({ name: 'Link', url }), 'spec.groups.0.links.0.url');
  }
});

test('CircleLinks rejects incomplete links and unsupported options', () => {
  vet(withLinks({ name: 'Link' }), 'spec.groups.0.links.0.url');
  vet(withLinks({ url: '/' }), 'spec.groups.0.links.0.name');
  vet(withLinks({ name: 'Link', url: '/', icon: 'unknown' }), 'spec.groups.0.links.0.icon');
  vet(withLinks({ name: 'Link', url: '/', openInNewTab: 'yes' }), 'spec.groups.0.links.0.openInNewTab');
  vet(plugin({ layout: 'table' }), 'spec.layout');
  vet(plugin({ series: [] }), 'spec.series');
});
