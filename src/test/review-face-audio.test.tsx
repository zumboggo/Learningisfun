import {createRef} from 'react';
import {act,cleanup,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {ReviewFace,type FaceActions} from '@/components/flashcards/ReviewFace';
import {defaultAudio} from '@/services/card-media';
import {recommended} from '@/services/study-preferences';
import type {FlashcardCard} from '@/types';

const mocks=vi.hoisted(()=>({canPlay:vi.fn(),playTrack:vi.fn(),prepareSound:vi.fn()}));
vi.mock('@/services/pronunciation',()=>({...mocks,isBlocked:(e:Error)=>e.name==='NotAllowedError'}));
const card:FlashcardCard={$id:'one',deckId:'deck',front:'发现',back:'discover',frontMarkdown:'',backMarkdown:'',tags:[],hint:'',createdAt:'',sortOrder:0,languageMedia:JSON.stringify({language:'zh-CN',pronunciation:'fāxiàn',example:'我发现了。',reverse:true})};
const prefs={...recommended,seconds:5,expiry:'reveal' as const};
const audio={...defaultAudio,mode:'audio' as const};
let calls:{finish:()=>void,fail:(e:Error)=>void,signal:AbortSignal}[];
beforeEach(()=>{
  vi.useFakeTimers();calls=[];mocks.canPlay.mockImplementation(async(_o,_c,k)=>k==='word');
  mocks.playTrack.mockImplementation((_o,_c,_m,_k,_p,_n,signal)=>new Promise<void>((finish,fail)=>calls.push({finish,fail,signal})));
});
afterEach(()=>{cleanup();vi.useRealTimers();vi.restoreAllMocks();vi.clearAllMocks();});
function fixture(){
  return {owner:'learner',seed:'fixed',prefs,audio,card,next:card,actions:createRef<FaceActions>(),title:'Practice',position:'1 / 2',mastery:'New',
    revealed:false,disabled:false,browse:false,leaving:null,paused:false,focus:true,arrival:0,onReveal:vi.fn(),onRate:vi.fn(),onBrowse:vi.fn()};
}
const settle=()=>act(async()=>{await Promise.resolve();});
const advance=(ms:number)=>act(async()=>{await vi.advanceTimersByTimeAsync(ms);});
describe('audio question lifecycle',()=>{
  it('conceals target, meaning, phonetics, example and following prompt until reveal',async()=>{
    const p=fixture();render(<ReviewFace {...p}/>);await settle();
    expect(screen.getByRole('button',{name:'Replay pronunciation'})).toBeVisible();
    for(const hidden of ['发现','discover','fāxiàn','我发现了。'])expect(document.body.textContent).not.toContain(hidden);
    expect(document.querySelector('[aria-label*="发现"]')).toBeNull();
  });
  it('waits through playback, restarts on replay and gives five full seconds after completion',async()=>{
    const p=fixture();render(<ReviewFace {...p}/>);await settle();await advance(12000);
    expect(p.onReveal).not.toHaveBeenCalled();await act(async()=>calls[0].finish());await advance(4900);
    await act(async()=>p.actions.current?.play('word'));await advance(2000);expect(p.onReveal).not.toHaveBeenCalled();
    await act(async()=>calls[1].finish());await advance(4999);expect(p.onReveal).not.toHaveBeenCalled();
    await advance(1);expect(p.onReveal).toHaveBeenCalledOnce();expect(p.onRate).not.toHaveBeenCalled();
  });
  it('rejects completions from rapid replays, obsolete cards and manual reveal',async()=>{
    const p=fixture(),ui=render(<ReviewFace key="one" {...p}/>);await settle();
    await act(async()=>p.actions.current?.play('word'));await act(async()=>p.actions.current?.play('word'));
    expect(calls.slice(0,2).every(c=>c.signal.aborted)).toBe(true);
    ui.rerender(<ReviewFace key="two" {...p} card={{...card,$id:'two'}}/>);await settle();
    expect(calls[2].signal.aborted).toBe(true);
    await act(async()=>calls.slice(0,3).forEach(c=>c.finish()));await advance(15000);
    expect(document.querySelector('.recall-timer')).toBeNull();expect(p.onReveal).not.toHaveBeenCalled();
    ui.rerender(<ReviewFace key="two" {...p} revealed/>);expect(calls[3].signal.aborted).toBe(true);
    await act(async()=>calls[3].finish());expect(screen.getByText('fāxiàn')).toBeVisible();expect(p.onRate).not.toHaveBeenCalled();
  });
  it('cancels on a dialog or hidden tab and waits for new playback after returning',async()=>{
    const p=fixture(),ui=render(<ReviewFace {...p}/>);await settle();ui.rerender(<ReviewFace {...p} paused/>);
    expect(calls[0].signal.aborted).toBe(true);ui.rerender(<ReviewFace {...p}/>);await settle();
    const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(true);
    await act(async()=>{document.dispatchEvent(new Event('visibilitychange'));});
    expect(calls.at(-1)?.signal.aborted).toBe(true);hidden.mockReturnValue(false);
    await act(async()=>{document.dispatchEvent(new Event('visibilitychange'));});await advance(6000);
    expect(p.onReveal).not.toHaveBeenCalled();expect(calls.at(-1)?.signal.aborted).toBe(false);
  });
  it('keeps a blocked prompt on demand and recovers visually from a recording failure',async()=>{
    const p=fixture();render(<ReviewFace {...p}/>);await settle();
    await act(async()=>calls[0].fail(new DOMException('gesture','NotAllowedError')));await advance(20000);
    expect(screen.getByText('Press Replay to enable sound.')).toBeVisible();expect(p.onReveal).not.toHaveBeenCalled();
    await act(async()=>p.actions.current?.play('word'));await act(async()=>calls[1].fail(Error('Decode failed')));
    expect(screen.getByText('Recording unavailable · visual recall')).toBeVisible();expect(screen.getByText('发现')).toBeVisible();expect(p.onRate).not.toHaveBeenCalled();
  });
  it('keeps reverse recall silent until reveal even with automatic prompt playback',async()=>{
    const p=fixture(),options={...audio,mode:'reverse' as const,autoPrompt:true,onReveal:true};
    const ui=render(<ReviewFace {...p} audio={options}/>);await settle();expect(screen.getByText('discover')).toBeVisible();
    await act(async()=>p.actions.current?.play('word'));expect(calls).toHaveLength(0);
    ui.rerender(<ReviewFace {...p} audio={options} revealed/>);await settle();expect(calls).toHaveLength(1);
  });
});
