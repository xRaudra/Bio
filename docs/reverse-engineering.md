# Reverse engineering record

## Reference and toolkit

- Homepage: https://geniai.framer.website/
- Requested toolkit: https://github.com/xRaudra/Reverse-Engineering
- Cloned toolkit source commit: `1f49f57d26745f3288f54b84fb5fb453f8c9263d`
- Original Bio baseline: `4787e49` (`Build responsive GeniAI-inspired homepage for Vercel`), following initial commit `2795cd9`.
- Browser: Chromium (Chrome 159.0.8154.113, device scale factor 1).
- REA installed release: `rea-agents@7.2.0` using Node 24.24.0. The source checkout describes REA 6.0.0. The published release was used for the actual browser tooling.

The toolkit source was cloned and read without changing it. Its browser observation and website script-export documents describe CDP target discovery, DOM and accessibility inspection, script capture, network observations, and screenshot comparison. The REA CLI was installed into a separate workspace along with Playwright and Sharp. The host's Node 25 was unsupported by REA, so a local Node 24 runtime was installed.

## REA execution

An isolated Chrome user-data directory was launched on a loopback CDP port. The following commands actually executed against the live reference page:

```sh
rea list-browser-targets http://127.0.0.1:9222 --json
rea inspect-web-page http://127.0.0.1:9222 928CF1E16453CB41387361642FA049EB --observation-ms 1500 --include-accessibility-text --include-script-sources --json
```

Target discovery returned evidence `ev_bb14d683579d93a8ac91943b49af9b0224242705cafd5177e27478a4ccd3e2eb` for the GeniAI homepage. Inspection returned parent evidence `ev_ef80753d326caf277c9ed7232e0543f692e89e92874ed436afb37af800c5c54b` and counted 2,286 DOM nodes, 1,874 accessibility nodes, 6 same-origin scripts, and 140 DOM metadata URLs. Attach-window observation excluded earlier requests and cross-origin sources by default. Playwright captured requested public CDN resources during actual page navigation and provided supplemental computed layout information, full screenshots, and interaction observations.

The production stdio MCP diagnostics were run using the installed release. Its tool inventory exposed 288 tools and six prompts. See the accompanying evidence and quality report for the final status of the MCP diagnostic.

## Localization process

The public HTML document was downloaded, and its Framer asset, font, image, and module URLs inventoried. Module imports were followed and the required resources were placed in the local `site/vendor` tree. Absolute resource URLs were rewritten to same-origin paths. A subsequent Playwright network inspection detected a missing dynamically loaded badge module and two remote Material icon imports. Those dependencies were retrieved, their paths localized, and the editor-bar bootstrap disabled. The initial five failed static-source candidates were strings pointing to package-development paths on the CDN and were absent from actual successful page resource requests.

The manifest `asset-inventory.json` lists retrieved URLs, local resource paths, local byte counts, and digests. The final browser QA evidence records request URLs, statuses, JavaScript errors, broken visible images, and computed dimensions per viewport.
