import { functions, FUNCTION_IDS } from '@/lib/appwrite';

export async function executeLearningContent<T>(payload: Record<string, unknown>): Promise<T> {
  if (!FUNCTION_IDS.learningContent) throw new Error('Secure learning-content function is not configured');
  const execution = await functions.createExecution(FUNCTION_IDS.learningContent, JSON.stringify(payload));
  if (execution.status === 'failed') throw Object.assign(new Error(execution.errors || 'Secure content request failed'), { code: execution.responseStatusCode });
  const denied = execution.responseStatusCode === 401 || execution.responseStatusCode === 403;
  let body: T & { error?: string };
  try {
    body = JSON.parse(execution.responseBody || '{}');
  } catch (error) {
    if (!denied) throw error;
    throw Object.assign(new Error('Access denied'), { code: execution.responseStatusCode });
  }
  if (denied || body?.error) {
    throw Object.assign(new Error(body?.error || 'Access denied'), { code: execution.responseStatusCode });
  }
  return body;
}
