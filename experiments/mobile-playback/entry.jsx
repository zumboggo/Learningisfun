import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import StoryStage from '$stage';
import ConversationRehearsal from '$reel';
import {compileStory,initialStoryState,settleStory,advanceStory} from '$engine';
import '$css';

const pack=JSON.parse(document.getElementById('data').textContent);
const root=createRoot(document.getElementById('root'));
const mode=location.hash.slice(1)||'ordinary';
function Reader(){
 const [index,jump]=useState(0),shot=shots[index];
 window.go=label=>{
  const i=shots.findIndex(s=>s.label===label);
  if(i<0)throw Error('Missing label '+label);
  flushSync(()=>jump(i));
 };
 window.step=offset=>flushSync(()=>jump(Math.max(0,Math.min(shots.length-1,index+offset))));
 return <div className="animated-story story-modern reel-picture"><StoryStage pack={pack} state={shot.state}
  current={shot.node} speaking={false} reduced={false} hideMotionControl/></div>;
}
const shots=[];
if(mode==='ordinary'){
 const {story,errors}=compileStory(pack.script,pack.assets);if(errors.length)throw Error(JSON.stringify(errors));
 const at=new Map();for(const label of pack.presentation.animationLabels){
  let i=story.labels[label];while(!['say','act','choice','end'].includes(story.nodes[i].type))i++;
  at.set(i,label);
 }
 let state=settleStory(story,initialStoryState(story,1));
 while(!state.ended){const node=story.nodes[state.cursor],label=at.get(state.cursor);if(label)shots.push({label,state,node});state=advanceStory(story,state,node.options?.[0].id??null);}
}
flushSync(()=>root.render(mode==='ordinary'?<Reader/>:<ConversationRehearsal pack={pack}/>));
window.readyLabel=()=>mode==='ordinary'?document.querySelector('.story-stage')!==null:document.querySelector('select[aria-label="Select shot"]')!==null;
requestAnimationFrame(()=>requestAnimationFrame(()=>{window.stagePaintMs=performance.now();}));
