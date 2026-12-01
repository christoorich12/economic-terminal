// Compute at use time: modules load before the authenticated bootstrap runs.
export function accountStorageKey(key) {
  const userId = window._financialUserId;
  if (!userId) throw new Error('Account storage requires verified access');
  return key + ':' + userId;
}
