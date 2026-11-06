import { describe, expect, it } from 'vitest'
import { mergeImageUrls } from './media-urls'

describe('mergeImageUrls', () => {
  it('puts kept urls before uploaded ones', () => {
    expect(mergeImageUrls(['a'], ['b', 'c'])).toEqual(['a', 'b', 'c'])
  })
  it('handles empty sides', () => {
    expect(mergeImageUrls([], ['b'])).toEqual(['b'])
    expect(mergeImageUrls(['a'], [])).toEqual(['a'])
    expect(mergeImageUrls([], [])).toEqual([])
  })
})
