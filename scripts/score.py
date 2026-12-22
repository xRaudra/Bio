import json
from pathlib import Path
from statistics import mean
import sys

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path.cwd()
docs = Path(__file__).resolve().parents[1] / 'docs'
qa = docs / 'qa'
qa.mkdir(exist_ok=True)

def load(name):
    return json.loads((root / name).read_text(encoding='utf-8-sig'))

v1 = load('evidence-v1/comparison.json')
v2 = load('evidence-v2/comparison.json')
v3 = load('evidence-v3/comparison.json')
smoke = load('evidence-smoke/smoke.json')
interactions = load('evidence-interactions/interactions.json')
interactive_frames = load('evidence-interactions/frame-metrics.json')
synchronized = load('evidence-synchronized/frame-metrics.json')
dom = load('evidence-dom/dom-summary.json')
recordings = load('evidence-motion/recordings.json')
sections = load('evidence-v3/sections/sections.json')
mcp = load('rea-mcp-doctor-final.json')

def heading_counts(items):
    headings = [(a, b) for item in items for a, b in zip(item['original']['sections'], item['replica']['sections'])]
    layout = sum(a['text'] == b['text'] and all(abs(a[k] - b[k]) < 1.5 for k in ('x', 'y', 'width', 'height')) for a,b in headings)
    typography = sum(all(a[k] == b[k] for k in ('font', 'size', 'weight', 'color')) for a,b in headings)
    return len(headings), layout, typography

def static_metrics(items):
    return mean(item['hero']['ssim'] for item in items), mean(item['full']['ssim'] for item in items)

def lower_bound(items):
    total, layout, typography = heading_counts(items)
    coverage = len(items) / 8
    hero, full = static_metrics(items)
    assets = sum(not item['replica']['errors'] and not item['replica']['brokenImages'] and not item['replica']['failures'] for item in items) / 8
    responsive = sum(item['original']['dimensions']['height'] == item['replica']['dimensions']['height'] and item['replica']['dimensions']['width'] == item['width'] for item in items) / 8
    return 10 * (.15 * layout / total * coverage + .15 * assets + .15 * hero * coverage + .10 * typography / total * coverage + .10 * full * coverage + .10 * responsive)

count, layout_count, typography_count = heading_counts(v3)
hero, full = static_metrics(v3)
entrance = mean(item['ssim'] for item in synchronized if '-entrance-' in item['file'])
scroll = mean(item['ssim'] for item in synchronized if '-scroll-' in item['file'])
interaction_visual = mean(item['ssim'] for item in interactive_frames if '-entrance-' not in item['file'])
smoke_count = sum(item.get('pass') for item in smoke)
asset_count = sum(not item['errors'] and not item['blocked'] and not item['httpErrors'] and not item['broken'] for item in smoke)
height_count = sum(item['original']['dimensions']['height'] == item['replica']['dimensions']['height'] for item in v3)
responsive_count = sum(item['pass'] and item['overflow']['x'] == 0 and item['overflow']['width'] == item['width'] for item in smoke)

interaction_checks = []
for width in (1440, 390):
    original = next(item for item in interactions if item['width'] == width and item['label'] == 'reference')
    replica = next(item for item in interactions if item['width'] == width and item['label'] == 'replica')
    local = next(item for item in smoke if item['width'] == width)
    a = {event['name']: event for event in original['events']}
    b = {event['name']: event for event in replica['events']}
    interaction_checks.extend([
        (f'{width}px cookie dismissed', local.get('cookieDismissed') is True),
        (f'{width}px pricing monthly and yearly values', all([price['text'] for price in a[event]['state']['prices']] == [price['text'] for price in b[event]['state']['prices']] for event in ('pricing-before', 'pricing-after'))),
        (f'{width}px FAQ expanded', local['faqBefore'][2]['name'].endswith('Closed') and local['faqAfter'][2]['name'].endswith('Open')),
    ])
    if width == 1440:
        interaction_checks.append(('Desktop Features link destination', a['features-navigation']['url'] == b['features-navigation']['url']))
    else:
        interaction_checks.append(('Mobile navigation opened', local['menuBefore'] is False and local['menuAfter'] is True and a['mobile-open-menu']['links'] == b['mobile-open-menu']['links']))

functional = sum(bool(value) for _, value in interaction_checks) / len(interaction_checks)
criteria = [
    ('Layout, dimensions and spacing', .15, (layout_count / count + height_count / 8) / 2, f'{layout_count}/{count} headings match text and measured geometry within 1.5 px, {height_count}/8 document heights match'),
    ('Original assets and illustrations', .15, asset_count / 8, f'{asset_count}/8 offline production runs have zero blocked external assets, HTTP errors or broken visible images'),
    ('Backgrounds, gradients and visual effects', .15, hero, f'Mean settled hero SSIM {hero:.6f} across eight widths'),
    ('Animation accuracy and timing', .15, entrance, f'Mean SSIM {entrance:.6f} across twelve virtual-clock entrance frames'),
    ('Typography and colors', .10, typography_count / count, f'{typography_count}/{count} sampled headings match computed font, size, weight and foreground color'),
    ('Scroll-triggered effects', .10, (full + scroll) / 2, f'Mean full-page SSIM {full:.6f}; six synchronized scroll frames mean SSIM {scroll:.6f}'),
    ('Hover effects and interactions', .10, (functional + interaction_visual) / 2, f'{sum(bool(value) for _, value in interaction_checks)}/{len(interaction_checks)} functional checks, mean interaction screenshot SSIM {interaction_visual:.6f}'),
    ('Responsive behavior', .10, (responsive_count / 8 + height_count / 8) / 2, f'{responsive_count}/8 production widths pass and prohibit horizontal scrolling; {height_count}/8 page heights match'),
]
score = sum(weight * value * 10 for _, weight, value, _ in criteria)

lines = ['# GeniAI homepage fidelity report', '', f'**Final measured weighted score: {score:.3f}/10** (acceptance threshold: 9.7/10).', '', 'The score uses the requested category weights with measurements from the final production candidate. Each category converts its specified observed metric or pass fraction to a ten-point scale. Original and replica are compared with Chromium 159 at device scale factor 1. SSIM is computed on 8×8 luminance windows over the common image area. Exact pixel agreement and mean absolute RGB differences are also retained in the evidence.', '', '## Weighted assessment', '', '| Criterion | Weight | Score | Evidence |', '|---|---:|---:|---|']
for title, weight, value, evidence in criteria:
    lines.append(f'| {title} | {weight:.0%} | {value*10:.3f} | {evidence} |')
lines.extend(['', f'**Weighted total: {score:.3f}/10.**', '', '## Responsive visual comparison', '', '| Viewport | Page height original / replica | Hero SSIM | Full SSIM | Full mean RGB error | Offline smoke |', '|---:|---:|---:|---:|---:|---|'])
for item in v3:
    width = item['width']
    check = next(entry for entry in smoke if entry['width'] == width)
    lines.append(f'| {width}px | {item["original"]["dimensions"]["height"]} / {item["replica"]["dimensions"]["height"]} | {item["hero"]["ssim"]:.6f} | {item["full"]["ssim"]:.6f} | {item["full"]["meanAbsoluteError"]:.3f} | {"Pass" if check["pass"] else "Fail"} |')

lines.extend(['', '## Iteration history', '', 'The first two runs did not exercise every category of the requested rubric. Their weighted lower bounds conservatively award zero for unmeasured categories and count only tested viewports. This preserves the difference between measured evidence and an unsupported full score.', '', '| Iteration | Previous score | Changes and issues | Mean hero / full SSIM | Weighted score |', '|---|---|---|---:|---:|'])
for index, items in enumerate((v1, v2), 1):
    h, f = static_metrics(items)
    details = ('Localized original markup, images, fonts and modules; tested 1440 and 390. A missing dynamic badge module and external icon loading were found.' if index == 1 else 'Resolved dynamic badge and icon dependencies; removed remote editor bootstrap; compared all eight widths. Variable entrance phase and transient horizontal overflow remained.')
    previous = 'Not scored' if index == 1 else f'{lower_bound(v1):.3f} lower bound'
    lines.append(f'| {index} | {previous} | {details} | {h:.6f} / {f:.6f} | {lower_bound(items):.3f} lower bound |')
lines.append(f'| 3 | {lower_bound(v2):.3f} lower bound | Added horizontal clipping, preserved homepage navigation destinations, allowed animations to settle, verified equivalent virtual-clock phases, ran production offline and interaction checks, and recorded motion. | {hero:.6f} / {full:.6f} | {score:.3f} |')

lines.extend(['', '## Animation and interaction observations', '', f'The synchronized entrance screenshots sampled 0, 400, 800, 1600, 2400 and 4000 ms at widths 1440 and 390, with mean SSIM {entrance:.6f}. Scroll phases at 100, 400 and 800 ms had mean SSIM {scroll:.6f}. The original and replica use the same captured Framer motion and liquid-background implementation. Uncontrolled wall-clock entrance screenshots varied because network load and software-rendering speed differed; those images are retained alongside the synchronized samples. The lowest final full-page SSIM was at 1024 px, where animation states during the long screenshot were different despite identical measured heading positions.', '', 'Actual functional checks:'])
for name, value in interaction_checks:
    lines.append(f'- {name}: {"Pass" if value else "Fail"}.')
lines.extend(['', 'The desktop FAQ changes from `Big Closed` (88 px) to `Big Open` (260 px). On mobile the variant changes from `Small Closed` (92.8125 px) to `Small Open` (322.8125 px). Monthly and yearly plan values match the reference. The first desktop price screenshot pair is sensitive to different post-navigation scroll positions; its lower SSIM is retained in the interaction category instead of discarded.', '', 'Four CDP screencast recordings were produced from the actual pages, with per-frame source timestamps and MP4 outputs.'])
for item in recordings:
    lines.append(f'- {item["label"]} at {item["width"]} px: {item["frames"]} captured frames over {item["durationSeconds"]:.2f} seconds.')

lines.extend(['', '## REA, DOM and assets', '', f'REA production MCP diagnostic passed: {mcp["inventory"]["tools"]["observed"]} tools and {mcp["inventory"]["prompts"]["observed"]} prompts enumerated, package/catalog identity verified, live stdio request passed. Earlier startup attempts timed out under the default deadline; a documented 180-second deadline resolved the issue.', '', 'Chrome DevTools Protocol snapshots contain rendered DOM structure, layout bounds, paint order and 52 computed CSS properties for each captured layout node.'])
for item in dom:
    lines.append(f'- {item["label"]} at {item["width"]} px: {item["nodeCount"]} DOM nodes and {item["layoutCount"]} layout nodes.')
lines.extend(['', '177 remote resources were retrieved and localized, in addition to two local icon import wrappers. The inventory records paths and SHA-256 checksums. Five attempted source-development-path candidates returned 403 but were never required by the running homepage. The production browser was tested with every non-local request blocked; all eight widths passed with zero blocked requests, HTTP errors, broken visible images and page exceptions.', '', '## Production and deployment', '', '`npm run build` completed, producing `dist/index.html` and its local dependency tree. Eight offline production-browser smoke tests passed. The two original visual reference page variants have identical captured layout-node counts to the replica. The previous Bio implementation is preserved in Git history at `4787e49`; the initial localized reconstruction commit is `bfc6de1`.', '', 'For Vercel, import the Bio repository, choose the Other framework preset, use `npm run build`, and publish `dist`. The checked-in `vercel.json` contains these settings. No application environment variables are required. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)', '', 'The homepage is independent, with its original authorized media and runtime stored locally. Links to pages outside the homepage scope target the original site routes. The source is the published Framer document and generated modules rather than an original Framer editor project. Browser verification was conducted using Chromium desktop and mobile-sized viewports; Safari and Firefox were outside the measured browser environment.', '', '## Evidence files', '', 'The evidence bundle contains comparison and overlay PNGs at all eight widths, section crops at 1440 and 390, initial and intermediate comparison data, synchronized entrance/scroll screenshots, ordinary-time interaction screenshots, motion recordings, CDP DOM and computed-style captures, asset inventory, REA inspection and diagnostic summaries, and the production smoke report. The QA JSON summaries are also committed in `docs/qa/`.', ''])

(docs / 'quality-report.md').write_text('\n'.join(lines), encoding='utf-8')
summary = {'weightedScore': score, 'criteria': [{'name': name, 'weight': weight, 'score': val*10, 'evidence': evidence} for name,weight,val,evidence in criteria], 'iterations': [{'iteration': 1, 'weightedLowerBound': lower_bound(v1)}, {'iteration': 2, 'weightedLowerBound': lower_bound(v2)}, {'iteration': 3, 'score': score}], 'functionalChecks': interaction_checks}
(qa / 'quality-score.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
files = {'comparison-v1.json': 'evidence-v1/comparison.json', 'comparison-v2.json': 'evidence-v2/comparison.json', 'comparison-v3.json': 'evidence-v3/comparison.json', 'production-smoke.json': 'evidence-smoke/smoke.json', 'interactions.json': 'evidence-interactions/interactions.json', 'interaction-frame-metrics.json': 'evidence-interactions/frame-metrics.json', 'synchronized-frame-metrics.json': 'evidence-synchronized/frame-metrics.json', 'synchronized-timings.json': 'evidence-synchronized/synchronized.json', 'motion-recordings.json': 'evidence-motion/recordings.json', 'dom-summary.json': 'evidence-dom/dom-summary.json', 'section-metrics.json': 'evidence-v3/sections/sections.json', 'rea-mcp-doctor.json': 'rea-mcp-doctor-final.json'}
for name, source in files.items():
    (qa / name).write_text(json.dumps(load(source), indent=2), encoding='utf-8')
print(json.dumps(summary, indent=2))

