import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { useRecommendation } from './use-recommendation'

const deferred = vi.hoisted(() => ({
  resolve: undefined as ((v: unknown[]) => void) | undefined,
}))
vi.mock('@/data/repository', () => ({
  mobileRepository: {
    getRecommendations: () =>
      new Promise<unknown[]>(res => {
        deferred.resolve = res
      }),
    sendFeedback: vi.fn(),
  },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('useRecommendation stale guard', () => {
  it('ignores a response that arrives after resetSurvey', async () => {
    let hook: ReturnType<typeof useRecommendation> | undefined
    function H(): null {
      hook = useRecommendation()
      return null
    }
    act(() => {
      create(createElement(H))
    })
    let pending: Promise<void> | undefined
    act(() => {
      pending = hook!.submitSurvey()
    })
    act(() => hook!.resetSurvey())
    await act(async () => {
      deferred.resolve?.([{ id: 1 }])
      await pending
    })
    expect(hook!.step).toBe(1)
    expect(hook!.results).toEqual([])
    expect(hook!.hasSubmitted).toBe(false)
    expect(hook!.isLoading).toBe(false)
  })
})
