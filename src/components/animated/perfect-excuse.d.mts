import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js';
export function comparisonScript(script: string): string;
export function loadExcusePackage(io: {
  readText(path: string): Promise<string>;
  readJson(path: string): Promise<unknown>;
  imageUrl(path: string): string | Promise<string>;
}): Promise<StoryPackage>;
