export type Mask = {
  type: 'rect' | 'ellipse' | 'polygon';
  vertices?: [number, number][];
  x: number;
  y: number;
  w: number;
  h: number;
};
export type Target = {
  id: string;
  answer: string;
  key?: string;
  meaning?: string;
  pronunciation?: string;
  detail?: string;
  capital?: string;
  hint?: string;
  example?: string;
  exampleTranslation?: string;
  audio?: string;
  exampleAudio?: string;
  anchorX?: string;
  anchorY?: string;
  reference?: string;
  shapes?: Mask[];
};
export type Source = {
  id: string;
  title: string;
  kind: 'image' | 'cloze';
  language?: string;
  text?: string;
  image?: string;
  aspect?: number;
  translation?: string;
  instructions?: string;
  attribution?: string;
  hideAll?: boolean;
  seconds?: number;
  tags?: string[];
  targets: Target[];
};
export interface Generated {
  sourceId: string;
  targetId: string;
  kind: Source['kind'];
  answer: string;
  meaning?: string;
  detail?: string;
  capital?: string;
  aspect?: number;
  masks?: { id: string; anchor?: [number, number]; shapes: Mask[] }[];
  hideAll: boolean;
  seconds?: number;
}
export function validateSource(source: Source): Source;
export function stableKey(deck: string, source: string, target?: string): Promise<string>;
export function blanks(text: string): { key?: string; text: string; hint?: string }[];
export function projectSource(
  deck: string,
  source: Source,
  createdAt: string,
): Promise<import('../../../src/types').FlashcardCard[]>;
