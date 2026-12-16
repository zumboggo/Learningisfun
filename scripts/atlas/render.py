"""Build LIF atlas packages from cited points. Usage: python render.py cities15000.zip."""

import hashlib, json, sys, zipfile
from collections import defaultdict
from pathlib import Path
from plates import region, overview

ROOT = Path(__file__).resolve().parents[2]
INPUT = Path(__file__).parent
OUT = ROOT / "public/atlas/v1"
OUT.mkdir(parents=True, exist_ok=True)


def write(name, v):
    (OUT / (name + ".json")).write_text(
        json.dumps(v, ensure_ascii=False, indent=2) + "\n"
    )


def uid(text):
    return hashlib.sha256(text.encode()).hexdigest()[:20]


def audio(text):
    return (
        "pronunciation/v1/"
        + hashlib.sha256(("kokoro1|45|" + text).encode()).hexdigest()[:24]
        + ".mp3"
    )


def target(answer, pron, meaning, example, tr):
    return dict(
        id=uid(answer),
        answer=answer,
        pronunciation=pron,
        meaning=meaning,
        example=example,
        exampleTranslation=tr,
        audio=audio(answer),
        exampleAudio=audio(example),
    )


def package(slug, title, sources):
    write(slug, dict(format="lif-sources", version=1, title=title, sources=sources))


cd = defaultdict(list)
for q in json.loads((INPUT / "chengdu.json").read_text()):
    t = target(
        q["answer"],
        q["pronunciation"],
        q["meaning"],
        q["example"],
        q["exampleTranslation"],
    )
    t.update(detail=q["detail"], location=q["location"])
    cd[q["group"]].append(t)
package(
    "chengdu",
    "认识成都 · Discover Chengdu",
    [region("chengdu", k, v, OUT) for k, v in cd.items()],
)
overview("chengdu", cd, OUT)
with zipfile.ZipFile(sys.argv[1]) as z:
    places = {
        a[0]: a
        for a in (
            line.split("\t") for line in z.read("cities15000.txt").decode().splitlines()
        )
    }
notes = dict(
    row.split("|") for row in (INPUT / "region-notes.txt").read_text().splitlines()
)
cn = defaultdict(list)
for row in (INPUT / "regions.txt").read_text().splitlines():
    group, name, pron, eng, seat, sp, gid = row.split("|")
    a = places[gid]
    english = a[1] if gid != "1821274" else "Macao"
    if name.endswith("省"):
        typ = "Province"
        ex = f"{seat}是{name}的省会。"
        tr = f"{english} is the capital of {eng} Province."
    elif name.endswith("自治区"):
        typ = "Autonomous region"
        ex = f"{seat}是{name}的首府。"
        tr = f"{english} is the capital of the {eng} autonomous region."
    elif name.endswith("市"):
        typ = "Municipality"
        ex = f"{name}是中国的直辖市。"
        tr = f"{eng} is a centrally administered municipality."
    else:
        typ = "Special administrative region"
        ex = f"我想去{seat}看看。"
        tr = f"I would like to visit {eng}."
    detail = typ + " · " + group
    capital = "Administrative centre · " + seat + " · " + sp + " · " + english
    if typ in ("Municipality", "Special administrative region"):
        capital = "City · " + seat + " · " + sp
    if name == "台湾省":
        detail = "Province in the PRC classification. Taiwan is self-governed. The marker shows Taipei, the seat of Taiwan’s central government."
        capital = "City · 台北 · Táiběi · Taipei"
        ex = "台北在台湾北部。"
        tr = "Taipei is in northern Taiwan."
    common = next(k for k in notes if name.startswith(k))
    detail = common + " · " + detail + " · " + notes[common]
    t = target(name, pron, eng, ex, tr)
    t.update(
        detail=detail,
        capital=capital,
        location=[float(a[4]), float(a[5]), "https://www.geonames.org/" + gid],
    )
    cn[group].append(t)
package(
    "china",
    "认识中国 · Discover China",
    [region("china", k, v, OUT) for k, v in cn.items()],
)
overview("china", cn, OUT)
cs = []
for row in (INPUT / "context.txt").read_text().splitlines():
    word, pron, meaning, template, tr, hint = row.split("|")
    ex = template.replace("{s}", word)
    t = target(word, pron, meaning, ex, tr)
    t.update(key="c1", hint=hint)
    cs.append(
        dict(
            id="context-" + uid(word),
            kind="cloze",
            title=word,
            language="zh-CN",
            text=template.replace("{s}", "{{c1::" + word + "::" + hint + "}}"),
            translation=tr,
            targets=[t],
        )
    )
package("context", "语境中的中文 · Chinese in Context", cs)
