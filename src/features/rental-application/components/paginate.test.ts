import { describe, expect, it } from 'vitest'
import { paginate } from './paginate'

const list = [1, 2, 3, 4, 5, 6, 7]

describe('paginate', () => {
  it('returns the first page by default size', () => {
    expect(paginate(list, 1)).toEqual({
      items: [1, 2, 3],
      page: 1,
      totalPages: 3,
    })
  })
  it('returns a short last page', () => {
    expect(paginate(list, 3).items).toEqual([7])
  })
  it('clamps out-of-range pages', () => {
    expect(paginate(list, 99).page).toBe(3)
    expect(paginate(list, 0).page).toBe(1)
  })
  it('handles an empty list', () => {
    expect(paginate([], 1)).toEqual({ items: [], page: 1, totalPages: 1 })
  })
})
