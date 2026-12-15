import {PERFORMANCE_PROFILES} from './facial-performance.js';
import {catRigError} from './animal-motion.js';
import {illustrationError} from './seated-illustration.js';
import {STAGE_CAMERAS} from './cinematic-stage.js';
/** Closed, versioned vocabulary shared by parser, renderer, studio and authoring tools. */
export const ACTING_VERSION=9;
export const CHARACTER_OPTIONS={age:['teen','adult','elder'],hair:['layered','side-part','long','bob','cropped','tousled','bun','swept','ponytail'],glasses:['none','round'],outfit:['uniform','teacher','tunic','robe','workshirt','cardigan','suit'],face:['default','oval','round','angular','lean','broad','scrappy','spirited','kevin'],eyes:['default','keen','gentle','narrow'],facialHair:['none','full']};
export const EMOTIONS=['neutral','happy','worried','sad','angry','surprised','curious','confused','skeptical','embarrassed','relieved','determined','shocked','laughing','excited','scared','frustrated','proud','pleading','disappointed'];
export const PROPS=['none','phone','sword','bow','lance','rubber-duck','pool-noodle'];
export const RESTS=['seated','reclining','lying','arms-crossed','kneeling','crouched','sheltered','relaxed','attentive','guarded','downcast'];
export const TALKS=['cross-arms','phone-talk','phone-shout','explain','reassure','question','insist','hesitant','celebrate','shock','laugh','rage','excited','scared','facepalm','proud','plead','disappointed'];
export const RESPONSES=['wince','support','brace','cross-arms','lance-threat','kneel','crouch','duck','cover-head','phone-talk','phone-shout','sword-strike','draw-bow','cast-beam','nod','shake-head','shrug','point','wave','recoil','laugh','sigh','bow','cheer','reach','cower','stumble','strike','block','dodge','shock','rage','excited','scared','facepalm','proud','plead','disappointed'];
/** Explicit outcomes: choreography never rolls a result or changes the literary plot. */
export const ACTIONS={
 'mounted-charge':{paired:false,actor:'mounted-charge',prop:'lance',description:'Ride a visible horse forward with a levelled lance in one finite charge. The horse is shown for this action caption only; no impact or fall is implied.'},
 wince:{paired:false,actor:'wince',description:'Draw one hand to the ribs and bend slightly with a pained flinch. No recovery or injury outcome is implied.'},
 steady:{paired:true,actor:'support',target:'brace',prop:'none',description:'Step close and offer a supporting arm as the other character braces. A mimed helping gesture; narrate any rise or remount separately.'},
 'cross-arms':{paired:false,actor:'cross-arms',prop:'none',description:'Fold both arms tightly across the chest. Follow with rest Actor arms-crossed to stay folded during speech.'},
 'lance-threat':{paired:true,actor:'lance-threat',target:'cower',prop:'lance',description:'Level a visible lance at another character, who draws back. No thrust or hit; the lance stays held.'},
 kneel:{paired:false,actor:'kneel',description:'Lower onto one knee, pause, then rise. Use rest Actor kneeling to remain down.'},
 crouch:{paired:false,actor:'crouch',description:'Bend both knees into a low crouch, then rise. Use rest Actor crouched to stay low.'},
 duck:{paired:false,actor:'duck',description:'Drop the head and bend the knees beneath an incoming threat, then recover.'},
 'cover-head':{paired:false,actor:'cover-head',description:'Crouch with both hands shielding the head. Use rest Actor sheltered to hold the pose.'},
 'attack-ducked':{paired:true,actor:'strike',target:'duck',description:'A strike passes over the target as they duck; no hit lands.'},
 'phone-talk':{paired:false,actor:'phone-talk',prop:'phone',description:'Hold a visible phone at the ear and talk. The phone stays equipped until prop Actor none.'},
 'phone-shout':{paired:false,actor:'phone-shout',prop:'phone',description:'Keep the phone at the ear while leaning forward and emphasizing with the free hand.'},
 'sword-strike':{paired:true,actor:'sword-strike',target:'recoil',prop:'sword',description:'Strike with a visible sword; the target recoils without gore.'},
 'sword-blocked':{paired:true,actor:'sword-strike',target:'block',prop:'sword',description:'A sword strike meets the target’s guard; no hit lands.'},
 'sword-dodged':{paired:true,actor:'sword-strike',target:'dodge',prop:'sword',description:'The target dodges the sword strike.'},
 'shoot-arrow':{paired:true,actor:'draw-bow',target:'recoil',prop:'bow',description:'Draw the bowstring and release a visible arrow toward the target, who recoils.'},
 'magic-beam':{paired:true,actor:'cast-beam',target:'recoil',prop:'none',description:'Extend an empty palm and cast a finite beam toward the target, who recoils.'},
 attack:{paired:true,actor:'strike',target:'recoil',description:'A stylized lunge and strike; the other character recoils.'},
 'attack-blocked':{paired:true,actor:'strike',target:'block',description:'A strike meets a raised guard; both return to their marks.'},
 'attack-dodged':{paired:true,actor:'strike',target:'dodge',description:'A strike misses as the other character leans away.'},
 challenge:{paired:true,actor:'point',target:'shrug',description:'One character challenges; the other answers with a shrug.'},
 give:{paired:true,actor:'reach',target:'reach',description:'Both reach for a mimed handoff; describe the object in the caption.'},
 bow:{paired:false,actor:'bow',description:'A brief formal bow.'},
 cheer:{paired:false,actor:'cheer',description:'An enthusiastic raised-arm celebration.'},
 reach:{paired:false,actor:'reach',description:'Reach out to inspect or take something described in the caption.'},
 cower:{paired:false,actor:'cower',description:'Cover the head and draw back.'},
 stumble:{paired:false,actor:'stumble',description:'Lose balance, catch it, and return upright.'},
};
export const ACTION_DURATION=2200;
export const MOVES=['enter','exit','far-left','left','center','right','far-right','turn','nod','shake','bounce','recoil'];
export const EFFECTS=['fade','closeup','shake','magic'];
export const CAMERAS=['auto','wide','medium','close','two','action','speaker','listener',...STAGE_CAMERAS];
export const RIG_PARTS=['torso','pelvis','head','leftUpperArm','leftForearm','leftHand','rightUpperArm','rightForearm','rightHand','leftThigh','leftShin','rightThigh','rightShin'];
export const AUTO_ACTING={
 shocked:{rest:'attentive',talk:'shock'},laughing:{rest:'relaxed',talk:'laugh'},
 excited:{rest:'attentive',talk:'excited'},scared:{rest:'guarded',talk:'scared'},
 frustrated:{rest:'downcast',talk:'facepalm'},proud:{rest:'attentive',talk:'proud'},
 pleading:{rest:'guarded',talk:'plead'},disappointed:{rest:'downcast',talk:'disappointed'},
 neutral:{rest:'relaxed',talk:'explain'},happy:{rest:'relaxed',talk:'celebrate'},
 worried:{rest:'guarded',talk:'hesitant'},sad:{rest:'downcast',talk:'hesitant'},
 angry:{rest:'guarded',talk:'rage'},surprised:{rest:'attentive',talk:'question'},
 curious:{rest:'attentive',talk:'question'},confused:{rest:'attentive',talk:'question'},
 skeptical:{rest:'guarded',talk:'question'},embarrassed:{rest:'downcast',talk:'hesitant'},
 relieved:{rest:'relaxed',talk:'reassure'},determined:{rest:'attentive',talk:'insist'},
};
// Joint angles in degrees. Every preset uses the same anatomy; skins supply only artwork.
const kneeling={bodyDrop:115,leftFootX:89,rightFootX:16,leftBend:-1,rightBend:-1,head:8,leftForearm:30,rightForearm:-35};
const crouched={bodyDrop:80,leftFootX:18,rightFootX:-18,leftBend:-1,rightBend:1,torso:10,head:8,leftForearm:40,rightForearm:-40};
const sheltered={...crouched,bodyDrop:95,torso:12,head:18,leftUpperArm:-160,leftForearm:-20,rightUpperArm:160,rightForearm:20};
const crossed={head:7,torso:3,leftUpperArm:-40,leftForearm:-85,leftHand:15,rightUpperArm:40,rightForearm:90,rightHand:-15};
export const POSES={
 seated:{bodyDrop:105,leftFootX:25,rightFootX:40,leftBend:1,rightBend:1,leftForearm:-35,rightForearm:35},
 reclining:{head:6,leftForearm:-35,rightForearm:35},
 lying:{leftForearm:-20,rightForearm:20},
 'mounted-charge':{torso:9,head:-4,rightUpperArm:-75,rightForearm:-15,rightHand:180,leftUpperArm:-10,leftForearm:-70},
 wince:{torso:14,head:13,leftUpperArm:12,leftForearm:-90,rightUpperArm:5,rightForearm:-30},
 support:{torso:8,head:5,rightUpperArm:-55,rightForearm:-25,leftForearm:25},
 brace:{torso:10,head:12,leftUpperArm:-20,leftForearm:-35,rightForearm:30},
 'arms-crossed':crossed,'cross-arms':crossed,
 'lance-hold':{rightUpperArm:-15,rightForearm:-25,rightHand:40},
 'lance-threat':{torso:5,rightUpperArm:-75,rightForearm:-15,rightHand:180,leftForearm:25},
 kneeling,crouched,sheltered,kneel:kneeling,crouch:crouched,
 duck:{...crouched,bodyDrop:105,torso:22,head:20,leftForearm:75,rightForearm:-75},
 'cover-head':sheltered,
 'phone-hold':{rightUpperArm:100,rightForearm:135,rightHand:125},
 'phone-talk':{head:3,leftUpperArm:20,leftForearm:48},
 'phone-shout':{torso:8,head:4,leftUpperArm:35,leftForearm:-65},
 'sword-hold':{rightUpperArm:-18,rightForearm:-30,rightHand:48},
 'sword-strike':{torso:6,rightUpperArm:-70,rightForearm:-15,rightHand:85,leftForearm:35},
 'bow-hold':{rightUpperArm:-36,rightForearm:-25,rightHand:61,leftUpperArm:-15,leftForearm:-55},
 'draw-bow':{rightUpperArm:-78,rightForearm:-12,rightHand:90,leftUpperArm:-60,leftForearm:-75},
 'cast-beam':{rightUpperArm:-78,rightForearm:-12,rightHand:0,leftForearm:40},
 bow:{torso:16,head:18,leftUpperArm:-6,rightUpperArm:6},
 cheer:{head:-9,leftUpperArm:100,leftForearm:35,rightUpperArm:-100,rightForearm:-35},
 reach:{head:4,rightUpperArm:-55,rightForearm:-20},
 cower:{torso:-10,head:12,leftUpperArm:-30,leftForearm:-135,rightUpperArm:30,rightForearm:135},
 stumble:{torso:10,head:-10,leftUpperArm:65,leftForearm:20,rightUpperArm:-65,rightForearm:-20},
 strike:{torso:8,head:-5,rightUpperArm:-80,rightForearm:-10,rightHand:0,leftForearm:40},
 block:{torso:-4,head:4,leftUpperArm:-35,leftForearm:-125,rightUpperArm:35,rightForearm:125},
 dodge:{torso:-15,head:10,leftForearm:25,rightForearm:-25},
 relaxed:{},attentive:{head:-3,leftForearm:8,rightForearm:-8},
 guarded:{head:3,leftUpperArm:-12,leftForearm:-42,rightUpperArm:12,rightForearm:42},
 downcast:{head:8,torso:2,leftUpperArm:3,rightUpperArm:-3},
 explain:{head:-3,rightUpperArm:-24,rightForearm:-62,rightHand:-12},
 reassure:{head:-5,leftUpperArm:12,leftForearm:45,rightUpperArm:-15,rightForearm:-44},
 question:{head:7,leftUpperArm:22,leftForearm:63,rightUpperArm:-22,rightForearm:-63},
 insist:{head:-2,rightUpperArm:-30,rightForearm:-86,rightHand:12},
 hesitant:{head:8,leftUpperArm:8,leftForearm:30,rightForearm:-12},
 celebrate:{head:-5,leftUpperArm:48,leftForearm:75,rightUpperArm:-48,rightForearm:-75},
 nod:{head:12},'shake-head':{head:-10},
 shrug:{head:7,leftUpperArm:30,leftForearm:60,rightUpperArm:-30,rightForearm:-60},
 point:{head:-5,rightUpperArm:-70,rightForearm:-15,rightHand:0},
 wave:{rightUpperArm:-55,rightForearm:-110,rightHand:-15},
 recoil:{torso:-5,head:7,leftUpperArm:20,leftForearm:80,rightUpperArm:-20,rightForearm:-80},
 shock:{torso:-8,head:-7,leftUpperArm:-100,leftForearm:-115,rightUpperArm:100,rightForearm:115,leftHand:20,rightHand:-20},
 laugh:{head:-28,torso:-14,leftUpperArm:15,leftForearm:-95,rightUpperArm:-15,rightForearm:95},
 rage:{torso:10,head:8,leftUpperArm:28,leftForearm:-75,rightUpperArm:-28,rightForearm:75},
 excited:{head:-12,leftUpperArm:130,leftForearm:25,rightUpperArm:-130,rightForearm:-25},
 scared:{torso:-15,head:10,leftUpperArm:-55,leftForearm:-125,rightUpperArm:55,rightForearm:125},
 facepalm:{torso:8,head:15,rightUpperArm:88,rightForearm:140,rightHand:-20,leftForearm:12},
 proud:{torso:-8,head:-14,leftUpperArm:45,leftForearm:-110,rightUpperArm:-45,rightForearm:110},
 plead:{torso:8,head:-8,leftUpperArm:-25,leftForearm:-110,rightUpperArm:25,rightForearm:110},
 disappointed:{torso:12,head:22,leftUpperArm:15,leftForearm:10,rightUpperArm:-15,rightForearm:-10},
 sigh:{head:9,torso:3,leftUpperArm:5,rightUpperArm:-5},
};
export const ACTING_DESCRIPTIONS={
 seated:'Remain on a stool with bent knees and grounded feet while the upper body speaks. Polished cartoon rigs only.',
 reclining:'Rest on a daybed with the head raised. Reserve adjacent space and frame the rest area separately.',
 lying:'Lie horizontally on a daybed with a supported head. Use a cut for entering an upper bunk; return to relaxed to stand.',
 support:'Extend an arm to offer support.',brace:'Lean forward and brace with bent arms.',
 'arms-crossed':'Keep both arms firmly folded across the chest, including while speaking. Pair with angry emotion for a sustained angry stance.',
 kneeling:'Remain on one knee until the resting pose changes.',crouched:'Remain low with bent knees.',sheltered:'Stay crouched with hands shielding the head.',
 shock:'Both hands fly to the cheeks as the eyes widen and mouth opens.',rage:'Clench both fists and swing the arms in two frustrated emphases.',excited:'Throw both hands overhead with an eager bounce.',scared:'Recoil with open hands shielding the face.',facepalm:'Bring one hand over the face and bow the head.',proud:'Plant hands at the waist and lift the chin.',plead:'Bring both hands together at the chest and lean forward.',disappointed:'Let both arms fall as the head and shoulders sink.',
 ...Object.fromEntries(Object.entries(ACTIONS).filter(([,a])=>!a.paired).map(([id,a])=>[id,a.description])),
 strike:'Extend the leading arm in a stylized strike.',block:'Raise both forearms to guard.',dodge:'Lean away and recover balance.',
 relaxed:'Soft breathing, occasional blink, shoulders at ease.',attentive:'Slight head tilt and alert listening.',guarded:'Arms held nearer the body; restrained movement.',downcast:'Lowered head and quieter breathing.',
 explain:'One open hand presents an idea.',reassure:'Gentle open hands and a sympathetic tilt.',question:'Both hands open with a questioning head tilt.',insist:'A firm single-hand emphasis.',hesitant:'Small hand movement and a tentative tilt.',celebrate:'Open arms and an upbeat emphasis.',
 nod:'One head nod, then return to rest.','shake-head':'A small side-to-side head motion.',shrug:'Raised forearms and a questioning tilt.',point:'Extend an arm toward something.',wave:'Lift a forearm and wave the hand.',recoil:'Lean back with raised forearms.',laugh:'Lean back, tip the head up and hold the belly through a burst of laughter.',sigh:'Head and shoulders settle downward.',
};
export function packageAssetEntries(pack){return [...Object.values(pack.assets?.backgrounds||{}).flatMap(b=>[b,...(b.stage?.layers||[])]),...Object.values(pack.assets?.characters||{}).flatMap(c=>[...Object.values(c.expressions||{}),...Object.values(c.rig?.parts||{}),...(c.rig?.head?[c.rig.head]:[]),...Object.values(c.rig?.views||{})]),...(pack.assets?.music?[pack.assets.music]:[])];}
export function validateRig(rig){
 if(rig?.preset==='cat-v1')return catRigError(rig);
 if(rig?.preset==='seated-illustration-v1')return illustrationError(rig);
 if(rig?.handDressings&&(!['cartoon-v1'].includes(rig.preset)||typeof rig.handDressings!=='object'||Array.isArray(rig.handDressings)||Object.entries(rig.handDressings).some(([side,d])=>!['left','right'].includes(side)||d!=='tape')))return 'Use a supported left or right hand dressing';
 if(rig?.performanceProfile&&!Object.hasOwn(PERFORMANCE_PROFILES,rig.performanceProfile))return 'Unknown performance profile';
 if(rig?.version===2&&rig.preset==='cartoon-v1'){if(rig.style!==undefined&&!['manga','simple'].includes(rig.style))return 'Cartoon style must be simple or manga';if(!rig.palette||Object.keys(rig.palette).some(k=>!['skin','hair','shirt','glasses','beard','trim'].includes(k))||Object.values(rig.palette).some(v=>typeof v!=='string'||!/^#[0-9a-fA-F]{6}$/.test(v)))return 'Cartoon palette accepts only skin, hair, shirt, glasses, beard and trim hex colours';if(rig.appearance!==undefined&&(typeof rig.appearance!=='object'||rig.appearance===null||Array.isArray(rig.appearance)||Object.entries(rig.appearance).some(([k,v])=>!Object.hasOwn(CHARACTER_OPTIONS,k)||!CHARACTER_OPTIONS[k].includes(v))))return 'Cartoon appearance must use the shared age, hair, glasses, outfit, face, eyes and facialHair options';if(rig.parts)return 'Cartoon rigs use continuous vector shapes, not image parts';
  if(rig.finish!==undefined&&!['polished','hybrid'].includes(rig.finish))return 'Character finish must be polished or hybrid';
  if(rig.finish==='hybrid'&&!rig.head)return 'Hybrid characters require an embedded head';
  if(rig.head!==undefined){
   const h=rig.head;
   if(rig.finish!=='hybrid'||!h||typeof h!=='object'||Array.isArray(h)||Object.keys(h).some(k=>!['src','frame'].includes(k))||typeof h.src!=='string'||!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(h.src))return 'Hybrid heads must be embedded WebP images';
   if(!Array.isArray(h.frame)||h.frame.length!==4||h.frame.some(n=>typeof n!=='number'||!Number.isFinite(n))||h.frame[0]<-40||h.frame[0]>240||h.frame[1]<-40||h.frame[1]>240||h.frame[2]<40||h.frame[2]>240||h.frame[3]<40||h.frame[3]>260)return 'Hybrid head frame must have bounded x, y, width and height';
  }
  if(rig.views!==undefined){
   if(rig.finish!=='hybrid'||!rig.views||typeof rig.views!=='object'||Array.isArray(rig.views)||Object.keys(rig.views).some(k=>!['three-quarter','profile'].includes(k)))return 'Angle artwork requires named hybrid views';
   for(const [angle,v] of Object.entries(rig.views)){
    if(!v||typeof v!=='object'||Object.keys(v).some(k=>!['src','frame','anchors'].includes(k)))return 'Invalid angle artwork';
    const err=validateRig({...rig,views:undefined,head:{src:v.src,frame:v.frame}});if(err)return err;
    const a=v.anchors,point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=240);
    if(!a||Object.keys(a).some(k=>!['nearEye','farEye','mouth'].includes(k))||!point(a.nearEye)||!point(a.mouth)||(angle==='three-quarter'&&!point(a.farEye))||(a.farEye!==undefined&&!point(a.farEye)))return 'Angle artwork needs bounded eye and mouth anchors';
   }
  }
  return null;}
 if(!rig||rig.version!==1||rig.preset!=='teen-v1')return 'Use rig version 1 and the teen-v1 preset';
 if(!rig.parts||RIG_PARTS.some(k=>!rig.parts[k]?.src)||Object.keys(rig.parts).some(k=>!RIG_PARTS.includes(k)))return 'Rig requires exactly the 13 standard body parts';
 if(rig.faceSkin&&!/^#[0-9a-fA-F]{6}$/.test(rig.faceSkin))return 'Rig faceSkin must be a six-digit hex colour';
 return null;
}

/** Decoded payload plus metadata; shared so studio and backend enforce the same budget. */
export function packageContentBytes(pack){const copy=structuredClone(pack);let bytes=0;for(const a of packageAssetEntries(copy)){const data=String(a.src||'').split(',')[1]||'';bytes+=Math.floor(data.length*3/4)-(data.endsWith('==')?2:data.endsWith('=')?1:0);a.src='';}return bytes+new TextEncoder().encode(JSON.stringify(copy)).length;}

// Wrist targets are in the cartoon rig's 240 × 600 body coordinates. Solve the
// two rigid segments once when building the catalogue, outside the render loop.
// Mirrored elbow bends keep both sleeves attached and give the fingers a stable
// contact point. An optional final angle points the hand toward its subject.
function wrist(side, x, y, handAngle, outward = false) {
 const shoulderX = side === 'left' ? 76 : 164
 const dx = x - shoulderX, dy = y - 213
 const radians = Math.PI / 180
 const cosine = (dx * dx + dy * dy - 58 * 58 - 57 * 57) / (2 * 58 * 57)
 const bend = ((side === 'left') !== outward ? -1 : 1) * Math.acos(Math.max(-1, Math.min(1, cosine)))
 const tilt = Math.atan2(-dx, dy) - Math.atan2(57 * Math.sin(bend), 58 + 57 * Math.cos(bend))
 const degrees = angle => ((angle + 540) % 360) - 180
 const pose = {[side+'UpperArm']:degrees(tilt/radians), [side+'Forearm']:bend/radians}
 if (handAngle !== undefined) pose[side+'Hand'] = Math.max(-70, Math.min(70, degrees(handAngle - (tilt+bend)/radians)))
 return pose
}
const left = (x,y,angle) => wrist('left',x,y,angle)
const right = (x,y,angle) => wrist('right',x,y,angle)

// Choose the bend direction per gesture so the elbow stays below a raised
// hand. Keep that choice through all accents, including the approach.
const rightRaised = (x,y,angle) => wrist('right',x,y,angle,true)
const leftRaised = (x,y,angle) => wrist('left',x,y,angle,true)

// Each accent overrides the peak posture. Unspecified channels (including a
// seated actor's hips and planted feet) follow their authored rest state.
const conversationalClips = {
 'smooth-collar': {
  fallback:'sigh', description:'Pinch one side of the collar, straighten it, then check the other person.',
  hands:{right:'pinch'}, pose:{...right(135,212,166),head:8,gazeDY:2},
  accents:[[.12,{...right(160,298),head:3}],[.35,{}],[.50,{...right(140,218,145)}],[.64,{head:-3,gazeDY:0}]]
 },
 'count-on-fingers': {
  fallback:'point', description:'Raise one finger, unfold a second and then a third while listing reasons.',
  hands:{right:'count'}, pose:{...rightRaised(213,201,175),head:-4,fingers:3},
  accents:[[.13,{...rightRaised(168,270,145),fingers:0}],[.28,{fingers:1}],[.44,{fingers:2}],[.58,{}],[.76,{}]]
 },
 'catch-an-idea': {
  fallback:'point', description:'Look up first. A single finger rises as the thought arrives.',
  hands:{right:'index'}, pose:{...rightRaised(200,178,176),head:-9,gazeDY:-2},
  accents:[[.14,{...rightRaised(158,306),head:3,gazeDY:0}],[.27,{...rightRaised(176,273,127),head:-8}],[.46,{}],[.62,{head:-4,gazeDY:0}]]
 },
 'measure-a-little': {
  fallback:'point',description:'Hold finger and thumb a small distance apart and peer at the gap.',
  hands:{right:'pinch'}, pose:{...rightRaised(198,191,157),head:-10,torso:-4,gazeDX:2},
  accents:[[.14,{...rightRaised(164,289,102),torso:1}],[.36,{}],[.53,{...rightRaised(194,190,163),head:-15}],[.70,{head:-7}]]
 },
 'lose-train-of-thought': {
  fallback:'shrug',description:'Start a confident gesture, search sideways for the missing word, then deflate.',
  hands:{right:'index'},pose:{...rightRaised(188,232,138),head:-4},
  accents:[[.16,{...rightRaised(160,293,45)}],[.31,{}],[.47,{head:4,gazeDX:-2.8}],[.62,{...rightRaised(181,254,132),gazeDX:2.5}],[.74,{...rightRaised(172,281,82),head:9,gazeDY:2}]]
 },
 'offer-the-floor': {
  fallback:'reach',description:'Gather a hand near the chest, open the palm toward a partner, then listen.',
  pose:{...rightRaised(233,249,-82),torso:-3,head:4},
  accents:[[.19,{...rightRaised(143,255,70),torso:2}],[.43,{}],[.63,{head:-1}],[.75,{...rightRaised(225,257,-77)}]]
 },
 'deadpan-pause': {
  fallback:'nod',description:'Stop mid-response. Only the eyes move before a tiny tilt breaks the silence.',
  pose:{head:3,gazeDX:2.8},
  accents:[[.16,{head:0,gazeDX:0}],[.33,{head:0}],[.56,{head:0}],[.70,{}],[.80,{}]]
 },
 'hide-a-grin': {
  fallback:'laugh',description:'Turn a little away, lift the knuckles to one corner of the mouth, then peek back.',
  hands:{right:'loose-fist'},pose:{...right(139,168,159),torso:3,head:8,gazeDX:-2},
  accents:[[.14,{...right(153,270),head:3}],[.34,{}],[.47,{head:11,torso:6}],[.58,{}],[.71,{gazeDX:2,head:5}]]
 },
 'tiny-victory': {
  fallback:'cheer',description:'Tuck a fist in close, draw it down in one private victory pump, then compose yourself.',
  hands:{right:'loose-fist'},pose:{...rightRaised(175,237,143),torso:-3,head:-6},
  accents:[[.16,{...rightRaised(156,263),head:2}],[.34,{...rightRaised(181,214,150)}],[.47,{}],[.61,{...rightRaised(171,241,130),head:1}]]
 },
 'take-a-breath': {
  fallback:'sigh',description:'Lay a hand at the ribs, expand a little, hold, then ease the shoulders down.',
  pose:{...right(134,257,79),head:-5,torso:-3},
  accents:[[.18,{...right(148,276,62),head:4,torso:1}],[.45,{}],[.56,{}],[.79,{head:7,torso:3,...right(135,265,82)}]]
 },
 'cup-an-ear': {
  fallback:'reach',description:'Cup an ear, incline the head to listen, then lower the hand.',
  hands:{right:'cup'},pose:{...rightRaised(165,155,169),head:-7,torso:-3},
  accents:[[.14,{...rightRaised(194,265),head:5}],[.27,{...rightRaised(209,203,155)}],[.41,{}],[.58,{head:-12}],[.73,{head:-9}]]
 },
 'quiet-please': {
  fallback:'point',description:'Lift a single finger to the lips and wait for quiet.',
  hands:{right:'index'},pose:{...right(123,175,-178),head:2},
  accents:[[.15,{...right(148,265,110),head:-4}],[.38,{}],[.67,{}],[.78,{...right(130,187,157)}]]
 },
 'palm-stop': {
  fallback:'block',description:'Shift back a little as one palm rises to interrupt.',
  pose:{...rightRaised(218,201,-174),head:5,torso:4},
  accents:[[.13,{...rightRaised(169,270,121),head:-2,torso:1}],[.31,{}],[.52,{}],[.67,{...rightRaised(189,238,157),torso:1}]]
 },
 'weigh-options': {
  fallback:'shrug',description:'Balance an imagined alternative in each palm, comparing them in turn.',
  pose:{...leftRaised(36,247,81),...rightRaised(204,247,-81)},
  accents:[[.18,{...leftRaised(48,265,70),...rightRaised(179,286,-58)}],[.35,{...leftRaised(34,230,87),head:7,gazeDX:-2}],[.59,{...rightRaised(207,228,-87),head:-7,gazeDX:2}],[.74,{}]]
 },
 'rub-temple': {
  fallback:'sigh',description:'Press two fingers near the temple and make a small deliberate circle.',
  hands:{right:'pinch'},pose:{...rightRaised(165,153,164),head:-5},
  accents:[[.18,{...rightRaised(190,265),head:4}],[.29,{...rightRaised(202,206,154)}],[.40,{}],[.48,{...rightRaised(162,151,157)}],[.58,{...rightRaised(164,155,157)}],[.72,{}]]
 },
 'throw-up-hands': {
  fallback:'shrug',description:'Draw both elbows in, throw the hands out in exasperation, then let the energy drain.',
  pose:{...leftRaised(40,204,174),...rightRaised(204,202,-173),head:-6},
  accents:[[.19,{...leftRaised(89,266,-54),...rightRaised(156,270,54),head:8}],[.38,{}],[.49,{...leftRaised(36,203,151),head:-10}],[.67,{...leftRaised(35,242,95),...rightRaised(209,239,-95),head:5}]]
 },
 'brush-sleeve': {
  fallback:'reach',description:'Notice a speck on the opposite sleeve, brush it once, and check the spot.',
  pose:{...right(87,233,101),...left(70,317),head:9,gazeDX:-2,gazeDY:2},
  accents:[[.17,{...right(145,277,78)}],[.38,{...right(94,227,115)}],[.48,{}],[.63,{...right(78,248,93)}],[.75,{...right(111,260,83)}]]
 },
 'trace-a-plan': {
  fallback:'point',description:'Sketch a short route in the air, pausing at the corner before the last stroke.',
  hands:{right:'index'},pose:{...rightRaised(197,227,142),head:-3,gazeDX:1.8},
  accents:[[.18,{...rightRaised(156,264,129),gazeDX:0}],[.33,{...rightRaised(154,220,155)}],[.52,{}],[.59,{}],[.74,{...rightRaised(202,245,134),gazeDY:1.2}]]
 },
 'clasp-thanks': {
  fallback:'bow',description:'Meet both hands at the sternum, dip the head, and look up before releasing.',
  hands:{left:'cup',right:'cup'},pose:{...left(114,242,-74),...right(128,245,95),head:11,torso:4},
  accents:[[.16,{...left(92,277,-52),...right(148,281,56),head:-3,torso:0}],[.34,{head:0,torso:0}],[.53,{}],[.70,{head:-2,torso:1}]]
 },
 'find-footing': {
  fallback:'shrug',description:'Move weight onto one planted foot, catch the second shift and settle.',
  pose:{bodyDrop:7,pelvisX:12,torso:-4,head:2,...left(71,307,-8),...right(166,310,6)},
  accents:[[.14,{bodyDrop:3,pelvisX:-3,torso:1}],[.36,{}],[.49,{pelvisX:10,head:0}],
   [.67,{bodyDrop:5,pelvisX:-9,torso:3,head:-2}],[.81,{bodyDrop:3,pelvisX:-5,torso:1}]]
 },
 'catch-breath': {
  fallback:'sigh',description:'Brace after exertion, take one breath, and rise as the hands loosen.',
  pose:{bodyDrop:27,pelvisX:3,torso:14,head:9,...left(76,319),...right(160,320)},
  accents:[[.16,{bodyDrop:12,torso:8,head:4}],[.34,{}],[.50,{bodyDrop:23,head:3,torso:11}],
   [.62,{bodyDrop:27,head:8,torso:14}],[.78,{bodyDrop:12,torso:5,head:1}]]
 },
 'shoulder-release': {
  fallback:'sigh',description:'Brace, roll one shoulder loose, then soften through the other arm.',
  pose:{...left(58,303,-15),...right(173,310,12),head:6,torso:3},
  accents:[[.19,{...right(155,283,52),head:-7,torso:-4}],[.36,{...left(74,283,-36),head:9,torso:5}],[.53,{}],[.72,{...left(65,318,-8),head:-2,torso:1}]]
 },
}

// Normalized phase, peak pose and timed accents. Each motion travels through a
// compatible reaction, so earlier Story 2 readers still perform the fallback.
export const EVERYDAY = {
 'raise-hand':{fallback:'wave',description:'Volunteer, hesitate briefly and reach a little higher.',
  pose:{rightUpperArm:-126,rightForearm:-56,rightHand:3,head:-8,torso:-4},
  accents:[[.16,{rightUpperArm:-39,rightForearm:-68,head:5}],[.34,{rightUpperArm:-108,rightForearm:-65}],[.57,{}],[.7,{rightUpperArm:-142,rightForearm:-37,head:-12}]]},
 'think':{fallback:'sigh',description:'Rest fingers at the chin, then tip the head as an idea forms.',
  pose:{head:11,torso:4,rightUpperArm:56,rightForearm:141,rightHand:-8,leftUpperArm:-20,leftForearm:-91},
  accents:[[.2,{rightUpperArm:15,rightForearm:95,head:5}],[.38,{}],[.68,{head:-4,rightUpperArm:54}]]},
 'double-take':{fallback:'recoil',description:'Notice something, almost dismiss it, then look again.',
  pose:{head:-14,torso:-7,gazeDX:2.8,leftUpperArm:11,rightUpperArm:-18,rightForearm:-26},
  accents:[[.13,{head:-12,torso:-5}],[.28,{head:6,torso:2,gazeDX:-1.5,rightUpperArm:-5,rightForearm:0}],[.44,{}],[.64,{head:-13,torso:-6}]]},
 'lean-in':{fallback:'reach',description:'Incline toward the other person to catch a quiet reply.',
  pose:{head:-5,torso:16,leftUpperArm:8,rightUpperArm:6,rightForearm:10},
  accents:[[.12,{head:6,torso:-2}],[.4,{}],[.72,{head:2,torso:13}]]},
 'stifle-laugh':{fallback:'laugh',description:'Cover a smile as two small chuckles escape.',
  pose:{head:6,torso:6,rightUpperArm:81,rightForearm:117,rightHand:-9,leftUpperArm:-8,leftForearm:-78},
  accents:[[.26,{}],[.36,{head:10,torso:9}],[.46,{}],[.56,{head:12,torso:11}],[.72,{}]]},
 'fidget':{fallback:'shrug',description:'Bring the hands together and nervously wring them.',
  pose:{leftUpperArm:20,leftForearm:-101,rightUpperArm:-20,rightForearm:101,leftHand:25,rightHand:-25,head:12},
  accents:[[.26,{}],[.39,{rightUpperArm:-15,leftUpperArm:25}],[.53,{rightUpperArm:-25,leftUpperArm:15}],[.67,{}]]},
 'check-time':{fallback:'point',description:'Raise a wrist, glance down, then look back up.',
  pose:{leftUpperArm:12,leftForearm:-132,leftHand:20,rightUpperArm:-21,rightForearm:131,rightHand:4,head:15,torso:5,watch:1,gazeDY:2.6},
  accents:[[.22,{rightUpperArm:-12,rightForearm:28,head:5}],[.4,{}],[.62,{}],[.73,{head:-3,rightForearm:96,watch:0,gazeDY:0}]]},
 'applaud':{fallback:'cheer',description:'Clap twice at chest height, then let both arms drop.',
  pose:{...left(111,245,-41),...right(129,245,41),head:-5},
  accents:[[.2,{leftUpperArm:49,rightUpperArm:-49}],[.32,{}],[.45,{leftUpperArm:44,rightUpperArm:-44}],[.56,{}],[.72,{leftUpperArm:40,rightUpperArm:-40}]]},
 'hand-on-heart':{fallback:'bow',description:'Place a hand over the heart with a small sincere nod.',
  pose:{rightUpperArm:-13,rightForearm:138,rightHand:25,head:9,torso:6},
  accents:[[.29,{head:-4,torso:0}],[.49,{}],[.67,{head:3,torso:3}]]},
 'rub-neck':{fallback:'sigh',description:'Touch the side of the neck and tilt the head in embarrassment.',
  pose:{rightUpperArm:57,rightForearm:151,rightHand:-7,head:-14,torso:4},
  accents:[[.26,{}],[.4,{rightUpperArm:53,head:-18}],[.51,{}],[.65,{rightUpperArm:54,head:-11}]]},
 'read-book':{fallback:'reach',description:'Lift an open book, scan the page, then lower it.',
  pose:{leftUpperArm:66,leftForearm:-140,rightUpperArm:-66,rightForearm:140,head:12,torso:5,paper:1,gazeDY:2.6},
  accents:[[.14,{head:3,paper:0,leftForearm:-80,rightForearm:80}],[.32,{}],[.7,{head:19}],[.86,{paper:0,leftForearm:-80,rightForearm:80}]]},
 'take-notes':{fallback:'point',description:'Steady a notebook, make two short pencil strokes, then pause.',
  pose:{leftUpperArm:42,leftForearm:-130,rightUpperArm:-42,rightForearm:130,head:13,torso:5,paper:1,gazeDY:2.6},
  accents:[[.13,{paper:0,leftForearm:-77,rightForearm:77}],[.29,{}],[.38,{rightUpperArm:-50}],[.47,{rightUpperArm:-40,rightForearm:125}],[.57,{rightUpperArm:-49,rightForearm:126}],[.71,{}],[.85,{paper:0,leftForearm:-77,rightForearm:77}]]},
}
Object.assign(EVERYDAY, conversationalClips)
for(const [key,clip] of Object.entries(EVERYDAY))POSES[key]=clip.pose

export function everydayCommand(actor,key){
 if(!Object.hasOwn(EVERYDAY,key)||!/^[A-Za-z][A-Za-z0-9_-]*$/.test(actor))throw Error('Choose an everyday gesture and a staged actor.')
 return '# gesture '+key+'\nreact '+actor+' '+EVERYDAY[key].fallback
}
export function everydayAt(lines,cue){
 if(cue.type!=='react')return
 const key=/^# gesture ([a-z-]+)$/.exec(lines[cue.line-2]?.trim()||'')?.[1]
 if(key&&Object.hasOwn(EVERYDAY,key)&&EVERYDAY[key].fallback===cue.action)return key
}
