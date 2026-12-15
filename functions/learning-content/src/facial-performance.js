// These controls are displacements from the actor's own neutral drawing.
// Eyes (look, lift) are relative to the conversation partner. Positive lift looks up.
// A stage is a destination, including its moving hold. Clocks stop at the last one.
const stage = (at, thought, pose) => ({at, thought, pose});
const clip = (label, category, description, ...stages) => ({label, category, description, stages});
export const INTENTIONS = {
 'nervous-smile': clip('Conceal nervousness','Covering up','The smile gets there first. The eyes check for a verdict.',
   stage(270,'Offer the smile',{smile:.72,asym:.2,chin:.18}),stage(680,'Check their face',{smile:.65,left:.65,lids:.25,look:1,lean:.35}),stage(1160,'Stop showing teeth',{smile:.4,asym:.6,right:.28,cheek:.45,chin:-.35})),
 'pretend-understanding': clip('Pretend to understand','Covering up','A quick nod buys time while the eyes search for a clue.',
   stage(300,'Agree too soon',{smile:.55,left:.75,right:.7,chin:.55}),stage(670,'Nod',{smile:.4,chin:-.8}),stage(1120,'Search for context',{left:.5,right:-.2,look:-.8,lift:-.4,smile:.22})),
 'suppress-laugh': clip('Try not to laugh','Listening','One cheek betrays the laugh before the lips press together.',
   stage(390,'Catch the joke',{look:1,right:.5,asym:.15}),stage(820,'The smile escapes',{smile:.8,asym:.78,cheek:.9,lids:-.45,tilt:.4}),stage(1410,'Press it back',{smile:.12,asym:.65,cheek:.82,lids:-.32,chin:-.5})),
 'polite-disbelief': clip('Polite disbelief','Listening','Keep a civil smile while one brow asks the real question.',
   stage(440,'Hear them out',{smile:.3,look:1}),stage(1050,'Let one brow rise',{smile:.24,left:1,right:-.36,lids:-.28,tilt:-.45}),stage(1530,'Wait for evidence',{left:.95,right:-.4,lids:-.33,asym:.22,lean:-.4})),
 'restrained-frustration': clip('Contain frustration','Covering up','An impulse to object settles into a tight jaw.',
   stage(300,'Almost speak',{open:.38,left:-.65,right:-.48,lean:.3}),stage(730,'Swallow it',{smile:-.32,asym:-.25,left:-.85,right:-.69,lids:-.42,cheek:.55}),stage(1250,'Choose restraint',{look:-.55,smile:-.55,left:-.95,right:-.76,lids:-.32,cheek:.55,chin:.2})),
 'reluctant-agreement': clip('Reluctantly agree','Changing course','Look aside, concede a small nod, then meet their eye again.',
   stage(520,'Weigh the cost',{look:-1,lids:-.33,smile:-.35,tilt:-.5}),stage(1060,'Give the nod',{chin:-.9,left:.2,asym:-.38}),stage(1650,'Own the answer',{look:1,chin:-.5,right:.46,smile:.14,asym:-.72,tilt:.25})),
 'growing-suspicion': clip('Notice something suspicious','Listening','The head stills as the eyes narrow and track the other person.',
   stage(430,'Notice the change',{look:1,lids:.2,right:.38}),stage(980,'Study them',{look:1,lids:-.35,left:-.28,right:.58,lean:.4}),stage(1770,'Test the story',{look:1,lids:-.67,left:-.65,right:.85,tilt:.56,smile:-.25})),
 'sudden-realization': clip('Realize a mistake','Changing course','The eyes arrive at the answer before the jaw drops.',
   stage(290,'Search',{look:-.58,lift:.55,lids:-.28,left:-.35}),stage(510,'It clicks',{left:.95,right:.95,lids:.9,chin:.5,look:1}),stage(840,'Catch breath',{left:.8,right:.74,lids:.7,open:.92,lean:-.62}),stage(1450,'Recognize the cost',{left:.82,right:.73,lids:.38,open:.53,smile:-.1,chin:-.5})),
 'embarrassed-pride': clip('Be proud despite embarrassment','Covering up','Lift the chin, catch someone watching, then hide the grin.',
   stage(450,'Take credit',{chin:.8,smile:.88,cheek:.5}),stage(790,'Catch their eye',{look:1,left:.8,right:.48,smile:.5}),stage(1390,'Look down, still pleased',{lift:-.9,chin:-.6,smile:.55,asym:.65,cheek:.9})),
 'forced-enthusiasm': clip('Force enthusiasm','Covering up','A broad public grin stays in place a little too long as the eyes lose conviction.',
   stage(320,'Perform delight',{left:1,right:.9,smile:1,open:.5,chin:.75}),stage(870,'Hold the grin',{left:.72,right:.72,smile:1,open:.28}),stage(1550,'The eyes give up',{lids:-.29,smile:.94,open:.52,asym:.65,left:.68,right:-.34,cheek:.2,lean:-.32})),
 'genuine-delight': clip('Receive good news','Changing course','Recognition opens into a smile that reaches both cheeks.',
   stage(300,'Really?',{left:.7,right:.7,lids:.62,open:.32}),stage(690,'Enjoy the news',{smile:1,open:.75,cheek:1,lids:-.28,lean:.64,chin:.55}),stage(1460,'Share it',{smile:.92,cheek:.86,lids:-.37,look:1,tilt:.25})),
 'quiet-disappointment': clip('Hide disappointment','Listening','A small intake of breath subsides into a lowered gaze.',
   stage(320,'Take it in',{left:.48,right:.5,open:.28}),stage(860,'Look down',{lift:-1,smile:-.55,chin:-.6,lean:-.42}),stage(1430,'Compose the face',{lift:-.66,smile:-.36,lids:-.37,left:.32,right:.3,chin:-.55})),
 'fading-smile': clip('Let a smile disappear','Changing course','Hold the old smile through the bad news, then release it slowly.',
   stage(240,'Still smiling',{smile:1,cheek:.88,lids:-.22}),stage(690,'Understand',{smile:.75,cheek:.4,left:.58,right:.62,lids:.48}),stage(1600,'Let it go',{smile:-.35,chin:-.38,lids:-.22,lean:-.35})),
 'feign-innocence': clip('Attempt innocence','Covering up','Eyes dart aside before a conspicuously open, innocent stare.',
   stage(230,'Check the evidence',{look:-1,lift:-.5,lids:-.45}),stage(640,'Who, me?',{look:1,left:.95,right:.8,lids:.85,smile:.2,chin:.63}),stage(1220,'Hold eye contact',{look:1,left:.62,right:.68,lids:.68,smile:.34,asym:.28})),
 'instant-regret': clip('Regret saying it','Changing course','An open mouth stops short. The speaker pulls back from their own words.',
   stage(320,'Say it',{open:.65,smile:.45,lean:.42}),stage(570,'Hear it',{open:.4,left:.85,right:.91,lids:.77}),stage(1100,'Wish it back',{open:0,smile:-.6,look:-.9,lift:-.78,chin:-.75,lean:-.8})),
 'deadpan': clip('Wait, deadpan','Listening','A held level gaze, one deliberate blink, then precisely the same look.',
   stage(260,'Wait',{lids:-.4,look:1,lean:-.15}),stage(760,'Hold',{lids:-.4,look:1,lean:-.15}),stage(848,'Blink',{lids:-1,look:1,lean:-.15}),stage(1010,'Wait again',{lids:-.4,look:1,lean:-.15})),
 'try-to-interrupt': clip('Prepare to interrupt','Listening','Lean in and part the lips. Decide to let the speaker finish.',
   stage(430,'Form a reply',{left:.64,right:.38,open:.25,look:1}),stage(850,'Draw breath',{lean:.95,open:.6,chin:.45}),stage(1430,'Yield the floor',{lean:.2,smile:.1,left:.35,chin:-.3})),
 'lean-in': clip('Listen more closely','Listening','Follow the speaker, then bring the head and upper body closer.',
   stage(360,'Attend',{look:1,left:.5,right:.46}),stage(960,'Draw closer',{look:1,lean:.9,tilt:.34,lids:.35,open:.15}),stage(1490,'Stay with them',{look:1,lean:.67,tilt:.24,smile:.21})),
 'search-memory': clip('Search for a lost thought','Thinking','Start confident, doubt, scan up and away, then return empty-handed.',
   stage(300,'I have it',{chin:.68,smile:.68}),stage(670,'Where did it go?',{right:.84,left:-.22,smile:.1,lids:.25}),stage(1070,'Check the page',{lift:-1,look:-.5,chin:-.65}),stage(1600,'Search the ceiling',{lift:1,look:-.7,lids:.78,chin:.9,open:.43}),stage(2280,'Come up empty',{look:1,left:.6,right:.34,asym:-.42,smile:-.4,chin:-.5,lean:-.45})),
 'look-to-ceiling': clip('Search the ceiling','Thinking','The eyes find a high point. The chin follows; the thought never arrives.',
   stage(270,'Eyes up',{lift:1,look:-.35,lids:.82,left:.57,right:.39}),stage(680,'Follow with the chin',{lift:1,look:-.32,lids:.85,chin:1,open:.39,left:.68,right:.32}),stage(1540,'Wait for the idea',{lift:1,look:-.28,chin:.86,lids:.73,open:.26,left:.56,right:.36})),
 'trust-through-fear': clip('Offer trust while the body hesitates','Conversation','The eyes meet first. The hand braces before opening; the shoulders lag behind the words.',
   stage(300,'Meet their eyes',{look:1,left:.26,right:.22,brace:.35}),stage(710,'Brace before offering',{look:.6,lids:.26,brace:.85,hand:.8,lean:-.46}),stage(1410,'Let the hand open',{look:1,chin:.23,brace:.26,hand:-.64,lean:.23})),
 'brace-for-impact': clip('Brace at eye contact','Conversation','Startle backward, bring the wrists in, then look again.',
   stage(190,'Catch the glance',{look:1,lids:.85,brace:.40}),stage(480,'Recoil',{lean:-.97,chin:-.48,open:.34,lids:.88,brace:1,hand:.84}),stage(1340,'Look again',{look:.95,left:.34,right:.48,lean:-.32,brace:.35,hand:.32})),
 'hold-breath': clip('Hold a breath','Conversation','Inhale once, curl the hands and hold the highest point in silence.',
   stage(360,'Draw breath',{look:1,brace:.38,lids:.42,open:.22}),stage(810,'Close the fingers',{look:1,brace:.93,hand:.95,chin:-.25}),stage(1600,'Wait',{look:1,brace:.92,hand:1,chin:-.19,lids:.15})),
 'reconsider-question': clip('Almost ask a question','Conversation','The lips part and one hand starts up. The gaze drops before the hand retreats.',
   stage(420,'Find the words',{look:1,open:.78,lean:.62,hand:-.82,raise:1,left:.58}),stage(780,'Catch yourself mid-gesture',{open:.26,look:-.65,lift:-.65,lids:-.32,brace:.55,hand:.52,raise:.82,tilt:-.35}),stage(1310,'Let the hand fall',{look:-.72,lift:-.92,open:0,raise:.12,tilt:-.43,chin:-.65,lean:-.45}),stage(1910,'Ask the smaller question',{look:.68,open:.10,smile:.08,lean:-.21,hand:.18})),
 'release-breath': clip('Release the held breath','Conversation','Hold expectation for a moment, release the shoulders, then search the room.',
   stage(220,'Keep waiting',{look:1,hand:.9,brace:.9,lids:.36}),stage(790,'Exhale',{brace:-.66,hand:-.26,lids:-.6,chin:-.32,open:.32}),stage(1540,'Look again',{look:.6,brace:-.22,hand:-.22,chin:.12,left:.33})),
 'quiet-appraisal': clip('Study a sincere answer','Conversation','Hold the gaze, incline the head a little, let the thought register.',
   stage(420,'Give them time',{look:.85,lids:-.12}),stage(1120,'Consider their answer',{look:.95,tilt:.27,chin:-.21,lids:-.22}),stage(1860,'Receive it',{look:.78,smile:.21,chin:.15,brace:-.18})),
 'wait-for-answer': clip('Wait for more','Conversation','A questioning look outlasts the reply. Awareness slowly returns.',
   stage(380,'Expect another word',{look:1,left:.52,right:.36,chin:.24,lean:.30}),stage(1170,'Still waiting',{look:1,open:.18,brace:.21,left:.42}),stage(2010,'Come back to the room',{look:.17,lids:-.15,lift:-.34,chin:-.20,lean:-.18})),
 'expectation-falls':clip('That is all?','Changing course','Lean into the promised answer. The eyebrows stay up after the shoulders and waiting hand fall.',
   stage(340,'Ready for the answer',{lean:.8,chin:.43,left:.65,right:.6,raise:.48,open:.15}),stage(790,'The answer is over',{lean:.60,lids:.72,raise:.48,open:.48}),
   stage(1320,'Lose height',{lean:-.65,chin:-.85,shoulder:-.88,raise:.03,open:.18}),stage(1810,'Look back for more',{left:.92,right:.1,tilt:-.35,lean:-.34,shoulder:-.58})),
 'weigh-an-answer':clip('Turn an idea over','Conversation','Hold, taste the lip, then incline the head on two uneven arcs.',
   stage(390,'Consider',{look:.45,lids:-.21}),stage(650,'Taste',{lick:1,chin:.28,look:.12}),stage(1010,'First possibility',{tilt:-.77,chin:.16,lift:-.25}),
   stage(1450,'Other possibility',{tilt:.87,look:.3}),stage(1900,'Test it again',{tilt:-.38,lids:-.24}),stage(2240,'Answer',{look:.88,chin:.24})),
 'receive-kindness':clip('Caught off guard by kindness','Changing course','An instinctive brace gives way to a genuine opening.',
   stage(360,'Brace',{brace:.68,lean:-.45,lids:.65}),stage(750,'Meet the other person',{look:.97,open:.35,left:.6}),stage(1420,'Allow it',{shoulder:-.74,hand:-.6,smile:.71,lids:-.17,lean:.30}),stage(1950,'Stay open',{smile:.30,chin:.23,look:.78})),
 'scratch-and-tease':clip('Find the joke','Conversation','The eyes drop before the free hand rises to the hair. A smile starts before the hand comes home.',
   stage(280,'Buy time',{look:-.7,lift:-.78,tilt:.36,shoulder:.28}),stage(780,'Reach the nape',{nape:1,shoulder:.85,tilt:.76,look:-.64,chin:-.36}),
   stage(1010,'Scratch',{nape:.94,shoulder:.84,tilt:.69,look:-.16}),stage(1220,'Find the idea',{nape:1,shoulder:.78,tilt:.65,right:.76,smile:.34,asym:.68}),
   stage(1500,'Check the listener',{nape:.91,look:.98,smile:.69,asym:.90,tilt:.45}),stage(1930,'Lower the hand',{nape:.18,look:1,smile:.59,lean:.45}),stage(2370,'Deliver',{look:.87,right:.47,smile:.43,lean:.35})),
 'dry-amusement':clip('A joke kept almost private','Listening','The eyes hold while the face betrays a brief private response.',
   stage(470,'Listen',{look:.88}),stage(910,'Hold the thought',{look:.82,lids:-.48,right:.30,tilt:.28}),stage(1510,'Let it show',{smile:.53,asym:.57,cheek:.55,tilt:-.34}),stage(2130,'Settle',{look:.73,smile:.15,lids:-.12})),
 'laugh-break':clip('A laugh gets through','Changing course','An intake, a single snort and a late recovery of the shoulders.',
   stage(300,'Try to hold it',{hand:.62,brace:.55,raise:.31,lids:-.4,cheek:.7,smile:.44}),stage(570,'Break',{raise:.72,chin:-.91,lean:.93,lids:-.95,shoulder:1,open:.86,smile:.99,tilt:.62}),
   stage(920,'Catch a breath',{raise:.56,shoulder:-.83,chin:.46,tilt:.62,smile:.89,cheek:.68,lean:-.46}),stage(1540,'Settle',{raise:.17,shoulder:-.22,look:.9,smile:.69,tilt:.23})),
 'recover-dignity':clip('Recover your dignity','Changing course','Catch breath, straighten, then check whether anyone saw.',
   stage(340,'Catch breath',{lean:.67,shoulder:.71,open:.42,chin:-.68}),stage(870,'Stand a little taller',{shoulder:-.56,chin:.65,look:-.65}),stage(1480,'Look back',{look:.85,smile:.20,asym:.66})),
 'caught-mid-motion':clip('Stopped at the threshold','Listening','The moving body arrests first. The eyes return, then the head follows and holds.',
   stage(180,'Stop',{brace:1,shoulder:.70,lids:.66}),stage(400,'Eyes return',{look:1,brace:.77,lids:.72}),stage(840,'Turn and wait',{tilt:-.79,left:.68,right:.54,chin:.26,open:.38,look:1}),stage(2200,'Hold',{tilt:-.79,left:.68,right:.54,chin:.26,open:.38,look:1})),
 'recover-composure': clip('Recover composure','Changing course','Look down, take a measured breath, and manage a smaller, honest smile.',
   stage(420,'Look down',{lift:-.9,left:.45,right:.39,smile:-.38,chin:-.65}),stage(910,'Collect yourself',{lids:-.78,open:.12,chin:.25}),stage(1530,'Try again',{look:1,smile:.48,cheek:.38,chin:.29})),
};

// Controls are bounded. Profiles affect the delivery of an intention, never the art.
export const PERFORMANCE_PROFILES = {
 'quick-thinking':{label:'Quick thinking',delivery:'hands-first',tempo:.90,amplitude:1,brow:1.05,lean:1.05,asymmetry:.14,voice:1,gesture:1.05,posture:.30,listener:'wait-for-answer'},
 deliberate:{label:'Deliberate',delivery:'gaze-first',tempo:1.12,amplitude:.88,brow:.56,lean:.56,asymmetry:.04,voice:.82,gesture:.55,posture:0,listener:'quiet-appraisal'},
 guarded:{label:'Guarded',tempo:1.1,amplitude:.94,brow:.89,lean:.88,asymmetry:.08,voice:.95,gesture:.9,posture:.24,listener:'wait-for-answer'},
 measured:{label:'Measured',tempo:1.26,amplitude:.69,brow:.51,lean:.47,asymmetry:.03,voice:.82,gesture:.65,posture:0,listener:'quiet-appraisal'},
 neutral:{label:'Balanced',tempo:1,amplitude:1,brow:1,lean:1,asymmetry:0,voice:1,gesture:1,posture:0,listener:'lean-in'},
 kevin:{label:'Kevin',tempo:.88,amplitude:1.12,brow:1.07,lean:1.25,asymmetry:.15,voice:.9,gesture:1.12,posture:1.3,listener:'try-to-interrupt'},
 mei:{label:'Mei',tempo:1.14,amplitude:.89,brow:1.29,lean:.68,asymmetry:.22,voice:1.08,gesture:.85,posture:-.65,listener:'polite-disbelief'},
 hepting:{label:'Mr. Hepting',tempo:1.09,amplitude:1.02,brow:1.03,lean:1.13,asymmetry:.03,voice:1.12,gesture:1.03,posture:.55,listener:'lean-in'},
};
export const FACE_REST = {left:0,right:0,lids:0,look:0,lift:0,smile:0,open:0,asym:0,cheek:0,tilt:0,chin:0,lean:0,brace:0,hand:0,raise:0,nape:0,shoulder:0,lick:0};
const strength={subtle:.62,normal:1,strong:1.19};
const clamp=(n,min=-1,max=1)=>Math.max(min,Math.min(max,n));
export function actingDirection(actor,intention,intensity='normal',delayMs=0){
 if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(actor)||!Object.hasOwn(INTENTIONS,intention)||!Object.hasOwn(strength,intensity)||!Number.isInteger(delayMs)||delayMs<0||delayMs>3000)return '';
 return '# acting '+actor+' '+intention+(intensity==='normal'?'':' '+intensity)+(delayMs?' after '+delayMs:'');
}
export function actingAt(lines,node){
 const result=Object.create(null);
 if(!node||!['say','narrate'].includes(node.type))return result;
 for(let i=node.line-2;i>=0;i--){
  const line=lines[i]?.trim();
  if(!line)continue;
  if(!line.startsWith('#'))break;
  const match=/^#\s+acting\s+([A-Za-z][\w-]*)\s+([a-z-]+)(?:\s+(normal|strong|subtle))?(?:\s+after\s+(\d{1,4}))?$/.exec(line);
  if(match&&Number(match[4]||0)<=3000&&Object.hasOwn(INTENTIONS,match[2])&&!result[match[1]])result[match[1]]={intention:match[2],intensity:match[3]||'normal',...(Number(match[4])?{delayMs:Number(match[4])}:{})};
 }
 return result;
}
// An actor can communicate the same thought by taking a different route through the pose.
const privateAmusement={
 'hands-first':[stage(300,'Hand starts first',{raise:.66,look:-.3,right:.66}),stage(670,'Suppress the grin',{raise:.84,nape:.30,lids:-.39,smile:.84,asym:.81,lean:.56}),stage(1280,'Catch the listener’s eye',{look:1,raise:.25,shoulder:.56,smile:.67}),stage(2130,'Settle',{look:.78,smile:.28,tilt:.28})],
 'gaze-first':[stage(475,'Give no answer yet',{look:.98}),stage(885,'Consider the joke',{look:.76,lids:-.95,tilt:-.75,chin:.53}),stage(1170,'Let the silence hang',{look:.76,lids:-.95,tilt:-.75,chin:.53}),stage(1600,'Small private admission',{tilt:.57,lids:-.35,smile:.72,asym:.61,chin:.24}),stage(2130,'Settle',{look:.85,smile:.38,tilt:.36,chin:.18})],
};
const expectantYouth=[stage(340,'Ready to start',{lean:.8,chin:.51,raise:.46,left:.78,right:.54}),stage(820,'Hold the question',{look:1,raise:.53,lean:.85,open:.24,shoulder:.48}),stage(1460,'Wait',{look:1,raise:.37,chin:.36,left:.82,lean:.54}),stage(2010,'Listen',{look:1,raise:.26,left:.66,chin:.32,lean:.43})];
export function sampleIntention(cue,elapsed,profile=PERFORMANCE_PROFILES.neutral){
 const clip=INTENTIONS[cue?.intention];
 if(!clip||!Array.isArray(clip.stages))return {...FACE_REST};
 // Keep exact authored boundaries stable after a tempo multiply/divide round trip.
 const ms=Math.round(Math.max(0,elapsed-(cue.delayMs||0))/profile.tempo*1e6)/1e6;
 let previous={at:0,pose:FACE_REST};
 const stages=cue.intention==='dry-amusement'&&privateAmusement[profile.delivery]||
  cue.intention==='wait-for-answer'&&profile.delivery==='hands-first'&&expectantYouth||clip.stages;
 const next=stages.find(stage=>{if(stage.at>=ms)return true;previous=stage;return false})||previous;
 const fraction=next.at===previous.at?1:clamp((ms-previous.at)/(next.at-previous.at),0,1);
 const t=fraction*fraction*(3-2*fraction),gain=strength[cue.intensity]||1;
 const pose={};
 for(const key of Object.keys(FACE_REST)){
  const start=previous.pose[key]||0,end=next.pose[key]||0;
  const amount=key==='lean'?profile.lean:key==='left'||key==='right'?profile.brow:profile.amplitude;
  const value=t>=1-Number.EPSILON?end:t===0?start:start+(end-start)*t;
  pose[key]=clamp(value*gain*amount);
 }
 // A deliberate blink closes fully even during a restrained performance.
 if(cue.intention==='deadpan'&&ms>760&&ms<1010){
  const envelope=ms<=848?(ms-760)/88:(1010-ms)/162;
  pose.lids=Math.min(pose.lids,-.4-.6*envelope);
 }
 pose.asym=clamp(pose.asym+profile.asymmetry*pose.smile);
 return pose;
}

// Respond to an authored change in tone. Ordinary dialogue leaves the listener still.
// The director may override this suggestion per actor and beat with an acting marker.
export function suggestListening(emotion,profile=PERFORMANCE_PROFILES.neutral){
 const response={excited:profile.listener,shocked:'lean-in',embarrassed:'quiet-disappointment',pleading:'reluctant-agreement',proud:profile.listener,scared:'lean-in'}[emotion];
 return response?{intention:response,intensity:'subtle'}:undefined;
}
