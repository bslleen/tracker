import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCache, invalidate } from '@/data/cache'
import { useCachedQuery } from '@/data/useCachedQuery'
import { LoadGate } from './LoadGate'

const offline = Object.assign(new Error('offline'), { code: 'unavailable' })

function Page({ read }: { read: () => Promise<string[]> }) {
  const query = useCachedQuery('goals:test', read)
  return (
    <LoadGate queries={[query]}>
      <p>{query.data?.length ? query.data.join(', ') : 'No goals yet'}</p>
    </LoadGate>
  )
}

describe('LoadGate', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    clearCache()
    vi.restoreAllMocks()
  })

  it('says what went wrong instead of showing an empty account, and Retry loads the data', async () => {
    const read = vi.fn<() => Promise<string[]>>().mockRejectedValueOnce(offline).mockResolvedValue(['French'])
    render(<Page read={read} />)
    expect(screen.queryByText('No goals yet')).not.toBeInTheDocument()

    expect(await screen.findByRole('alert')).toHaveTextContent('Check your internet connection')
    expect(screen.queryByText('No goals yet')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('French')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('still shows the empty state when the account really is empty', async () => {
    render(<Page read={async () => []} />)
    expect(await screen.findByText('No goals yet')).toBeInTheDocument()
  })

  it('keeps the loaded data on screen when a later refresh fails', async () => {
    const read = vi.fn<() => Promise<string[]>>().mockResolvedValueOnce(['French']).mockRejectedValue(offline)
    render(<Page read={read} />)
    await screen.findByText('French')
    act(() => invalidate('goals:test'))
    expect(await screen.findByRole('alert')).toHaveTextContent('may be out of date')
    expect(screen.getByText('French')).toBeInTheDocument()
  })
})
