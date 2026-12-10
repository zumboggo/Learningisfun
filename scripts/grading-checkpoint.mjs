import {createHash} from 'node:crypto';
export const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const scopeKey = scope => fingerprint([scope.teacherId, scope.courseId, scope.assignmentId, scope.classId, scope.source, scope.targetId, [...(scope.eligibleUserIds || [])].sort()]);
export function requestSince(state, now = Date.now(), full = false) {
  return full || !state?.lastFullCheck || now - Date.parse(state.lastFullCheck) >= 7 * 86400000 ? null : state.lastChecked;
}
export function mergeCheck(previous, scope, result) {
  if (!result.complete || result.schemaVersion !== 1 || !Number.isFinite(Date.parse(result.checkedThrough))) throw Error('Incomplete evidence check');
  for (const field of ['source','classId','targetId']) if (result[field] !== scope[field]) throw Error('Evidence scope mismatch');
  if (previous && previous.scopeKey !== scopeKey(scope)) throw Error('Checkpoint belongs to another scope');
  if (previous && result.since !== null && result.since !== previous.lastChecked) throw Error('Stale check; retry using the saved checkpoint');
  if (!previous && !result.full) throw Error('First check must be a full baseline');
  if (previous && Date.parse(result.checkedThrough) < Date.parse(previous.lastChecked)) throw Error('Checkpoint cannot move backwards');
  const state = structuredClone(previous || {schemaVersion:1, scopeKey:scopeKey(scope), scope, records:{}, lastGraded:null, gradedVersions:{}});
  const metadataHash = fingerprint(result.metadata);
  const changed = [];
  const seen = new Set();
  for (const record of result.records) {
    if (!record.id || !record.changedAt) throw Error('Evidence lacks server provenance');
    seen.add(record.id);
    const hash = fingerprint(record);
    const old = state.records[record.id];
    if (old?.hash === hash && !old.removed) continue;
    if (old && Date.parse(record.changedAt) < Date.parse(old.evidence.changedAt)) continue;
    state.records[record.id] = {hash, evidence:record, removed:false};
    changed.push(record.id);
  }
  if (result.full) {
    for (const [id, record] of Object.entries(state.records)) if (!seen.has(id) && !record.removed) {
      record.removed = true; changed.push(id);
    }
    state.lastFullCheck = result.checkedThrough;
  }
  const metadataChanged = !!state.metadataHash && state.metadataHash !== metadataHash;
  state.metadata = result.metadata; state.metadataHash = metadataHash;
  state.lastChecked = result.checkedThrough;
  // Approval/posting is independent. Merely seeing a version never clears it.
  const pending = Object.entries(state.records).filter(([id, row]) => state.gradedVersions[id] !== fingerprint([row.hash, row.removed, metadataHash])).map(([id]) => id);
  return {state, changed, metadataChanged, pending};
}
export function markGraded(state, receipt) {
  if (!Number.isFinite(Date.parse(receipt.verifiedPostedAt)) || !receipt.approvedDraftVersion || !receipt.canvasVerification || !Array.isArray(receipt.versions) || !receipt.versions.length) throw Error('A verified posting receipt and exact versions are required');
  const next = structuredClone(state);
  for (const {id, version} of receipt.versions) {
    const row = next.records[id];
    if (!row || version !== fingerprint([row.hash, row.removed, next.metadataHash])) throw Error('Evidence changed since grading; hold for review');
    next.gradedVersions[id] = version;
  }
  next.lastGraded = receipt.verifiedPostedAt;
  next.gradingReceipts = [...(next.gradingReceipts || []), receipt];
  return next;
}
