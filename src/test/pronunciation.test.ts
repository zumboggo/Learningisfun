import 'fake-indexeddb/auto';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {parseMedia,cleanAudio,defaultAudio,csvMedia,selectSide,trackFor} from '@/services/card-media';
import {hasClip,readClip,packClips,inspectPack,removePack,downloadPack} from '@/services/pronunciation-pack';
import {canPlay,playTrack,localVoice} from '@/services/pronunciation';
import {assessImport} from '@/services/card-media-authoring';
import type {FlashcardCard} from '@/types';

const ref='pronunciation/v1/123456789012345678901234.mp3';
it('includes a shared private picture once alongside the word recording',()=>{
  const image='clip_'+'a'.repeat(30);
  const row={...card,languageMedia:JSON.stringify({audio:ref,image})};
  expect(packClips([row,{...row,$id:'second-word'}],false).map(c=>c.ref)).toEqual([ref,image]);
});
const card:FlashcardCard={$id:'c',deckId:'d',front:'发现',back:'discover',hint:'',tags:[],sortOrder:0,createdAt:'',frontMarkdown:'',backMarkdown:'',languageMedia:JSON.stringify({language:'zh-CN',audio:ref,reverse:true})};
const m=parseMedia(card.languageMedia);
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('language material',()=>{
  it('keeps legacy material standard and accepts only structured optional fields',()=>{
    expect(parseMedia()).toEqual({});expect(parseMedia('null')).toEqual({});
    expect(csvMedia({term:'a',definition:'b',example:'c'})).toEqual({});
    expect(selectSide({...defaultAudio,mode:'reverse'},false,false,'x')).toBe('standard');
    expect(selectSide({...defaultAudio,mode:'audio'},false,true,'x')).toBe('standard');
    expect(trackFor(card,m,'word')).toMatchObject({lang:'zh-CN',text:'发现',asset:ref});
  });
  it('uses stable, configurable probabilities among eligible directions',()=>{
    const p=cleanAudio({mode:'mixed',audioPercent:40,reversePercent:10});
    const choices=Array.from({length:1000},(_,i)=>selectSide(p,true,true,'s:'+i));
    for(const s of ['standard','audio','reverse'] as const)expect(choices).toContain(s);
    expect(choices.filter(c=>c==='audio').length).toBeGreaterThan(300);
    expect(choices.filter(c=>c==='reverse').length).toBeLessThan(160);
    expect(choices).toEqual(choices.map((_,i)=>selectSide(p,true,true,'s:'+i)));
    expect(cleanAudio({audioPercent:99,reversePercent:99,gap:-1,repeats:20,speed:100})).toMatchObject({audioPercent:99,reversePercent:1,repeats:3,speed:1,gap:0});
  });
  it('reports missing, reused and unsupported media without reading a file into a card',()=>{
    const file=new File(['audio'],'found.mp3');
    const rows=['found.mp3','found.mp3','missing.mp3','bad.exe'].map(a=>({language:'zh-CN',audio_filename:a,example:'例'}));
    expect(assessImport(rows,{'found.mp3':file})).toEqual({linked:2,missing:1,unsupported:1,duplicates:1,reverse:4,recorded:2});
    expect(csvMedia({language:'en',reverse:'no'}).reverse).toBeUndefined();
  });
});
describe('scoped offline assets',()=>{
  beforeEach(()=>vi.spyOn(navigator,'onLine','get').mockReturnValue(true));
  it('reuses an actual blob across decks, isolates accounts and releases the last reference',async()=>{
    const fetch=vi.fn(async()=>new Response(new Uint8Array(9),{headers:{'Content-Type':'audio/mpeg'}}));vi.stubGlobal('fetch',fetch);
    const owner='pack-a',clip={ref,card},signal=new AbortController().signal;
    expect(await inspectPack(owner,[clip])).toMatchObject({downloaded:0});
    expect(await downloadPack(owner,[clip],signal,()=>{})).toEqual({done:1,failed:0});
    expect(await inspectPack(owner,[clip])).toEqual({available:1,downloaded:1,bytes:9});
    await downloadPack(owner,[{ref,card:{...card,deckId:'second'}}],signal,()=>{});
    vi.spyOn(navigator,'onLine','get').mockReturnValue(false);
    expect(await hasClip('pack-b',ref)).toBe(false);
    await expect(readClip('pack-b',clip,signal)).rejects.toThrow('missing');
    for(let i=0;i<50;i++)expect((await readClip(owner,clip,signal)).size).toBe(9);
    expect(fetch).toHaveBeenCalledTimes(1);
    await removePack(owner,'d');expect(await hasClip(owner,ref)).toBe(true);
    await removePack(owner,'second');expect(await hasClip(owner,ref)).toBe(false);
  });
  it('does not count a cancelled or failed download and retries a changed reference',async()=>{
    const owner='pack-c',controller=new AbortController(),clip={ref,card};controller.abort();
    expect((await downloadPack(owner,[clip],controller.signal,()=>{})).done).toBe(0);
    vi.stubGlobal('fetch',vi.fn(async()=>new Response('<html/>',{headers:{'Content-Type':'text/html'}})));
    const signal=new AbortController().signal;
    expect((await downloadPack(owner,[clip],signal,()=>{})).failed).toBe(1);expect(await hasClip(owner,ref)).toBe(false);
    const next=ref.replace('123','999');expect(packClips([card,{...card,languageMedia:JSON.stringify({audio:next})}],true)).toHaveLength(2);
  });
});
describe('device-first speech',()=>{
  it('excludes remote services and avoids a Cantonese fallback for Mandarin',async()=>{
    vi.stubGlobal('speechSynthesis',{getVoices:()=>[{lang:'zh-HK',localService:true},{lang:'zh-CN',localService:false}]});
    expect(localVoice('zh-CN')).toBeUndefined();
    expect(await canPlay('a',card,'word',{language:'zh-CN'})).toBe(false);
  });
  it.each([1,2,3])('finishes only after all %i utterances and gaps',async n=>{
    vi.useFakeTimers();const voice={lang:'zh-CN',localService:true},speak=vi.fn((u:{onend:()=>void})=>setTimeout(()=>u.onend?.(),100));
    vi.stubGlobal('speechSynthesis',{getVoices:()=>[voice],speak,cancel:vi.fn()});vi.stubGlobal('SpeechSynthesisUtterance',class{});
    const finished=vi.fn();const pending=playTrack('a',card,m,'word',{...defaultAudio,speed:.85,volume:.6},n,new AbortController().signal).then(finished);
    await vi.advanceTimersByTimeAsync(100*n+400*(n-1)-1);
    expect(finished).not.toHaveBeenCalled();await vi.advanceTimersByTimeAsync(1);await pending;
    expect(speak).toHaveBeenCalledTimes(n);expect(speak.mock.calls[0][0]).toMatchObject({voice,rate:.85,volume:.6});
  });
  it('settles an interrupted utterance, detaches callbacks and cancels the next repetition',async()=>{
    vi.useFakeTimers();let last:{onend?:()=>void}={};const cancel=vi.fn();
    vi.stubGlobal('speechSynthesis',{getVoices:()=>[{lang:'zh-CN',localService:true}],speak:(u:typeof last)=>{last=u;},cancel});
    vi.stubGlobal('SpeechSynthesisUtterance',class{});const run=new AbortController();
    const result=playTrack('x',card,m,'word',defaultAudio,2,run.signal).catch(e=>e.name);
    run.abort();await vi.runAllTimersAsync();expect(await result).toBe('AbortError');expect(last.onend).toBeNull();expect(cancel).toHaveBeenCalledOnce();
  });
});
