import { describe, expect, it } from 'vitest'
import { getFeedState } from './feed-state'

describe('getFeedState', () => {
  it('is loading (not empty) while the first fetch is in flight', () => {
    expect(
      getFeedState({ isLoading: true, loadError: null, postCount: 0 })
    ).toBe('loading')
  })

  it('is empty only after loading finished with no posts', () => {
    expect(
      getFeedState({ isLoading: false, loadError: null, postCount: 0 })
    ).toBe('empty')
  })

  it('reports errors over everything else', () => {
    expect(
      getFeedState({ isLoading: true, loadError: 'x', postCount: 0 })
    ).toBe('error')
    expect(
      getFeedState({ isLoading: false, loadError: 'x', postCount: 3 })
    ).toBe('error')
  })

  it('keeps showing the list while refreshing existing posts', () => {
    expect(
      getFeedState({ isLoading: true, loadError: null, postCount: 2 })
    ).toBe('list')
    expect(
      getFeedState({ isLoading: false, loadError: null, postCount: 2 })
    ).toBe('list')
  })
})
