import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import StoryStage from '../../src/components/animated/StoryStage';
import {inspectRenderedContact} from '../../src/components/animated/contact-inspection';
import '../../src/components/animated/story-player.css';

export async function mount(container,_assets,take){
  const root=createRoot(container);
  let last;
  return {draw(frame){
    last=frame;
    flushSync(()=>root.render(<div className="animated-story story-modern native-take"><StoryStage pack={take.pack}
      state={frame.beat.state} current={frame.beat.node} reduced motionPaused hideMotionControl
      speaking={frame.beat.node.actor!=='I'} rehearsalMs={frame.poseTime}/></div>));
  },inspect(){
    const stage=container.querySelector('.story-stage');
    const found=inspectRenderedContact(stage,'pencil');
    const prop=stage.querySelector('[data-contact-object="pencil"]');
    const width=prop?.getBoundingClientRect().width;
    const k=960/stage.getBoundingClientRect().width;
    return {count:found.count,owner:found.owner,phase:found.phase,gripError:found.error===undefined?null:found.error*k,
      pencilLength:width*k,source:'SVG world matrices',issues:found.issues};
  },destroy(){root.unmount();}};
}
