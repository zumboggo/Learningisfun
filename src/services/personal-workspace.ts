// David's existing private Notes and Chinese workspace share an account owner.
export const PERSONAL_WORKSPACE_OWNER_ID = '6a7bc5ea003e7aecc810';

export const SUPER_SUPPORTIVE_DECK_ID = 'zh-super-supportive-vocabulary';

export function hasChineseWorkspace(user?: { $id: string; role: string } | null) {
  return user?.$id === PERSONAL_WORKSPACE_OWNER_ID && (user.role === 'teacher' || user.role === 'admin');
}
