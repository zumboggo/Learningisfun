import type { Source } from '@/services/generated-sources';
export function exampleSource(kind: Source['kind']): Source {
  const id = crypto.randomUUID(),
    target = crypto.randomUUID();
  return kind === 'cloze'
    ? {
        id,
        kind,
        title: 'Morning coffee',
        language: 'zh-CN',
        text: '我每天早上都喝{{c1::咖啡}}。',
        translation: 'I drink coffee every morning.',
        targets: [
          { id: target, key: 'c1', answer: '咖啡', pronunciation: 'kāfēi', meaning: 'Coffee' },
        ],
      }
    : {
        id,
        kind,
        title: 'Western Europe',
        image: 'atlas/v1/western-europe.webp',
        aspect: 1.6,
        attribution: 'Natural Earth · public domain. Paris position from GeoNames, CC BY 4.0.',
        language: 'fr-FR',
        targets: [
          {
            id: target,
            answer: 'Paris',
            meaning: 'Capital of France',
            shapes: [{ type: 'rect', x: 0.525, y: 0.486, w: 0.084, h: 0.065 }],
          },
        ],
      };
}
