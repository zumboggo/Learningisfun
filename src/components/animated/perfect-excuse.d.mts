import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js';
export type Edition = 'perfect-excuse' | 'the-emergency' | 'after-you' | 'empty-chair' | 'the-interview';
export type AssetIO = {
  readText(path: string): Promise<string>;
  readJson(path: string): Promise<unknown>;
  imageUrl(path: string): string | Promise<string>;
};
export function comparisonScript(script: string): string;
export function loadLocation(set:string, io:Pick<AssetIO,'readJson'|'imageUrl'>):Promise<StoryPackage['assets']['backgrounds'][string]>;
export function loadExcusePackage(io:AssetIO, edition?:Edition): Promise<StoryPackage>;
export function loadWorldPackage(io:Pick<AssetIO,'readJson'|'imageUrl'>,id:string):Promise<StoryPackage>;
export function offlineEditionPath(edition:Edition):string;
