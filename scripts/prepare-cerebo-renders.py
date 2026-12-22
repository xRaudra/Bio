"""Create the web renders from the five approved v37 source PNGs only.

Usage: python scripts/prepare-cerebo-renders.py /path/to/v37/outputs
Requires Pillow with WebP support. The original PNGs and .blend are read-only.
"""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

source = Path(sys.argv[1]).resolve()
destination = Path(__file__).resolve().parents[1] / 'site' / 'cerebo' / 'assets'
destination.mkdir(parents=True, exist_ok=True)
views = ['01_side_three_quarter', '02_display', '03_sensor', '04_side_profile', '05_opposite']
manifest = []

for view in views:
    original = source / f'CEREBO_v37_{view}.png'
    image = Image.open(original).convert('RGBA')
    box = image.getchannel('A').point(lambda value: 255 if value > 3 else 0).getbbox()
    if not box:
        raise ValueError(f'Empty render: {original.name}')
    margin = 45
    image = image.crop((max(0, box[0] - margin), max(0, box[1] - margin),
                        min(image.width, box[2] + margin), min(image.height, box[3] + margin)))
    image.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
    web = destination / f'CEREBO_v37_{view}.webp'
    image.save(web, 'WEBP', lossless=True, method=6)
    thumbnail = image.copy()
    thumbnail.thumbnail((260, 200), Image.Resampling.LANCZOS)
    thumbnail.save(destination / f'CEREBO_v37_{view}_thumb.webp', 'WEBP', lossless=False, quality=88, method=6)
    manifest.append({'source': original.name, 'sha256': hashlib.sha256(original.read_bytes()).hexdigest(),
                     'web': web.name, 'width': image.width, 'height': image.height, 'bytes': web.stat().st_size})

blend = source / 'CEREBO_v37_reference_match.blend'
(destination / 'v37-sources.json').write_text(json.dumps(
    {'blend': {'name': blend.name, 'sha256': hashlib.sha256(blend.read_bytes()).hexdigest()}, 'renders': manifest},
    indent=2), encoding='utf-8')
