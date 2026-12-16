"""Generate missing Mandarin word and sentence recordings locally with a user-supplied Kokoro model."""
import hashlib,json,sys
from pathlib import Path
import lameenc,numpy as np,sherpa_onnx as so
root=Path(__file__).resolve().parents[2]
model=Path(sys.argv[1])
cfg=so.OfflineTtsConfig()
cfg.model.kokoro=so.OfflineTtsKokoroModelConfig(model=str(model/'model.int8.onnx'),voices=str(model/'voices.bin'),tokens=str(model/'tokens.txt'),lexicon=str(model/'lexicon-zh.txt')+','+str(model/'lexicon-us-en.txt'),data_dir=str(model/'espeak-ng-data'),dict_dir=str(model/'dict'))
cfg.model.num_threads=3
tts=so.OfflineTts(cfg)
count=0
for name in ('china','chengdu','context'):
    for source in json.loads((root/f'public/atlas/v1/{name}.json').read_text())['sources']:
        for target in source['targets']:
            for field,track in [('answer','audio'),('example','exampleAudio')]:
                text=target[field];path=root/'public'/target[track]
                assert path.stem==hashlib.sha256(('kokoro1|45|'+text).encode()).hexdigest()[:24]
                if path.exists():continue
                wave=tts.generate(text,sid=45,speed=1.0);samples=np.asarray(wave.samples)
                if samples.size<1200 or np.abs(samples).max()<.015:raise ValueError(text)
                enc=lameenc.Encoder();enc.set_bit_rate(48);enc.set_in_sample_rate(wave.sample_rate);enc.set_channels(1);enc.set_quality(2)
                path.write_bytes(enc.encode((np.clip(samples,-1,1)*32767).astype(np.int16).tobytes())+enc.flush());count+=1
print(f'Generated {count} local pronunciation files.')
