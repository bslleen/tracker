import type { DocumentReference, Query } from 'firebase/firestore'
import { describe, expect, it, vi } from 'vitest'
import { readDoc, readQuery } from './readFirestore'

const answer = vi.hoisted(() => ({ value: {} as unknown }))
vi.mock('firebase/firestore', () => ({ getDocs: async () => answer.value, getDoc: async () => answer.value }))

describe('reading without a connection', () => {
  it('treats "nothing in the local cache" as a failure, not as an empty account', async () => {
    answer.value = { empty: true, exists: () => false, metadata: { fromCache: true } }
    await expect(readQuery({} as Query)).rejects.toMatchObject({ code: 'unavailable' })
    await expect(readDoc({} as DocumentReference)).rejects.toMatchObject({ code: 'unavailable' })
  })

  it('accepts an empty answer that came from the server, and saved data from the cache', async () => {
    answer.value = { empty: true, exists: () => false, metadata: { fromCache: false } }
    await expect(readQuery({} as Query)).resolves.toBe(answer.value)
    await expect(readDoc({} as DocumentReference)).resolves.toBe(answer.value)
    answer.value = { empty: false, exists: () => true, metadata: { fromCache: true } }
    await expect(readQuery({} as Query)).resolves.toBe(answer.value)
    await expect(readDoc({} as DocumentReference)).resolves.toBe(answer.value)
  })
})
