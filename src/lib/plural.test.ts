import { describe, expect, it } from 'vitest'
import { plural } from './plural'

describe('plural', () => {
  it('uses the singular only for exactly 1', () => {
    expect(plural(1, 'day')).toBe('day')
    expect([0, 0.5, 1.5, 2, 365].map((count) => plural(count, 'day'))).toEqual(Array(5).fill('days'))
  })
})
