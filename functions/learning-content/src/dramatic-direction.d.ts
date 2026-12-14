import type {StoryPackage,StoryState} from './story-engine.js';
export const DRAMATIC:Record<string,{label:string;face:string;listener?:string;gesture?:string;shot?:string;gaze?:string}>;
export function dramaticDirections(options:{pack:StoryPackage;state:StoryState;previous?:StoryState;key:string;lead:string;partner?:string;intensity?:'subtle'|'normal'|'strong';object?:string}):string;
