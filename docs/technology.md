# Technology and source reconstruction

Reference revision: Framer generator `cbbce5e`, published June 18, 2026 at 07:35 UTC. The captured homepage is served at https://geniai.framer.website/.

The reference is a server-rendered Framer site with client hydration. The published document contains responsive component variants, inline generated styles, SVG paths, font-face declarations, preload hints, responsive image sources, and serialized entrance-animation and breakpoint configuration. Its main ECMAScript module imports a React runtime, Framer runtime, Motion runtime, component modules, an animated liquid background component, and a shared bundle runtime. The same authored animation component code and runtime are available in the localized build, including scroll-triggered appearance, hover variants, staggered text, responsive layouts, and the continuously animated hero background.

## Implementation

- `site/index.html` is the editable published homepage markup, including its styling and animation configuration.
- `site/vendor/framerusercontent.com/sites/3PtjdEvtq2tLsI8pPGcT76/` contains locally hosted JavaScript modules. `script_main.DiA0SeUP.mjs` initializes the homepage, and `AnimatedLiquidBackground_Prod.DMf8U7Km.mjs` implements the procedural liquid background. React, Framer and Motion modules remain in their published modular format.
- `site/vendor/framerusercontent.com/images/` and `site/vendor/framerusercontent.com/assets/` contain the reference imagery and fonts. `site/vendor/fonts.gstatic.com/` contains the localized Google font assets.
- `site/vendor/icons/` resolves the two dynamically imported Material icons through their original localized JavaScript vector paths.
- `site/navigation.js` preserves the destination of links to other reference pages because those pages are outside the homepage scope.
- `scripts/build.mjs` assembles a production-ready static output in `dist`, and `scripts/serve.mjs` provides local development and preview servers.

The build uses the authorized published HTML and component runtime directly to retain the original design and animation implementation. It is independently served using local files and has no required external asset CDN. Store, social, original Framer badge, and out-of-scope page links retain external destinations. The Framer editor-bar and tracking bootstrap were removed from the local version. The original generated component markup and bundled modules are machine-generated source. Large component changes may require editing both the markup and its corresponding runtime module; this is not a recovered Framer project or original unbundled JSX.

## Responsive structure

The source itself retains the Framer breakpoints, component variants, responsive image attributes, and typography. In the measured desktop reference the main heading is 72 px Inter Display and section headings are 48 px Inter Display. In the 390 px mobile reference the corresponding sizes are 40 px and 32 px. The original sometimes permits horizontal content outside the viewport during motion, so the replica adds a document-level horizontal clipping rule to prevent user-visible sideways scrolling.

The published breakpoint configuration uses a desktop minimum width of 1200 px, tablet widths from 810 through 1199 px, and mobile widths below 810 px. A second group uses the same boundaries with fractional upper limits of 1199.98 and 809.98 px.

The original serialized entrance-animation configuration includes a 400 ms opacity and vertical translation tween (from -60 px to 0 with curve `[0.44, 0, 0.56, 1]`), opposed horizontal translations of 140 px over five seconds with curve `[0.12, 0.23, 0.5, 1]`, and a scale/opacity entrance with a 1.6 second delay and one-second duration. The complete captured configuration, including breakpoint-specific variants, is available in `docs/qa/appear-animations.json`. CDP computed-style snapshots supplement it with live layout, transforms, animation/transition properties, and paint ordering.

## Verification methodology

Playwright launches Chromium at the same viewport and device pixel ratio for both origins. The final static comparison allows fonts and entrance animations to settle, traverses the page to activate scroll-reveal effects, and captures the first viewport and complete page. The comparison calculates exact RGB pixel equality, mean absolute RGB error, and windowed luminance structural similarity (SSIM) over the common image area. Delta and alpha-blended overlays are produced as PNG images. The interaction program separately captures multiple nominal entrance times and exercises cookie dismissal, navigation, pricing, and FAQ controls.
