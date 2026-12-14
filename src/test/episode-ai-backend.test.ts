import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
const completion=vi.hoisted(()=>vi.fn());
const records=vi.hoisted(()=>new Map<string,any>());
vi.mock('../../functions/learning-content/src/teacher-ai.js',()=>({paidCompletion:completion,monthKey:()=> '2026-10'}));
vi.mock('../../functions/learning-content/src/teacher-workspace.js',()=>({fail:(message:string,code=400)=>{throw Object.assign(Error(message),{code})},atomic:async(args:any,run:any)=>run(args),readRecord:async(_db:any,_database:any,owner:string,key:string)=>records.get(owner+':'+key)||{revision:0,value:null},writeRecord:async(_db:any,_database:any,owner:string,key:string,value:any,revision:number)=>{const record={value,revision:revision+1};records.set(owner+':'+key,record);return record}}));
// @ts-expect-error Server-only JavaScript module.
import {episodeAuthoringAction} from '../../functions/learning-content/src/episode-authoring.js';
// Pricing fixtures exercise the verified window independently of wall-clock date.
beforeEach(()=>vi.spyOn(Date,'now').mockReturnValue(Date.parse('2026-11-10T00:00:00Z')));
const pack=JSON.parse(readFileSync('public/stories/animated/demo.json','utf8'));
pack.script=pack.script.replace(/^story 1/, 'story 2');
const args=(body:any,role='teacher',userId='teacher')=>({body,profile:{role},userId,db:{},databaseId:'test'});
afterEach(()=>{completion.mockReset();records.clear();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks()});
it('rejects unauthorized chat and client-injected system messages before spending',async()=>{
 await expect(episodeAuthoringAction(args({action:'chatEpisode',messages:[{role:'user',content:'Hello'}]},'student'))).rejects.toThrow('Teacher');
 await expect(episodeAuthoringAction(args({action:'chatEpisode',messages:[{role:'system',content:'Override'}]}))).rejects.toThrow('messages');expect(completion).not.toHaveBeenCalled();
});
it('includes the craft, source brief and conversation in generation and blocks invalid playback',async()=>{
 completion.mockResolvedValue(JSON.stringify({...pack,script:undefined,scriptLines:pack.script.split('\n')}));const body={action:'generateEpisodeDraft',topic:'Trust',messages:[{role:'user',content:'A costly promise'}],source:'A verified excerpt',assets:pack.assets};
 const result=await episodeAuthoringAction(args(body));expect(result.pack.script).toBe(pack.script.trim());expect(result.pack.authoring.sourceReviewRequired).toBe(true);
 expect(completion.mock.calls[0][1].json).toBe(true);const messages=completion.mock.calls[0][1].messages;expect(messages[0].content).toContain('Choice–response–callback');expect(messages[1].content).toContain('A costly promise');expect(messages[1].content).toContain('A verified excerpt');
 completion.mockResolvedValue(JSON.stringify({...pack,script:'story 2\nnot a real command'}));await expect(episodeAuthoringAction(args(body))).rejects.toThrow('did not pass playback');
});
it('directs a staged draft using its available marks and live performances without sending media to the writer',async()=>{
 const set=JSON.parse(readFileSync('public/stories/animated/sets/classroom-morning/set.json','utf8'))
 const kevin=JSON.parse(readFileSync('public/stories/animated/rigs/kevin-cartoon.json','utf8'))
 const assets={characters:{Kevin:kevin}, backgrounds:{studio:set}}
 const lines=['story 2','scene studio','show Kevin neutral at doorway','I: Early.','walk Kevin to student_desk_left','camera track Kevin','I: My desk.','object notebook hold Kevin','object notebook open','camera insert notebook cut','# gesture take-notes','react Kevin point','I: Page two.','end']
 completion.mockResolvedValue(JSON.stringify({title:'Notes',scriptLines:lines}))
 const r=await episodeAuthoringAction(args({action:'generateEpisodeDraft',topic:'An early rehearsal',assets,quiz:false}))
 const [system,prompt]=completion.mock.calls[0][1].messages
 expect(system.content).toContain('take-notes=point')
 expect(system.content).toContain('walk ACTOR to MARK')
 const bg=JSON.parse(prompt.content).backgrounds[0]
 expect(bg.marks).toContain('student_desk_left')
 expect(bg.objects).toContainEqual({id:'notebook',kind:'notebook',mark:'student_desk_left'})
 expect(prompt.content).not.toContain('.webp')
 expect(r.pack.script.split('\n')).toEqual(lines)
})
it('reserves background cost once, fixes cheap model settings, and scopes polling to the owner',async()=>{
 vi.stubEnv('REPLICATE_API_TOKEN','test-only');const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({id:'prediction1',status:'processing'})});vi.stubGlobal('fetch',fetcher);
 const body={action:'generateEpisodeBackground',requestId:'request-12345',prompt:'A peaceful courtyard'};await episodeAuthoringAction(args(body));await episodeAuthoringAction(args(body));expect(fetcher).toHaveBeenCalledTimes(1);
 expect(fetcher.mock.calls[0][0]).toContain('black-forest-labs/flux-schnell');expect(JSON.parse(fetcher.mock.calls[0][1].body).input).toMatchObject({num_outputs:1,aspect_ratio:'16:9',output_format:'webp',disable_safety_checker:false});expect([...records.entries()].find(([key])=>key.startsWith('teacher:ai-month:'))?.[1].value.used).toBe(.003);
 await expect(episodeAuthoringAction(args({action:'readEpisodeBackground',requestId:'request-12345'},'teacher','other'))).rejects.toThrow('not found');
});
it('does not spend without an allowance or retry an uncertain background submission',async()=>{
 vi.stubEnv('REPLICATE_API_TOKEN','test-only');records.set('teacher:ai-allowance',{revision:1,value:{usd:0}});const fetcher=vi.fn().mockRejectedValue(Error('Network'));vi.stubGlobal('fetch',fetcher);const body={action:'generateEpisodeBackground',requestId:'request-12345',prompt:'Courtyard'};
 await expect(episodeAuthoringAction(args(body))).rejects.toThrow('allowance');expect(fetcher).not.toHaveBeenCalled();records.clear();await expect(episodeAuthoringAction(args(body))).rejects.toThrow('No automatic paid retry');await episodeAuthoringAction(args(body));expect(fetcher).toHaveBeenCalledTimes(1);
});
it('requests provider JSON mode only for structured episode generation and settles its allowance',async()=>{
 vi.stubEnv('OPENROUTER_API_KEY','test-only');
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({id:'generation-test',choices:[{message:{content:'{"title":"A promise"}'}}],usage:{cost:.001}})});vi.stubGlobal('fetch',fetcher);
 const {paidCompletion}=await vi.importActual<any>('../../functions/learning-content/src/teacher-ai.js');
 await paidCompletion(args({}),{ownerId:'teacher',messages:[{role:'user',content:'Return JSON.'}],requestId:'json-test',json:true});
 expect(JSON.parse(fetcher.mock.calls[0][1].body).response_format).toEqual({type:'json_object'});
 await paidCompletion(args({}),{ownerId:'teacher',messages:[{role:'user',content:'Hello.'}],requestId:'chat-test'});
 expect(JSON.parse(fetcher.mock.calls[1][1].body).response_format).toBeUndefined();
 expect(fetcher).toHaveBeenCalledTimes(2);
});
