# Bio — GeniAI homepage

An independently hosted reconstruction of the authorized GeniAI homepage. The published Framer markup, runtime, original imagery, fonts and animations are localized under `site/`.

The CEREBO v37 product showcase adds an interactive, lazy-loaded 3D viewer and five approved product renders below the hero. See [CEREBO showcase documentation](docs/cerebo-showcase.md) for the model pipeline, controls, performance decisions, and browser verification.

## Development and production

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The development and preview servers listen on `http://127.0.0.1:4173`. Set `PORT` to use another local port.

## Vercel

Import `xRaudra/Bio`, select the main branch and set the framework preset to Other. Use `npm run build` as the build command and `dist` as the output directory. The included `vercel.json` defines those values. No environment variables are needed. Deployment serves the homepage and its local assets from the generated static directory.

## Source and QA

- [`site/index.html`](site/index.html) contains the published homepage markup and styles.
- [`site/vendor/`](site/vendor/) contains the original localized modules, image and font assets.
- [`docs/technology.md`](docs/technology.md) describes the source layout and editing considerations.
- [`docs/reverse-engineering.md`](docs/reverse-engineering.md) records REA and browser inspection evidence.
- [`docs/asset-inventory.json`](docs/asset-inventory.json) records asset URLs, paths and checksums.
- [`docs/quality-report.md`](docs/quality-report.md) contains the iteration log and measured quality assessment.

Run `npx playwright install chromium` once if Chromium is not already installed, then `npm run compare`, `npm run test:interactions`, and `npm run compare:sections -- evidence`. The synchronized motion comparison uses `npm run compare:synchronized-motion` and `npm run compare:frames -- evidence-synchronized`. Run `npm run build` followed by `npm run test:smoke` for production smoke assertions. `npm run audit:dom` creates rendered DOM and computed CSS snapshots. `npm run record:motion` records the browser with CDP and encodes the frames using FFmpeg. Set `CHROME_PATH` to the path of an installed Chrome executable if desired. `WIDTHS` controls the visual comparison viewport list and `EVIDENCE_DIR` controls the location of screenshot artifacts.

This repository covers the homepage only. Navigation and download calls to action resolve to local homepage sections. Unconfigured third-party, social, and policy destinations are disabled. Changes to generated component markup may also require updating its associated hydrated component module. The initial implementation remains available in Git history.

