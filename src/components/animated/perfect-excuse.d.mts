import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js';
export type Edition = 'perfect-excuse' | 'the-emergency';
export type AssetIO = {
  readText(path: string): Promise<string>;
  readJson(path: string): Promise<unknown>;
  imageUrl(path: string): string | Promise<string>;
};
export function comparisonScript(script: string): string;
export function loadLocation(set:string, io:Pick<AssetIO,'readJson'|'imageUrl'>):Promise<StoryPackage['assets']['backgrounds'][string]>;
export function loadExcusePackage(io:AssetIO, edition?:Edition): Promise<StoryPackage>;
