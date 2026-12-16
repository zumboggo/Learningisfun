import { lazy, Suspense, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
export const StudyPreferences = lazy(() => import('./StudyPreferences'));
export function PreferencesButton() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return (
    <>
      <button
        className="min-h-11 rounded-lg bg-green-50 px-3 py-2 font-medium text-green-900"
        onClick={() => setOpen(true)}
      >
        Study preferences
      </button>
      {open && (
        <Suspense fallback={null}>
          <StudyPreferences
            key={user.$id}
            owner={user.$id}
            student={user.role === 'student'}
            onClose={() => setOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
