import type { DocumentReference, DocumentSnapshot, Query, QuerySnapshot } from 'firebase/firestore'

/**
 * With no connection Firestore doesn't fail: it answers from its local cache,
 * and "nothing cached" looks exactly like "nothing saved". These wrappers turn
 * that one case into an error, so a page can say it couldn't load instead of
 * showing an empty account. Cached results that do contain data still pass.
 */
class OfflineError extends Error {
  code = 'unavailable'
  constructor() {
    super('No connection, and nothing is stored on this device yet.')
  }
}

export async function readQuery(query: Query): Promise<QuerySnapshot> {
  const { getDocs } = await import('firebase/firestore')
  const snapshot = await getDocs(query)
  if (snapshot.empty && snapshot.metadata.fromCache) throw new OfflineError()
  return snapshot
}

export async function readDoc(ref: DocumentReference): Promise<DocumentSnapshot> {
  const { getDoc } = await import('firebase/firestore')
  const snapshot = await getDoc(ref)
  if (!snapshot.exists() && snapshot.metadata.fromCache) throw new OfflineError()
  return snapshot
}
