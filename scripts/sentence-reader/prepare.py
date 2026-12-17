"""Compile annotated source lines and optionally render missing MP3s on the author's Mac."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/reader"
OUT.mkdir(parents=True, exist_ok=True)
speech = {}
revisions = {}

# Use curated, public word recordings only when their submitted reading agrees.
def reading_key(word, pinyin):
    return (word, "".join(pinyin.lower().split()))

known = {}
for package in sorted((ROOT / "public/atlas/v1").glob("*.json")):
    for source in json.loads(package.read_text()).get("sources", []):
        for target in source.get("targets", []):
            if target.get("pronunciation") and target.get("audio"):
                known[reading_key(target["answer"], target["pronunciation"])] = target["audio"]
for entry in json.loads((ROOT / "src/data/pronunciation-demo.json").read_text())["zh"]:
    if entry.get("pinyin") and entry.get("audio_filename"):
        known.setdefault(reading_key(entry["word"], entry["pinyin"]), entry["audio_filename"])

def clip(text, variant=""):
    existing = known.get(reading_key(text, variant))
    if existing and (ROOT / "public" / existing).is_file():
        speech[existing] = text
        return existing
    key = "kokoro1|45|" + text + ("|" + variant if variant else "")
    ref = "pronunciation/v1/" + hashlib.sha256(key.encode()).hexdigest()[:24] + ".mp3"
    speech[ref] = text
    return ref

for source in sorted(Path(__file__).parent.glob("*.story")):
    lines = source.read_text().splitlines()
    slug, title, subtitle = lines.pop(0).split("|")
    book = dict(id=slug,title=title,subtitle=subtitle,language="zh-CN",translationLanguage="en",chapters=[])
    ids = set()
    for line in lines:
        if not line.strip(): continue
        if line.startswith("# "):
            cid, label = line[2:].split("|")
            chapter = dict(id=cid,title=label,sentences=[])
            book["chapters"].append(chapter)
            continue
        if line.startswith("@"):
            paragraph = line[1:].strip()
            continue
        sid, translation, annotated = line.split("|",2)
        assert sid not in ids
        ids.add(sid)
        groups=[]
        for token in annotated.split("/"):
            fields=token.split("~")
            if len(fields)==1:
                assert not re.search(r'[\u3400-\u9fff]',token),token
                groups.append(dict(text=token))
                continue
            word,pinyin,gloss=fields
            assert word and pinyin and gloss
            groups.append(dict(text=word,pinyin=pinyin,gloss=gloss,audio=clip(word,pinyin)))
        text="".join(g["text"] for g in groups)
        chapter["sentences"].append(dict(id=sid,paragraph=paragraph,text=text,translation=translation,groups=groups,audio=clip(text)))
    book["revision"]=hashlib.sha256(json.dumps(book, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]
    (OUT/(slug+".json")).write_text(json.dumps(book,ensure_ascii=False,separators=(",",":"))+"\n")

    revisions[slug] = book["revision"]
(ROOT / "src/data/sentence-revisions.json").write_text(json.dumps(revisions, sort_keys=True, indent=2)+"\n")

if len(sys.argv)>1:
    import lameenc
    import numpy as np
    import sherpa_onnx as so
    model=Path(sys.argv[1])
    cfg=so.OfflineTtsConfig()
    cfg.model.kokoro=so.OfflineTtsKokoroModelConfig(model=str(model/'model.int8.onnx'),voices=str(model/'voices.bin'),tokens=str(model/'tokens.txt'),lexicon=str(model/'lexicon-zh.txt')+','+str(model/'lexicon-us-en.txt'),data_dir=str(model/'espeak-ng-data'),dict_dir=str(model/'dict'))
    cfg.model.num_threads=3
    tts=so.OfflineTts(cfg)
    for ref,spoken in speech.items():
        dest=ROOT/'public'/ref
        if dest.is_file():continue
        wave=tts.generate(spoken if len(spoken)>1 else spoken+"。",sid=45,speed=1.0)
        samples=np.asarray(wave.samples)
        if samples.size<1200 or np.abs(samples).max()<.015:raise ValueError(spoken)
        enc=lameenc.Encoder();enc.set_bit_rate(48);enc.set_in_sample_rate(wave.sample_rate);enc.set_channels(1);enc.set_quality(2)
        tmp=dest.with_suffix('.part')
        tmp.write_bytes(enc.encode((np.clip(samples,-1,1)*32767).astype(np.int16).tobytes())+enc.flush())
        tmp.replace(dest)
print(len(speech),"unique audio references")
