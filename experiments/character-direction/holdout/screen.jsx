import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import StoryStage from '../../../src/components/animated/StoryStage.tsx';
import {compileStory,initialStoryState,settleStory,advanceStory} from '../../../functions/learning-content/src/story-engine.js';
import {actingAt} from '../../../functions/learning-content/src/facial-performance.js';
import '../../../src/components/animated/story-player.css';

const packs=JSON.parse(document.getElementById('data').textContent),root=createRoot(document.getElementById('stage'));
window.showTurn=(edition,ordinal,ms)=>{
 const pack=packs[edition],{story,errors}=compileStory(pack.script,pack.assets);
 if(errors.length)throw Error(JSON.stringify(errors));
 let state=settleStory(story,initialStoryState(story,7));
 for(let i=1;i<ordinal;i++)state=advanceStory(story,state,null);
 const current=story.nodes[state.cursor];
 flushSync(()=>root.render(<div className="animated-story story-modern"><StoryStage pack={pack} state={state}
  current={current} reduced motionPaused hideMotionControl rehearsalMs={ms} speaking={current.actor!=='I'}/></div>));
 return {text:current.text,shot:state.stage.camera,acting:actingAt(pack.script.split('\n'),current)};
};
