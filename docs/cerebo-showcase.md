# CEREBO v37 product showcase

The homepage now contains a self-contained CEREBO showcase immediately below the existing hero. Its background, typography, rounded white panels, and blue controls follow the established visual language. The existing Framer content continues below the showcase. The section is addressable at `/#cerebo-showcase`.

## Source assets and model fidelity

- Model source: `CEREBO_v37_reference_match.blend`.
- Original five renders: `CEREBO_v37_01_side_three_quarter.png`, `CEREBO_v37_02_display.png`, `CEREBO_v37_03_sensor.png`, `CEREBO_v37_04_side_profile.png`, `CEREBO_v37_05_opposite.png`.
- The GLB contains the 69 visible v37 product objects, evaluated at their render modifier levels. Superseded hidden parts, studio cameras, and lights were excluded. Blender's 0.01 meter scene-unit scale is applied to the geometry.
- The export preserves all 107,555 evaluated triangles. Compatible primitives are joined into 23 mesh groups for faster rendering. One pair of identical material definitions is deduplicated, leaving 18 unique materials. The original LCD image is embedded, vector logos remain geometric, and the PBR color, metallic, roughness, clearcoat, emission, IOR, and transmission parameters are retained. Blender procedural noise/bump nodes are retained in the editable original; the web export uses the supported glTF PBR parameters and studio lighting rather than baked procedural micro-bump maps.
- GLB geometry is Meshopt compressed with 16-bit positions, 12-bit normals, and 14-bit UVs. The final file is 738,440 bytes, with zero errors and zero warnings from glTF Validator.
- Product renders are derived exclusively from the five v37 PNGs. Transparent padding is cropped, full gallery views use lossless WebP, and smaller WebP thumbnails reduce costs. Source filenames and SHA-256 checksums are recorded in `site/cerebo/assets/v37-sources.json`.

## Interactive viewer

The Three.js viewer supports damped pointer orbit, mobile horizontal touch drag, smoothly animated rotate/zoom buttons, keyboard orbit and zoom, reset, and a gentle scroll-driven yaw. User input temporarily takes priority over scrolling. Reduced-motion settings suppress passive rotation and camera tweening. The original gallery renders remain available with a static fallback when WebGL2 is unavailable.

The initial homepage load is lightweight: the viewer bundle and GLB load only when the showcase nears the viewport or the user requests 3D. Data-saving connections begin with the poster. The renderer stops producing frames offscreen and when a still view is selected; mobile pixel density is capped at 1.25. All assets and the decoder are served from the site's own origin.

## Source and reproducibility

- `src/cerebo/viewer.js`: editable camera, lighting, rendering, and interaction logic.
- `site/cerebo/boot.js`: lazy mount, gallery, fallback, and independent hydration integration.
- `site/cerebo/showcase.css`: responsive, scoped styles.
- `site/cerebo/assets/`: versioned GLB, approved render derivatives, and asset metadata.
- `scripts/export-cerebo.py` and `scripts/prepare-cerebo-renders.py`: read-only source asset conversion.
- `scripts/test-cerebo.cjs`: browser verification of desktop/tablet/mobile controls, touch, keyboard, reduced motion, fallback, and offscreen rendering.

The original editable Blender file remains in the supplied asset directory. No changes are saved by the export command. To regenerate the model, run Blender with that file in the background and execute `scripts/export-cerebo.py` with an output GLB and camera metadata destination. Then join and compress the export using the pinned glTF Transform CLI 4.5.1:

```sh
npx --yes @gltf-transform/cli@4.5.1 join raw.glb joined.glb --keepNamed false --keepMeshes false
npx --yes @gltf-transform/cli@4.5.1 meshopt joined.glb CEREBO_v37.glb --level high --quantize-position 16 --quantize-normal 12 --quantize-texcoord 14
npx --yes @gltf-transform/cli@4.5.1 validate CEREBO_v37.glb
```

Install the repository dependencies with `npm ci`, then run `npm run build` and `npm run test:cerebo`. The build generates the self-hosted viewer bundle and copies the static site into `dist/`. Set `CHROME_PATH` to the desired Chrome executable, or install Playwright's Chromium browser. Set `REPLICA_URL` to test an already deployed production site instead of the local build.

## Release verification

- Production build passed using the pinned package versions.
- All five viewer scenarios passed in Chromium: 1440 px desktop, 768 px tablet, 390 px touch/mobile, reduced-motion mobile, and disabled-WebGL fallback.
- All eight existing homepage regression widths passed, from 375 px through 1920 px. Navigation/menu, pricing, FAQ, cookie controls, horizontal overflow, resource loading, and JavaScript exception checks passed.
- Actual mouse and CDP touch drags changed camera azimuth, keyboard orbit worked, zoom controls changed camera distance, the scroll position changed turntable yaw, and all five reference render selectors worked. Desktop-to-mobile responsive resizing retained a single mounted viewer.
- No external resource requests or failed assets occurred. The GLB was fetched once when needed on each normal test; the viewer stopped rendering offscreen. Normal WebGL tests reported no console errors.
- The display-disabled/WebGL-disabled test used the render gallery without loading the GLB. The existing Framer liquid-background component reports a caught WebGL-unavailable console error in that deliberately disabled configuration; the new showcase and page remain usable.
- The optimized model reduced measured rendering draw calls from 138 (before compatible mesh joins) to 46 (including the transparent material pass). The model retains all 107,555 evaluated triangles.
- The verification uses desktop Chromium with mobile-sized touch emulation. Individual physical mobile GPUs and Safari/Firefox performance were not measured.
  
Detailed machine-readable results are in `docs/qa/cerebo/`.
`nThe loading regression test delays an unrelated homepage image by 15 seconds and verifies that the showcase mounts before that request completes.
