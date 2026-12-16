import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {createRef,useEffect} from 'react';
vi.mock('@/components/flashcards/SourceFigure',()=>({SourceFigure:({ready}:{ready?:(v:boolean)=>void})=>{useEffect(()=>{ready?.(true);},[ready]);return <div>Diagram</div>;}}));
import {ReviewFace,type FaceActions} from '@/components/flashcards/ReviewFace';
import {defaultAudio} from '@/services/card-media';
import {recommended} from '@/services/study-preferences';
import type {FlashcardCard} from '@/types';
const mock=vi.hoisted(()=>({play:vi.fn(),can:vi.fn(async()=>true)}));
vi.mock('@/services/pronunciation',()=>({canPlay:mock.can,playTrack:mock.play,prepareSound:()=>{},isBlocked:(e:Error)=>e.name==='NotAllowedError'}));
const card:FlashcardCard={$id:'c',deckId:'d',front:'发现',back:'discover',frontMarkdown:'',backMarkdown:'',hint:'',tags:[],createdAt:'',sortOrder:1,languageMedia:JSON.stringify({language:'zh-CN',pronunciation:'fāxiàn',example:'我发现了一条小路。',reverse:true})};
const p={...recommended,seconds:5,expiry:'reveal' as const};
const a={...defaultAudio,mode:'audio' as const};
const finish:(()=>void)[]=[];
function fixture(){
  const reveal=vi.fn(),rate=vi.fn(),actions=createRef<FaceActions|null>();
  const props={card,actions,prefs:p,audio:a,owner:'u',seed:'s',paused:false,arrival:0,focus:true,revealed:false,disabled:false,browse:false,leaving:null,title:'Study',position:'',mastery:'New',onReveal:reveal,onRate:rate,onBrowse:vi.fn()};
  const view=render(<ReviewFace {...props}/>);return {view,props,reveal,rate,actions};
}
beforeEach(()=>{vi.useFakeTimers();mock.can.mockResolvedValue(true);mock.play.mockReset();mock.play.mockImplementation(()=>new Promise<void>(r=>finish.push(r)));finish.length=0;});
afterEach(()=>{cleanup();vi.useRealTimers();});
const tick=(ms=0)=>act(()=>vi.advanceTimersByTimeAsync(ms));
it('hides all answer material and gives five full seconds after completion, including replay',async()=>{
  const {reveal,rate}=fixture();await tick();
  expect(document.body.innerHTML).not.toContain('发现');expect(document.body.innerHTML).not.toContain('discover');
  expect(screen.getByRole('button',{name:'Replay pronunciation'})).toBeInTheDocument();
  await tick(12000);expect(reveal).not.toHaveBeenCalled();await act(async()=>finish.shift()!());await tick(4900);
  fireEvent.click(screen.getByRole('button',{name:'Replay pronunciation'}));await tick(6000);expect(reveal).not.toHaveBeenCalled();
  await act(async()=>finish.shift()!());await tick(4999);expect(reveal).not.toHaveBeenCalled();await tick(1);expect(reveal).toHaveBeenCalledOnce();expect(rate).not.toHaveBeenCalled();
});
it('invalidates the old completion on reveal, settings pause and changing cards',async()=>{
  const {view,props,reveal}=fixture();await tick();
  view.rerender(<ReviewFace {...props} paused/>);await act(async()=>finish.shift()!());await tick(9000);expect(reveal).not.toHaveBeenCalled();
  view.rerender(<ReviewFace {...props}/>);await tick();
  view.rerender(<ReviewFace key="other" {...props} card={{...card,$id:'other',front:'明天'}}/>);await tick();
  await act(async()=>finish.shift()!());await tick(9000);expect(reveal).not.toHaveBeenCalled();
  view.rerender(<ReviewFace key="other" {...props} card={{...card,$id:'other',front:'明天'}} revealed/>);await act(async()=>finish.shift()!());await tick(9000);expect(reveal).not.toHaveBeenCalled();
});
it('offers a gesture for blocked audio and exposes a usable visual fallback on failure',async()=>{
  mock.play.mockRejectedValueOnce(new DOMException('gesture','NotAllowedError')).mockRejectedValueOnce(Error('corrupt'));
  const {rate,reveal}=fixture();await tick(10000);expect(screen.getByRole('status')).toHaveTextContent('Replay');expect(reveal).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Replay pronunciation'}));await tick();expect(screen.getByText('发现')).toBeInTheDocument();expect(rate).not.toHaveBeenCalled();
});
it('keeps the target and its controls hidden throughout reverse recall',async()=>{
  const {view,props}=fixture();await tick();
  const before=mock.play.mock.calls.length;view.rerender(<ReviewFace {...props} audio={{...a,mode:'reverse',autoPrompt:true}}/>);
  await tick();expect(screen.getByText('discover')).toBeInTheDocument();expect(document.body.textContent).not.toContain('发现');
  expect(mock.play).toHaveBeenCalledTimes(before);expect(screen.queryByLabelText('Play pronunciation')).toBeNull();
});

it('gives a spoken Locate It prompt the entire thinking period after its final repetition',async()=>{
  const {view,props,reveal,rate}=fixture();await tick();finish.length=0;
  const m={language:'zh-CN',image:'atlas/v1/china-southwest.webp',generated:{kind:'image',sourceId:'southwest',targetId:'first',answer:'四川省',meaning:'Sichuan',seconds:5,masks:[]}};
  view.rerender(<ReviewFace key="locate" {...props} card={{...card,front:'Identify',languageMedia:JSON.stringify(m)}} audio={{...a,visualMode:'locate'}}/>);await tick();
  expect(document.body.textContent).not.toContain('四川省');expect(mock.play.mock.lastCall?.[5]).toBe(2);
  await tick(7500);expect(reveal).not.toHaveBeenCalled();await act(async()=>finish.shift()!());await tick(4999);expect(reveal).not.toHaveBeenCalled();await tick(1);expect(reveal).toHaveBeenCalledOnce();expect(rate).not.toHaveBeenCalled();
});
