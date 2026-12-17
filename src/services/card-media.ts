import type { Generated } from '../../functions/learning-content/src/generated-cards.js';
import type { FlashcardCard } from '@/types';

export const mediaLabels = {
  language: 'Target language (e.g. zh-CN)', translationLanguage: 'Meaning language (e.g. en-US)',
  pronunciation: 'Pronunciation or pinyin', partOfSpeech: 'Part of speech', meanings: 'Additional meanings',
  example: 'Example sentence', exampleTranslation: 'Example translation', examplePronunciation: 'Example pronunciation',
  audio: 'Word recording', meaningAudio: 'Meaning recording', exampleAudio: 'Example recording',
  image: 'Image', imageAlt: 'Image description', source: 'Source', variant: 'Pronunciation variant',
} as const;
export type LanguageMedia = Partial<Record<keyof typeof mediaLabels,string>> & { generated?:Generated; reverse?: boolean; imageFront?: boolean };
export type Side = 'standard' | 'audio' | 'reverse';
export type Track = 'word' | 'meaning' | 'example';
export const speeds = [0.6,0.75,0.85,1,1.15,1.25,1.5];
export const defaultAudio = {
  examples:'original' as 'original'|'recent'|'favourite'|'rotate'|'none',
  mode:'standard' as Side|'mixed'|'listening', audioPercent:40, reversePercent:10, repeats:2, gap:400,
  visualMode:'source' as 'source'|'one'|'all'|'locate', deviceFirst:true, voiceURI:'', speed:1, volume:1, autoPrompt:false, onReveal:false, speakMeaning:false, speakExample:false, restart:true,
};
export type AudioSettings = typeof defaultAudio;
export const languagePresets = {
  'Standard Classroom': {mode:'standard', autoPrompt:false, onReveal:false},
  'Mandarin Balanced': {mode:'mixed',audioPercent:40,reversePercent:10,repeats:2,speed:1,onReveal:true},
  'Listening Intensive': {mode:'mixed',audioPercent:80,reversePercent:0,repeats:2},
  'Production Practice': {mode:'mixed',audioPercent:20,reversePercent:50},
} as const;
export function cleanAudio(raw: Partial<AudioSettings> = {}): AudioSettings {
  const out={...defaultAudio};
  if(raw.examples&&['original','recent','favourite','rotate','none'].includes(raw.examples))out.examples=raw.examples;
  if(['source','one','all','locate'].includes(raw.visualMode||''))out.visualMode=raw.visualMode!;
  const bound=(x:unknown,def:number,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)?Math.min(max,Math.max(min,x)):def;
  if(['standard','audio','reverse','mixed','listening'].includes(String(raw.mode))) out.mode=raw.mode!;
  out.audioPercent=Math.round(bound(raw.audioPercent,40,0,100));
  out.reversePercent=Math.round(bound(raw.reversePercent,10,0,100-out.audioPercent));
  out.repeats=Math.round(bound(raw.repeats,2,1,3)); out.gap=bound(raw.gap,400,0,1500);
  if(typeof raw.voiceURI==='string')out.voiceURI=raw.voiceURI.slice(0,500);
  out.speed=speeds.includes(raw.speed!)?raw.speed!:1; out.volume=bound(raw.volume,1,0,1);
  for(const k of ['deviceFirst','autoPrompt','onReveal','speakMeaning','speakExample','restart'] as const)
    if(typeof raw[k]==='boolean')out[k]=raw[k]!;
  return out;
}
export function parseMedia(raw?:string):LanguageMedia {
  if(!raw)return {};
  try {
    const obj=JSON.parse(raw), result:LanguageMedia={};
    for(const key of Object.keys(mediaLabels) as (keyof typeof mediaLabels)[])
      if(typeof obj[key]==='string' && obj[key].trim())result[key]=obj[key].trim();
    if(obj.generated&&['cloze','image'].includes(obj.generated.kind)&&typeof obj.generated.answer==='string'&&typeof obj.generated.sourceId==='string')result.generated=obj.generated;
    if(obj.reverse===true)result.reverse=true;
    if(obj.imageFront===true)result.imageFront=true;
    return result;
  } catch { return {}; }
}
export function trackFor(card:FlashcardCard,m:LanguageMedia,kind:Track) {
  if(kind==='meaning')return {text:m.generated?.meaning||card.back,lang:m.translationLanguage,asset:m.meaningAudio};
  if(kind==='example')return {text:m.example||'',lang:m.language,asset:m.exampleAudio};
  return {text:m.generated?.answer||card.front,lang:m.language,asset:m.audio};
}
export function selectSide(settings:AudioSettings, canListen:boolean, reversible:boolean, seed:string):Side {
  if(settings.mode!=='mixed'){
    if((settings.mode==='audio'||settings.mode==='listening')&&canListen)return 'audio';
    return settings.mode==='reverse'&&reversible?'reverse':'standard';
  }
  let h=2166136261;
  for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);h^=h>>>16;
  const listen=canListen?settings.audioPercent:0, reverse=reversible?settings.reversePercent:0;
  const value=((h>>>0)/4294967296)*(100-settings.audioPercent-settings.reversePercent+listen+reverse);
  return value<listen?'audio':value<listen+reverse?'reverse':'standard';
}
const csvKeys:Record<string,keyof typeof mediaLabels>={
  language:'language',translation_language:'translationLanguage',pinyin:'pronunciation',pronunciation:'pronunciation',
  part_of_speech:'partOfSpeech',additional_meanings:'meanings',example:'example',example_translation:'exampleTranslation',
  example_pronunciation:'examplePronunciation',audio_filename:'audio',meaning_audio_filename:'meaningAudio',
  example_audio_filename:'exampleAudio',image_filename:'image',image_alt:'imageAlt',variant:'variant',source:'source',
};
export function csvMedia(row:Record<string,string>):LanguageMedia {
  const fields=Object.fromEntries(Object.entries(row).map(([k,v])=>[k.trim().toLowerCase(),v.trim()]));
  if(!Object.keys(fields).some(k=>k==='language'||k==='reverse'||k.endsWith('_filename')||k==='pinyin'))return {};
  const m:LanguageMedia={};
  for(const [key,field] of Object.entries(csvKeys))if(fields[key])m[field]=fields[key];
  if(fields.reverse? /^(true|yes|1)$/i.test(fields.reverse):Boolean(m.language))m.reverse=true;
  if(fields.image_side==='front')m.imageFront=true;
  return m;
}
