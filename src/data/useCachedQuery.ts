import { useCallback, useEffect, useRef, useState } from 'react'
import { getLastKnown, hasCached, setCached, subscribe } from './cache'

export interface CachedQueryResult<T> {
  /** The last value that loaded. Stays available while a re-read runs, and if that re-read fails. */
  data: T | undefined
  isLoading: boolean
  /** Set when the latest read failed. Never treat `data: undefined` as "empty" without checking this. */
  error: Error | null
  retry: () => void
}

interface ReadState {
  key: string | null
  phase: 'loading' | 'done'
  error: Error | null
}

/**
 * Fetches once per cache key, serving subsequent calls (including in other
 * mounted components) from the in-memory cache. Re-fetches only when a
 * write elsewhere calls invalidate() for this key, or on retry() — never
 * polls, never subscribes to Firestore. `key: null` means "not ready yet"
 * (e.g. waiting on auth) and counts as loading, so pages don't flash their
 * empty state before the first read has even started.
 *
 * `data` is never mirrored into React state: it's read straight from the
 * module-level cache at render time (the cache is the single source of truth).
 */
export function useCachedQuery<T>(key: string | null, fetcher: () => Promise<T>): CachedQueryResult<T> {
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  const [state, setState] = useState<ReadState>({ key: null, phase: 'loading', error: null })
  const latestRead = useRef(0)

  const load = useCallback((targetKey: string) => {
    const read = ++latestRead.current
    fetcherRef.current().then(
      (result) => {
        // A newer read (after a write, or for another key) has taken over.
        if (read !== latestRead.current) return
        setCached(targetKey, result)
        setState({ key: targetKey, phase: 'done', error: null })
      },
      (err: unknown) => {
        if (read !== latestRead.current) return
        console.error(`Could not load ${targetKey.split(':')[0]}:`, err)
        setState({ key: targetKey, phase: 'done', error: err instanceof Error ? err : new Error(String(err)) })
      },
    )
  }, [])

  const reload = useCallback(() => {
    if (!key) return
    setState({ key, phase: 'loading', error: null })
    load(key)
  }, [key, load])

  useEffect(() => {
    if (!key) return
    if (!hasCached(key)) load(key)
    const unsubscribe = subscribe(key, reload)
    return () => {
      unsubscribe()
      latestRead.current += 1
    }
  }, [key, load, reload])

  if (!key) {
    return { data: undefined, isLoading: true, error: null, retry: reload }
  }

  const isCurrent = state.key === key
  return {
    data: getLastKnown<T>(key),
    isLoading: !hasCached(key) && !(isCurrent && state.phase === 'done'),
    error: isCurrent && !hasCached(key) ? state.error : null,
    retry: reload,
  }
}
