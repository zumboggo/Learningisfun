"""Compare matched native rehearsal stage pixels at a verified, paused scene clock."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageStat

args = argparse.ArgumentParser()
args.add_argument('run_directory', type=Path)
args.add_argument('output_directory', type=Path)
options = args.parse_args()
screens = options.run_directory / 'pixels'
out = options.output_directory
out.mkdir(exist_ok=True, parents=True)
receipt = []
for engine in ['chromium', 'webkit']:
    rows = []
    for old in sorted(screens.glob(engine + '-old-*.png')):
        new = screens / old.name.replace('-old-', '-new-')
        a, b = (Image.open(p).convert('RGB') for p in (old, new))
        if a.size != b.size:
            raise RuntimeError(f'Unmatched stage shape at {old}')
        diff = ImageChops.difference(a, b)
        r, g, blue = diff.split()
        largest = ImageChops.lighter(ImageChops.lighter(r, g), blue)
        histogram = largest.histogram()
        changed = sum(histogram[17:])
        receipt.append({'engine': engine, 'scene': old.name.split('-')[2], 'clockMs': int(old.stem.split('-')[-1]),
                        'shape': a.size, 'meanAbsoluteRGB': round(sum(ImageStat.Stat(diff).mean)/3, 5),
                        'maxChannelError': max(i for i,n in enumerate(histogram) if n),
                        'pixelsDifferingOver16': changed, 'fractionOver16': round(changed/(a.width*a.height), 6),
                        'previousSHA256': hashlib.sha256(old.read_bytes()).hexdigest(),
                        'currentSHA256': hashlib.sha256(new.read_bytes()).hexdigest()})
        rows.append((old.stem.split('-')[2], a, b, largest))
    if len(rows) != 4:
        raise RuntimeError(f'Expected four matched images from {engine}')
    # Keep the unamplified original frames beside an amplified grayscale difference.
    w,h=rows[0][1].size
    sheet=Image.new('RGB',(w*3,h*len(rows)+22*(len(rows)+1)),'#fbf7f0')
    draw=ImageDraw.Draw(sheet)
    for x,t in enumerate(['Phase 6','Phase 7','Absolute difference × 6']):
        draw.text((x*w+7,4),t,fill='#20382f')
    for i,(name,a,b,delta) in enumerate(rows):
        y=22+i*(h+22)
        for j,im in enumerate([a,b,delta.point(lambda value:min(255,value*6))]):
            sheet.paste(im,(j*w,y))
        draw.text((6,y+h+4),name.replace('_',' '),fill='#20382f')
    sheet.save(out/(engine+'-matched.webp'),quality=84,method=6)
(out/'pixels.json').write_text(json.dumps(receipt,indent=2)+'\n')
