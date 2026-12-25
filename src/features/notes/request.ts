import { functions } from '@/lib/appwrite';

export async function notesRequest(action: string, extra = {}) {
 const result = await functions.createExecution('private-notes', JSON.stringify({ action, ...extra }));
 const data = JSON.parse(result.responseBody || '{}');
 if (result.responseStatusCode >= 400 || result.status === 'failed' || data.error ||
     (action === 'access' && !(result.responseStatusCode >= 200 && result.responseStatusCode < 300))) {
  throw Object.assign(Error(data.error || 'Notes request failed'), { code: result.responseStatusCode });
 }
 return data;
}

export async function checkNotesAccess() {
  const result = await notesRequest('access');
  if (result.allowed !== true) throw new Error('Notes access was not confirmed.');
}
