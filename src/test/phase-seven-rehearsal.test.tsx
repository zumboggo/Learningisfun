import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import ConversationRehearsal,{type FilmPack} from '../components/animated/ConversationRehearsal';
import EpisodeMotionBenchmark,{summarizeIntervals} from '../components/animated/EpisodeMotionBenchmark';
vi.mock('../components/animated/StoryStage',()=>({default:()=> <div className="story-stage"/>}));
afterEach(cleanup);
const cast={name:'Actor',expressions:{neutral:{src:'data:image/png;base64,AA=='}},rig:{preset:'cartoon-v1',version:1}};
const pack={format:2,title:'Secret subtitle',script:'story 2\nscene room\nshow Lin neutral at left\nshow Mei neutral at right\nlabel opening\nLin: The secret line.\nend',assets:{characters:{Lin:cast,Mei:cast},backgrounds:{room:{src:'photo.jpg',stage:{marks:{left:{x:20,y:92,scale:1,depth:2},right:{x:75,y:92,scale:1,depth:2}}}}}},presentation:{animationLabels:['opening']}} as unknown as FilmPack;
it('keeps titles, story choices, captions and the editing controls out of the picture-only film',()=>{
 render(<ConversationRehearsal pack={pack} baseline={pack} silent/>);
 expect(screen.getByRole('button',{name:'Play film'})).toBeTruthy();
 expect(screen.queryByText('Secret subtitle')).toBeNull();
 expect(screen.queryByText('The secret line.')).toBeNull();
 expect(screen.queryByRole('combobox')).toBeNull();
 expect(screen.queryByRole('checkbox')).toBeNull();
});
it('compiles the same cue for two staged actors and exposes each view',()=>{
 render(<ConversationRehearsal pack={pack}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:'Compare acting profiles'}));
 expect(screen.getByText('One joke, two reactions')).toBeTruthy();
 expect(screen.getByLabelText('Select shot').querySelectorAll('option')).toHaveLength(3);
});
it('reports real interval percentiles and does not start sampling without an explicit run',()=>{
 expect(summarizeIntervals([16,17,18,60,135])).toEqual({median:18,p95:135,p99:135,over33:2,long50:2,stall100:1});
 render(<EpisodeMotionBenchmark samples={[{pack,labels:['opening']}]}/>);
 expect(screen.getByRole('button',{name:'Run test'})).toBeTruthy();
 expect(document.querySelector('.story-stage')).toBeNull();
});
