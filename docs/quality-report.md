# GeniAI homepage fidelity report

**Final measured weighted score: 9.946/10** (acceptance threshold: 9.7/10).

The score uses the requested category weights with measurements from the final production candidate. Each category converts its specified observed metric or pass fraction to a ten-point scale. Original and replica are compared with Chromium 159 at device scale factor 1. SSIM is computed on 8×8 luminance windows over the common image area. Exact pixel agreement and mean absolute RGB differences are also retained in the evidence.

## Weighted assessment

| Criterion | Weight | Score | Evidence |
|---|---:|---:|---|
| Layout, dimensions and spacing | 15% | 10.000 | 72/72 headings match text and measured geometry within 1.5 px, 8/8 document heights match |
| Original assets and illustrations | 15% | 10.000 | 8/8 offline production runs have zero blocked external assets, HTTP errors or broken visible images |
| Backgrounds, gradients and visual effects | 15% | 9.947 | Mean settled hero SSIM 0.994721 across eight widths |
| Animation accuracy and timing | 15% | 9.969 | Mean SSIM 0.996927 across twelve virtual-clock entrance frames |
| Typography and colors | 10% | 10.000 | 72/72 sampled headings match computed font, size, weight and foreground color |
| Scroll-triggered effects | 10% | 9.784 | Mean full-page SSIM 0.989449; six synchronized scroll frames mean SSIM 0.967283 |
| Hover effects and interactions | 10% | 9.801 | 8/8 functional checks, mean interaction screenshot SSIM 0.960163 |
| Responsive behavior | 10% | 10.000 | 8/8 production widths pass and prohibit horizontal scrolling; 8/8 page heights match |

**Weighted total: 9.946/10.**

## Responsive visual comparison

| Viewport | Page height original / replica | Hero SSIM | Full SSIM | Full mean RGB error | Offline smoke |
|---:|---:|---:|---:|---:|---|
| 1920px | 13131 / 13131 | 0.993688 | 0.993492 | 0.561 | Pass |
| 1440px | 13131 / 13131 | 0.995534 | 0.995903 | 0.352 | Pass |
| 1280px | 13131 / 13131 | 0.995916 | 0.997152 | 0.248 | Pass |
| 1024px | 16006 / 16006 | 0.995553 | 0.950392 | 3.660 | Pass |
| 768px | 18872 / 18872 | 0.995849 | 0.993837 | 0.502 | Pass |
| 430px | 17559 / 17559 | 0.990321 | 0.994479 | 0.456 | Pass |
| 390px | 17584 / 17584 | 0.994913 | 0.995217 | 0.422 | Pass |
| 375px | 17575 / 17575 | 0.995996 | 0.995118 | 0.500 | Pass |

## Iteration history

The first two runs did not exercise every category of the requested rubric. Their weighted lower bounds conservatively award zero for unmeasured categories and count only tested viewports. This preserves the difference between measured evidence and an unsupported full score.

| Iteration | Previous score | Changes and issues | Mean hero / full SSIM | Weighted score |
|---|---|---|---:|---:|
| 1 | Not scored | Localized original markup, images, fonts and modules; tested 1440 and 390. A missing dynamic badge module and external icon loading were found. | 0.953613 / 0.994407 | 1.481 lower bound |
| 2 | 1.481 lower bound | Resolved dynamic badge and icon dependencies; removed remote editor bootstrap; compared all eight widths. Variable entrance phase and transient horizontal overflow remained. | 0.962260 / 0.990941 | 6.747 lower bound |
| 3 | 6.747 lower bound | Added horizontal clipping, preserved homepage navigation destinations, allowed animations to settle, verified equivalent virtual-clock phases, ran production offline and interaction checks, and recorded motion. | 0.994721 / 0.989449 | 9.946 |

## Animation and interaction observations

The synchronized entrance screenshots sampled 0, 400, 800, 1600, 2400 and 4000 ms at widths 1440 and 390, with mean SSIM 0.996927. Scroll phases at 100, 400 and 800 ms had mean SSIM 0.967283. The original and replica use the same captured Framer motion and liquid-background implementation. Uncontrolled wall-clock entrance screenshots varied because network load and software-rendering speed differed; those images are retained alongside the synchronized samples. The lowest final full-page SSIM was at 1024 px, where animation states during the long screenshot were different despite identical measured heading positions.

Actual functional checks:
- 1440px cookie dismissed: Pass.
- 1440px pricing monthly and yearly values: Pass.
- 1440px FAQ expanded: Pass.
- Desktop Features link destination: Pass.
- 390px cookie dismissed: Pass.
- 390px pricing monthly and yearly values: Pass.
- 390px FAQ expanded: Pass.
- Mobile navigation opened: Pass.

The desktop FAQ changes from `Big Closed` (88 px) to `Big Open` (260 px). On mobile the variant changes from `Small Closed` (92.8125 px) to `Small Open` (322.8125 px). Monthly and yearly plan values match the reference. The first desktop price screenshot pair is sensitive to different post-navigation scroll positions; its lower SSIM is retained in the interaction category instead of discarded.

Four CDP screencast recordings were produced from the actual pages, with per-frame source timestamps and MP4 outputs.
- reference at 1440 px: 94 captured frames over 11.01 seconds.
- replica at 1440 px: 175 captured frames over 9.54 seconds.
- reference at 390 px: 191 captured frames over 7.81 seconds.
- replica at 390 px: 203 captured frames over 6.72 seconds.

## REA, DOM and assets

REA production MCP diagnostic passed: 288 tools and 6 prompts enumerated, package/catalog identity verified, live stdio request passed. Earlier startup attempts timed out under the default deadline; a documented 180-second deadline resolved the issue.

Chrome DevTools Protocol snapshots contain rendered DOM structure, layout bounds, paint order and 52 computed CSS properties for each captured layout node.
- reference at 1440 px: 2645 DOM nodes and 2196 layout nodes.
- replica at 1440 px: 2638 DOM nodes and 2196 layout nodes.
- reference at 390 px: 2283 DOM nodes and 1880 layout nodes.
- replica at 390 px: 2276 DOM nodes and 1880 layout nodes.

177 remote resources were retrieved and localized, in addition to two local icon import wrappers. The inventory records paths and SHA-256 checksums. Five attempted source-development-path candidates returned 403 but were never required by the running homepage. The production browser was tested with every non-local request blocked; all eight widths passed with zero blocked requests, HTTP errors, broken visible images and page exceptions.

## Production and deployment

`npm run build` completed, producing `dist/index.html` and its local dependency tree. Eight offline production-browser smoke tests passed. The two original visual reference page variants have identical captured layout-node counts to the replica. The previous Bio implementation is preserved in Git history at `4787e49`; the initial localized reconstruction commit is `bfc6de1`.

For Vercel, import the Bio repository, choose the Other framework preset, use `npm run build`, and publish `dist`. The checked-in `vercel.json` contains these settings. No application environment variables are required. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)

The homepage is independent, with its original authorized media and runtime stored locally. Links to pages outside the homepage scope target the original site routes. The source is the published Framer document and generated modules rather than an original Framer editor project. Browser verification was conducted using Chromium desktop and mobile-sized viewports; Safari and Firefox were outside the measured browser environment.

## Evidence files

The evidence bundle contains comparison and overlay PNGs at all eight widths, section crops at 1440 and 390, initial and intermediate comparison data, synchronized entrance/scroll screenshots, ordinary-time interaction screenshots, motion recordings, CDP DOM and computed-style captures, asset inventory, REA inspection and diagnostic summaries, and the production smoke report. The QA JSON summaries are also committed in `docs/qa/`.
