import { describe, expect, it } from 'vitest';
import { launcherHref } from './url';

describe('launcherHref', () => {
  it.each([
    'https://example.org:9443/path?view=1#heading', 'http://127.0.0.1:8080/', 'https://[::1]:9443/', '/',
    '/projects/demo/dashboards/network', './network', '../other', 'network', '?refresh=off', '#heading',
  ])('accepts %s', (url) => {
    expect(launcherHref(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', 'data:text/plain,example', 'ftp://example.org',
    ' javascript:alert(1)', '//example.org', '/\\example.org', 'https:///example.org', 'https://', 'https://example.org:99999',
    'https://user:pass@example.org/', 'https://@example.org/', '/bad\u00A0path', '/space here', '',
  ])('rejects %s', (url) => {
    expect(launcherHref(url)).toBeUndefined();
  });
});
