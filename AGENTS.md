# CirclePanels: repository guidelines

These guidelines apply throughout the repository. CirclePanels contains five compact, passive monitoring panels in a shared Perses module. Changes should make metrics easier to scan and preserve usability at narrow panel widths.

## Mobile-first design

- Consider how every change will work at **280–450 CSS pixels of panel width**. Base layouts on the panel width rather than the browser viewport. Use CSS Grid, Flexbox, and container queries. Make sure long numbers, units, and labels remain readable and can wrap.
- Perses sets the outer panel size. Use the shared panel frame with vertical scrolling for overflow. Do not rely on automatic height adjustment. Avoid horizontal overflow, nested cards, oversized values, redundant legends, and crowded axis labels.
- Reuse components from `src/components/` and panel design tokens from `src/theme/panels.css`. Follow the Perses light or dark theme. Keep numeric values neutral. Use green for healthy, orange for warnings or updates, red for critical, and gray for unknown, missing, or stale data. Give series distinguishable colors and communicate status with text or symbols as well as color.
- Use native SVG for new charts. Limit the number of DOM nodes and the size of paths based on the available width. Do not add a charting library, continuous animations, or one SVG node per raw sample.

## Passive charts and touch gestures

- Vertical scrolling must work over charts, bars, and legends. Preserve `touch-action: pan-y pinch-zoom` in the relevant areas and allow browser pinch-to-zoom. A panel cannot override gesture restrictions imposed by its parent Perses grid.
- Do not add brush, drag, or wheel zoom, pointer capture, or drag-to-select time ranges. Do not intercept normal scrolling with touch or pointer handlers or `preventDefault()`. Visualizations must not change the global dashboard time range.
- Links and optional details should activate only through an intentional tap, click, or keyboard action. Use native links or buttons and make keyboard focus visible. Scrolling must not activate them.

## Data and configuration

- Target Perses 0.55.1. Use the official query context, time range and theme integration, and SDK functions for units and calculations. Perses handles data access, dashboard variables, refresh, and proxying. Do not add direct datasource requests, polling intervals, or background services.
- Reuse `src/hooks/usePanelData.ts` and the shared data and display helpers in `src/utils/`. Query indexes follow the configured order, even when some results are empty or fail. Use label keys and values as part of series identity. Display names, truncation, and sort order are not identities.
- Distinguish zero, missing samples, query errors, unknown statuses, and stale data. Do not display `NaN` or infinite values. Measure staleness against the selected time range. Do not report availability without data coverage.
- Preserve peaks, critical states, and gaps when reducing data for display. Calculate metrics from the complete query results. Preserve join and conflict resolution behavior when changing CircleTable. Missing status or registry information does not indicate a healthy state.
- Keep TypeScript, CUE, visual editors, examples, and documentation in sync when changing options. Preserve existing fields and sensible defaults unless the task explicitly changes them. Register new panels in the same module: update `package.json`, the federation exports in `rsbuild.config.ts`, the panel exports, and the CUE schemas together.
- Render labels and JSON values as text. Do not render untrusted HTML or execute user-supplied code. Use the shared link helpers to encode templates and validate URL schemes. Do not add credentials, external scripts, fonts, or icon CDNs to plugins or examples.

## Tests, tools, and releases

- The repository owner runs browser, touch, and Perses integration tests. Do not download, install, or start browsers or test servers for this purpose. When changing the UI, document the cases requiring manual testing, especially panel widths of 280, 320, 360, and 400 px, both light and dark mode, and scroll gestures.
- Local downloads, installations (including package manager and browser caches), and starting additional services require explicit advance approval. Use tools that are already available. Use the unit tests and the existing GitHub workflow for automated checks. Report a check as passed only if it ran successfully.
- Build installable archives only with `percli plugin build`. Pin GitHub Actions to full commit SHAs. Run pull request checks without write access or secrets. Attach assets only to an existing, published release with the matching version and only after all checks pass. Do not automatically create tags or commits on the main branch.
