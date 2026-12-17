import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { WritingStudio } from '@/components/writing/WritingStudio';
import { DangerousWriting } from '@/components/writing/DangerousWriting';
import { FaithfulTranslation } from '@/components/writing/FaithfulTranslation';
export function WritingPage() {
  const [translationOpened, setTranslationOpened] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tool') || 'studio';
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Writing</h1>
      <nav aria-label="Writing tools" className="flex flex-wrap gap-2">
        {(
          [
            ['studio', 'Writing Studio'],
            ['practice', 'Dangerous Writing'],
            ['translation', 'Faithful Translation'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => {
              const next = new URLSearchParams(params);
              next.set('tool', id);
              setParams(next);
              if (id === 'translation') setTranslationOpened(true);
            }}
            className={`rounded-lg px-4 py-3 font-medium ${tab === id ? 'bg-teal-800 text-white' : 'bg-gray-100 text-gray-700'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === 'studio' && <WritingStudio />}
      <div hidden={tab !== 'practice'}>
        <DangerousWriting />
      </div>
      <div hidden={tab !== 'translation'}>
        {(translationOpened || tab === 'translation') && <FaithfulTranslation />}
      </div>
    </main>
  );
}
