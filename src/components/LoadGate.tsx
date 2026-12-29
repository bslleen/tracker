import { useEffect, type ReactNode } from 'react'
import { AlertTriangleIcon } from '@/components/icons'
import { Button } from '@/components/ui'
import type { CachedQueryResult } from '@/data/useCachedQuery'

/** What went wrong, in words the user can act on. Firebase errors carry a `code` such as "unavailable" or "permission-denied". */
function describeLoadError(error: Error): string {
  const code = String((error as { code?: unknown }).code ?? '').replace(/^firestore\//, '')
  if (!navigator.onLine || code === 'unavailable' || code === 'deadline-exceeded') {
    return "We can't reach the server. Check your internet connection."
  }
  if (code === 'permission-denied' || code === 'unauthenticated') {
    return 'The server refused access to your data. Log out, then sign in again.'
  }
  if (code === 'resource-exhausted') {
    return "The app has reached today's free usage limit. Try again tomorrow."
  }
  return 'Something went wrong on our side while loading.'
}

export interface LoadGateProps {
  /** Everything the wrapped content reads. */
  queries: Pick<CachedQueryResult<unknown>, 'data' | 'isLoading' | 'error' | 'retry'>[]
  children: ReactNode
  /** For content that draws its own loading state. */
  showWhileLoading?: boolean
}

/**
 * Stands between a page and its data, so a failed or unfinished read is never
 * drawn as an empty account. Nothing loaded: a message with Retry replaces the
 * content (and any form in it). Loaded before but the refresh failed: the
 * content stays, with a notice above it.
 */
export function LoadGate({ queries, children, showWhileLoading = false }: LoadGateProps) {
  const failed = queries.filter((query) => query.error)
  const error = failed[0]?.error ?? null
  const hasNothingToShow = failed.some((query) => query.data === undefined)
  const isFirstLoad = queries.some((query) => query.isLoading && query.data === undefined)

  function retry() {
    for (const query of failed) query.retry()
  }

  if (error && hasNothingToShow) {
    return (
      <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <RetryWhenOnline onRetry={retry} />
        <AlertTriangleIcon width={28} height={28} className="text-text-2" />
        <div className="flex flex-col gap-2">
          <h2 className="text-title text-text">Couldn't load your data</h2>
          <p className="text-[length:var(--text-body)] text-text-2">{describeLoadError(error)}</p>
          <p className="text-[length:var(--text-body)] text-text-2">Your saved data hasn't been changed.</p>
        </div>
        <Button onClick={retry}>Retry</Button>
      </div>
    )
  }

  if (isFirstLoad && !showWhileLoading) {
    return <div className="min-h-[50vh]" aria-busy="true" />
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-2 px-4 py-2.5"
        >
          <RetryWhenOnline onRetry={retry} />
          <p className="text-[length:var(--text-small)] text-text">
            Couldn't refresh, so this may be out of date. {describeLoadError(error)}
          </p>
          <Button size="sm" variant="subtle" onClick={retry}>
            Retry
          </Button>
        </div>
      )}
      {children}
    </>
  )
}

function RetryWhenOnline({ onRetry }: { onRetry: () => void }) {
  useEffect(() => {
    window.addEventListener('online', onRetry)
    return () => window.removeEventListener('online', onRetry)
  }, [onRetry])
  return null
}
