import {isApLanguageCourse} from './rhetorical-fields.js';
// Gym's shared reading/writing deck also serves World Literature. Keep the
// narrower AP matcher unchanged for AP-specific lessons and weekly workouts.
export const isGymCourse=(name,classId)=>isApLanguageCourse(name,classId)||/^World\s+Lit(?:erature)?\b/i.test(String(name||'').trim());
