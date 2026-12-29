/**
 * Shared in-memory read cache for the hooks in src/data/. Fetched once per
 * session; writes call invalidate() so the next read (in this tab or an
 * already-mounted hook) goes back to Firestore instead of serving stale data.
 */

type Listener = () => void

const store = new Map<string, unknown>()
/** Values invalidated but not yet re-read: still shown while the re-read runs, or if it fails. */
const lastKnown = new Map<string, unknown>()
const listeners = new Map<string, Set<Listener>>()

export function hasCached(key: string): boolean {
  return store.has(key)
}

export function getCached<T>(key: string): T | undefined {
  return store.get(key) as T | undefined
}

export function getLastKnown<T>(key: string): T | undefined {
  return (store.has(key) ? store.get(key) : lastKnown.get(key)) as T | undefined
}

export function setCached<T>(key: string, data: T): void {
  store.set(key, data)
  lastKnown.delete(key)
}

/** A mounted hook calls this for its own key to be notified when invalidated. */
export function subscribe(key: string, listener: Listener): () => void {
  let set = listeners.get(key)
  if (!set) {
    set = new Set()
    listeners.set(key, set)
  }
  set.add(listener)
  return () => {
    set.delete(listener)
    if (set.size === 0) {
      listeners.delete(key)
    }
  }
}

/** Marks every cache key equal to, or prefixed by, `keyOrPrefix` as out of date and notifies its subscribers. */
export function invalidate(keyOrPrefix: string): void {
  // Subscribed keys count too, not just stored ones: a hook whose first read
  // failed has nothing stored, but should still try again after a write.
  for (const key of new Set([...store.keys(), ...listeners.keys()])) {
    if (!key.startsWith(keyOrPrefix)) continue
    if (store.has(key)) {
      lastKnown.set(key, store.get(key))
      store.delete(key)
    }
    for (const listener of [...(listeners.get(key) ?? [])]) {
      listener()
    }
  }
}

export function clearCache(): void {
  store.clear()
  lastKnown.clear()
}
