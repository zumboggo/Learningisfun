"""Assemble an offline evidence viewer from Chromium captures. Requires Pillow."""
import argparse
import json
import math
import statistics
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps, ImageStat

parser = argparse.ArgumentParser()
parser.add_argument('directory', type=Path, help='Directory containing Evidence and the isolated HTML editions')
args = parser.parse_args()
root = args.directory.resolve()
evidence = root / 'Evidence'
engines = {'native':'Native', 'anime':'animeStudio', 'rive':'Rive canvas bridge'}
times = [3600,5200,6400,15300,16300,16310,16700,19000]
labels = ['Approach','Offer held','Withdrawal','Prepare to give','Hands meet','Shared grip','Release','After the transfer']
font_root = Path('/System/Library/Fonts/Supplemental')


def font(name,size):
    fallback = {'Georgia.ttf':'DejaVuSerif.ttf','Arial.ttf':'DejaVuSans.ttf','Arial Bold.ttf':'DejaVuSans-Bold.ttf'}[name]
    try:
        return ImageFont.truetype(str(font_root / name),size)
    except OSError:
        try:
            return ImageFont.truetype(fallback,size)
        except OSError:
            return ImageFont.load_default()


def median(values):
    usable=[x for x in values if x is not None and math.isfinite(x)]
    return statistics.median(usable) if usable else None


def fmt(value,digits=1):
    return f'{value:.{digits}f}' if value is not None else '—'


def frame_path(engine,cast,viewport,ms):
    return evidence / engine / cast / viewport / f'frame-{ms}.png'


def color_distance(a,b):
    return math.sqrt(sum((x-y)**2 for x,y in zip(a,b)))


def canvas_pencil_pixels(image, inspection):
    """Look for output pixels independently of the canvas bridge's path counter.

    Flat yellow at the exposed middle of the pencil is sampled from a narrow
    strip. Small phones antialias it. This locates color, not a solved wrist.
    """
    if not inspection or not inspection.get('tip') or not inspection.get('eraser'):
        return None
    tip,eraser = [[inspection[k][v] for v in ['x','y']] for k in ['tip','eraser']]
    width,height=image.size
    dx=(eraser[0]-tip[0])*width/960
    dy=(eraser[1]-tip[1])*height/540
    length=math.hypot(dx,dy)
    if length<1:
        return None
    support=[]
    for i in range(21):
        t=.33+i*.017
        x=tip[0]*width/960+dx*t
        y=tip[1]*height/540+dy*t
        # Pixel centres across the visible shaft, away from the outer hand sockets.
        swath=max(1,round(length*.04))
        pixels=[]
        for offset in range(-swath,swath+1):
            px=round(x-dy/length*offset-.5)
            py=round(y+dx/length*offset-.5)
            if 0<=px<width and 0<=py<height:
                pixels.append(image.getpixel((px,py))[:3])
        if pixels:
            support.append(min(color_distance(p,(233,184,73)) for p in pixels))
    return {'lineSamples':len(support),'yellowWithin32Rgb':sum(v<=32 for v in support),
            'minDistanceRgb':round(min(support),2) if support else None}


def face_crop(im):
    w,h=im.size
    return im.crop((round(w*.33),round(h*.25),round(w*.64),round(h*.52))).convert('RGB')


def mean_channel_distance(a,b):
    if a.size!=b.size:
        return None
    return round(sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3,3)


data=[]
for engine,name in engines.items():
    for cast in ['primary','recast']:
        for viewport in ['desktop','phone']:
            folder=evidence / engine / cast / viewport
            play=folder/'playback.json';perf=folder/'performance.json'
            if not play.is_file() or not perf.is_file():
                continue
            shot=json.loads(play.read_text());r=json.loads(perf.read_text());ss=r['samples']
            same_file=shot['sha256']==r['sha256']
            live=shot.get('live',[]);shared=[item for item in live if item['phase']=='shared-contact']
            grip=next((fr for fr in shot['frames'] if fr['timeMs']==16310),None)
            provenance=grip['inspection'].get('source') if grip and grip.get('inspection') else None
            still=None
            if grip:
                geom=grip.get('domGeometry',{})
                local=grip['inspection']
                if geom.get('otherGapFraction') is not None:
                    still=max(geom['ownerGapFraction'],geom['otherGapFraction'])
                elif local and local.get('gripError') is not None and local.get('pencilLength'):
                    still=local['gripError']/local['pencilLength']
            rgb_checks={}
            if engine=='rive':
                for frame in shot['frames']:
                    p=frame_path(engine,cast,viewport,frame['timeMs']);im=Image.open(p).convert('RGB')
                    rgb_checks[frame['timeMs']]=canvas_pencil_pixels(im,frame['inspection'])
            reference_faces=[]
            current_faces=[]
            for ms in times:
                a=frame_path('native',cast,viewport,ms);b=frame_path(engine,cast,viewport,ms)
                if a.is_file() and b.is_file():
                    native_crop=face_crop(Image.open(a));this_crop=face_crop(Image.open(b));current_faces.append(this_crop);reference_faces.append(mean_channel_distance(native_crop,this_crop))
            data.append({'renderer':engine,'name':name,'cast':cast,'viewport':viewport,'bytes':r['bytes'],'sha256':r['sha256'],
                         'identityMatches':same_file,'firstDrawMs':median(s['firstDrawMs'] for s in ss),
                         'p95Ms':median(s['p95Ms'] for s in ss),'over50':sum(s['over50'] for s in ss),
                         'heapMiB':median(s['heap']['usedSize']/1048576 for s in ss),
                         'backingMiB':median(s['heap'].get('backingStorageSize',0)/1048576 for s in ss),
                         'countAtShared':grip['inspection'].get('count') if grip else None,'sharedGripFraction':still,
                         'liveSharedFrames':len(shared),'liveMaxGripFraction':max((s['gripFraction'] for s in shared if s['gripFraction'] is not None),default=None),
                         'provenance':provenance,'failed':[c['name'] for c in shot['checks'] if not c['pass']],
                         'httpRequests':shot['requests'],'uncaught':shot['errors'],'canvasYellowPixels':rgb_checks,
                         'meanFaceRegionError8bitVsNative':median(reference_faces),
                         'meanFaceRegionChange3_6to19_0':mean_channel_distance(current_faces[0],current_faces[-1]) if current_faces else None})
(root/'Evidence summary.json').write_text(json.dumps(data,indent=2)+'\n')

available=[e for e in engines if any(row['renderer']==e for row in data)]
if not available:
    raise SystemExit('No complete playback and performance results')
# The shared-grip detail stays in context, and uses the same crop in every column.
cellw=428; board=Image.new('RGB',(28+cellw*len(available),835),'#edf0e7');draw=ImageDraw.Draw(board)
draw.text((23,19),'One pencil, two hands',font=font('Georgia.ttf',36),fill='#193c38')
draw.text((25,71),'The same 20-second take. Shared-grip details are enlarged from the desktop frame.',font=font('Arial.ttf',18),fill='#31514d')
for column,engine in enumerate(available):
    x=25+column*cellw;draw.text((x,118),engines[engine],font=font('Arial Bold.ttf',21),fill='#214c45')
    for index,(cast,ms,title) in enumerate([('primary',6400,'Mei withdraws the pencil · 6.40 s'),('primary',16310,'Kevin and Mei share the grip · 16.31 s'),('recast',16310,'Lin and Mr. Hepting · 16.31 s')]):
        p=frame_path(engine,cast,'desktop',ms);top=157+index*219
        if not p.is_file():continue
        picture=Image.open(p).convert('RGB');w,h=picture.size
        if index:picture=picture.crop((int(w*.39),int(h*.51),int(w*.60),int(h*.74)))
        picture=ImageOps.contain(picture,(405,184),Image.Resampling.LANCZOS)
        draw.text((x,top),title,font=font('Arial.ttf',15),fill='#26423b');board.paste(picture,(x,top+26))
board.save(root/'Exchange contact sheet.jpg',quality=93,optimize=True)

rows=[]
for row in data:
    hold='—' if row['sharedGripFraction'] is None else f"{row['sharedGripFraction']:.2g}"
    folder='Evidence/'+row['renderer']+'/'+row['cast']+'/'+row['viewport']+'/'
    rows.append('<tr><th>'+row['name']+'</th><td>'+row['cast']+'</td><td>'+row['viewport']+'</td><td>'+f"{row['bytes']:,}"+'</td><td>'+fmt(row['firstDrawMs'])+'</td><td>'+fmt(row['p95Ms'])+'</td><td>'+fmt(row['heapMiB'],2)+'</td><td>'+fmt(row['backingMiB'],2)+'</td><td>'+hold+'</td><td>'+str(len(row['failed']))+'</td><td><a href="'+folder+'playback.json">checks</a> · <a href="'+folder+'performance.json">runs</a></td></tr>')
names={e:engines[e] for e in available}
html_doc = (Path(__file__).parent/'viewer.html').read_text()
options=''.join(f'<option value="{t}"'+(' selected' if t==16310 else '')+'>'+f'{t/1000:.3f} s · {label}</option>'for t,label in zip(times,labels))
# The full-authoring CLI uses its own artboard. Its evaluated wrists and sockets
# can be measured directly from the JSON produced alongside each PNG.
cli_rows=[]
for cast in ['primary','recast']:
    folder=evidence/'rive-cli'/cast
    capture=folder/'frame-16300.png.json'
    if not capture.is_file():continue
    fields={p['name']:p['value'] for p in json.loads(capture.read_text())['viewModel']['properties']}
    def xy(name):return (fields[name+'X'],fields[name+'Y'])
    measured=math.dist(xy('tipRead'),xy('eraserRead'))
    giver=math.dist(xy('a0wristRead'),xy('giverRead'))
    receiver=math.dist(xy('a1wristRead'),xy('receiverRead'))
    ratio=max(giver,receiver)/measured
    (folder/'shared-grip.json').write_text(json.dumps({'timeMs':16300,'pencilLength':measured,'giverGap':giver,'receiverGap':receiver,'maxGapFraction':ratio,'source':'Rive CLI View Model properties bound to evaluated bone and prop transforms'},indent=2)+'\n')
    cli_rows.append(f'<li>{cast.title()} cast. Maximum gap {max(giver,receiver):.5f} artboard px across a {measured:.3f} px pencil ({ratio:.2g} of its length). <a href="Evidence/rive-cli/{cast}/frame-16300.png">Frame</a> · <a href="Evidence/rive-cli/{cast}/frame-16300.png.json">Evaluated transforms</a></li>')
cli_section=('''<h2>Rive authoring output</h2><p>The command-line development renderer also drew the 960 × 540 artboard. These figures use its post-IK wrist positions and its transformed pencil sockets at 16.300 seconds.</p><ul>'''+''.join(cli_rows)+'</ul>') if cli_rows else ''
(root/'Playback comparison.html').write_text(html_doc.replace('%OPTIONS%',options).replace('%ROWS%',''.join(rows)).replace('%NAMES%',json.dumps(names)).replace('%CLI%',cli_section))
print(f'Created a viewer for {len(data)} cast and viewport combinations.')
