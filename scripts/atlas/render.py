"""Build LIF atlas packages from cited points. Usage: python render.py cities15000.zip."""
import hashlib,json,math,re,sys,zipfile
from collections import defaultdict
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[2]
INPUT=Path(__file__).parent
OUT=ROOT/"public/atlas/v1"
OUT.mkdir(parents=True,exist_ok=True)
CJK="/System/Library/Fonts/Supplemental/Songti.ttc"
def font(size,latin=False):
    return ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc" if latin else CJK,size)
def write(name,v):
    (OUT/(name+".json")).write_text(json.dumps(v,ensure_ascii=False,indent=2)+"\n")
def uid(text):
    return hashlib.sha256(text.encode()).hexdigest()[:20]
def audio(text):
    return "pronunciation/v1/"+hashlib.sha256(("kokoro1|45|"+text).encode()).hexdigest()[:24]+".mp3"
def target(answer,pron,meaning,example,tr):
    return dict(id=uid(answer),answer=answer,pronunciation=pron,meaning=meaning,example=example,exampleTranslation=tr,audio=audio(answer),exampleAudio=audio(example))
def map_sheet(deck,group,items):
    width,height=1120,810
    im=Image.new("RGB",(width,height),"#f5f2e8")
    draw=ImageDraw.Draw(im)
    xs=[t["location"][1] for t in items];ys=[t["location"][0] for t in items]
    midx=(min(xs)+max(xs))/2;midy=(min(ys)+max(ys))/2
    cos=math.cos(math.radians(midy));scale=min(650/max(.0001,(max(xs)-min(xs))*cos),450/max(.0001,max(ys)-min(ys)))
    points=[(round(width/2+(x-midx)*scale*cos),round(445-(y-midy)*scale)) for x,y in zip(xs,ys)]
    draw.rounded_rectangle((25,20,width-25,height-23),radius=14,outline="#b6beb0",width=2)
    draw.text((55,40),group,font=font(40,True),fill="#294b3d")
    draw.text((58,96),("Chengdu landmarks" if deck=="chengdu" else "Provincial-level units · seat locations")+"   /   WGS84",font=font(20,True),fill="#526854")
    for x in range(75,1090,90):draw.line((x,150,x,700),fill="#e4e4d7")
    for y in range(160,710,90):draw.line((50,y,1070,y),fill="#e4e4d7")
    draw.text((1043,48),"N",font=font(19,True),fill="#25483b")
    draw.polygon([(1050,80),(1041,100),(1050,95),(1059,100)],fill="#3c5948")
    km=100/scale*111.2
    draw.line((65,746,165,746),fill="#496a59",width=3)
    draw.text((174,733),f"{km:.2g} km",font=font(17,True),fill="#496a59")
    draw.text((1055,747),"Location study · schematic",anchor="rm",font=font(17,True),fill="#536c5d")
    occupied=[];targets=[];labels=[]
    for i,t in enumerate(items):
        x,y=points[i];name=t["answer"];label=font(31 if len(name)<9 else 25)
        w=math.ceil(draw.textlength(name,font=label))+22;h=49
        candidates=[]
        for dist in (24,55,94,140,195,235):
            for dx,dy in [(dist,-h/2),(-dist-w,-h/2),(-w/2,dist),(-w/2,-dist-h),(dist,-dist-h),(-dist-w,dist),(dist,dist),(-dist-w,-dist-h)]:
                a=min(width-w-42,max(42,x+dx));b=min(705-h,max(140,y+dy));box=(a,b,a+w,b+h)
                def hits(rect,pad):
                    return a-pad<rect[2] and a+w+pad>rect[0] and b-pad<rect[3] and b+h+pad>rect[1]
                cost=sum(hits(box2,5) for box2 in occupied)*100000+sum(hits((px,py,px,py),8) for px,py in points)*10000+math.hypot(max(a-x,0,x-a-w),max(b-y,0,y-b-h))
                candidates.append((cost,box))
        _,box=min(candidates,key=lambda c:c[0]);occupied.append(box);a,b,r,d=box
        draw.line((x,y,min(r,max(a,x)),min(d,max(b,y))),fill="#829789",width=2)
        labels.append((box,name,label));v={k:value for k,value in t.items() if k!="location"}
        v.update(shapes=[dict(type="rect",x=a/width,y=b/height,w=w/width,h=h/height)],anchorX=str(x/width),anchorY=str(y/height),latitude=str(t["location"][0]),longitude=str(t["location"][1]),reference=t["location"][2])
        targets.append(v)
    for (a,b,r,d),name,label in labels:
        draw.rounded_rectangle((a,b,r,d),radius=6,fill="#fbfaf2",outline="#c6cdbc")
        draw.text(((a+r)/2,(b+d)/2),name,font=label,anchor="mm",fill="#244c3c")
    for x,y in points:draw.ellipse((x-5,y-5,x+5,y+5),fill="#a55e40",outline="#fffdf5")
    slug=deck+"-"+group.replace(" ","-").lower();im.save(OUT/(slug+".webp"),quality=89,method=6)
    return dict(id=slug,kind="image",title=group,language="zh-CN",image="atlas/v1/"+slug+".webp",aspect=width/height,targets=targets,seconds=0,attribution=("Sources: GeoNames (CC BY 4.0), PRC classification (locpg.gov.cn)." if deck=="china" else "Locations: Wikivoyage and Wikipedia contributors (CC BY-SA 4.0), OpenStreetMap contributors (ODbL)."),instructions="Name the place at the marked label.")
def package(slug,title,sources):
    write(slug,dict(format="lif-sources",version=1,title=title,sources=sources))
cd=defaultdict(list)
for q in json.loads((INPUT/"chengdu.json").read_text()):
    t=target(q["answer"],q["pronunciation"],q["meaning"],q["example"],q["exampleTranslation"]);t.update(detail=q["detail"],location=q["location"]);cd[q["group"]].append(t)
package("chengdu","认识成都 · Discover Chengdu",[map_sheet("chengdu",k,v) for k,v in cd.items()])
with zipfile.ZipFile(sys.argv[1]) as z:
    places={a[0]:a for a in (line.split("\t") for line in z.read("cities15000.txt").decode().splitlines())}
notes=dict(row.split("|") for row in (INPUT/"region-notes.txt").read_text().splitlines())
cn=defaultdict(list)
for row in (INPUT/"regions.txt").read_text().splitlines():
    group,name,pron,eng,seat,sp,gid=row.split("|");a=places[gid]
    english=a[1] if gid!="1821274" else "Macao"
    if name.endswith("省"):
        typ="Province";ex=f"{seat}是{name}的省会。";tr=f"{english} is the capital of {eng} Province."
    elif name.endswith("自治区"):
        typ="Autonomous region";ex=f"{seat}是{name}的首府。";tr=f"{english} is the capital of the {eng} autonomous region."
    elif name.endswith("市"):
        typ="Municipality";ex=f"{name}是中国的直辖市。";tr=f"{eng} is a centrally administered municipality."
    else:
        typ="Special administrative region";ex=f"我想去{seat}看看。";tr=f"I would like to visit {eng}."
    detail=typ+" · "+group;capital="Administrative centre · "+seat+" · "+sp+" · "+english
    if typ in ("Municipality","Special administrative region"):capital="City · "+seat+" · "+sp
    if name=="台湾省":
        detail="Province in the PRC classification. Taiwan is self-governed. The marker shows Taipei, the seat of Taiwan’s central government.";capital="City · 台北 · Táiběi · Taipei";ex="台北在台湾北部。";tr="Taipei is in northern Taiwan."
    common=next(k for k in notes if name.startswith(k))
    detail=common+" · "+detail+" · "+notes[common]
    t=target(name,pron,eng,ex,tr);t.update(detail=detail,capital=capital,location=[float(a[4]),float(a[5]),"https://www.geonames.org/"+gid]);cn[group].append(t)
package("china","认识中国 · Discover China",[map_sheet("china",k,v) for k,v in cn.items()])
cs=[]
for row in (INPUT/"context.txt").read_text().splitlines():
    word,pron,meaning,template,tr,hint=row.split("|")
    ex=template.replace("{s}",word);t=target(word,pron,meaning,ex,tr);t.update(key="c1",hint=hint)
    cs.append(dict(id="context-"+uid(word),kind="cloze",title=word,language="zh-CN",text=template.replace("{s}","{{c1::"+word+"::"+hint+"}}"),translation=tr,targets=[t]))
package("context","语境中的中文 · Chinese in Context",cs)
