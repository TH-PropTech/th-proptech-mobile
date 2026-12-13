import { createElement, useEffect } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  useMatchedApartmentIds,
  useMyRecommendations,
  type UseMyRecommendationsReturn,
} from './use-my-recommendations'

const mocks = vi.hoisted(() => ({ getMyRecommendations: vi.fn() }))

vi.mock('@/data/repository', () => ({
  mobileRepository: { getMyRecommendations: mocks.getMyRecommendations },
}))
// Màn hình được focus ngay khi mount
vi.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void): void => {
    useEffect(effect, [effect])
  },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

async function renderRecommendations(
  enabled: boolean
): Promise<() => UseMyRecommendationsReturn> {
  let hook: UseMyRecommendationsReturn | undefined
  function H(): null {
    hook = useMyRecommendations(enabled)
    return null
  }
  await act(async () => {
    create(createElement(H))
    await Promise.resolve()
  })
  return () => {
    if (!hook) throw new Error('hook not rendered')
    return hook
  }
}

describe('useMyRecommendations [uc_search_apartment]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('does not call the API for guests', async () => {
    const hook = await renderRecommendations(false)
    expect(mocks.getMyRecommendations).not.toHaveBeenCalled()
    expect(hook().recommendations).toBeNull()
  })

  it('loads recommendations with the default limit and refetches on demand', async () => {
    const data = { hasNeeds: true, relaxed: false, items: [] }
    mocks.getMyRecommendations.mockResolvedValue(data)
    const hook = await renderRecommendations(true)
    expect(mocks.getMyRecommendations).toHaveBeenCalledWith(6)
    expect(hook().recommendations).toEqual(data)

    await act(async () => {
      await hook().refetch()
    })
    expect(mocks.getMyRecommendations).toHaveBeenCalledTimes(2)
  })

  it('swallows errors and returns null', async () => {
    mocks.getMyRecommendations.mockRejectedValue(new Error('500'))
    const hook = await renderRecommendations(true)
    expect(hook().recommendations).toBeNull()
    expect(hook().isLoading).toBe(false)
  })
})

describe('useMatchedApartmentIds [uc_search_apartment]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns ids of the top 12 recommendations, empty on error', async () => {
    mocks.getMyRecommendations.mockResolvedValue({
      hasNeeds: true,
      relaxed: false,
      items: [{ id: 'a' }, { id: 'b' }],
    })
    let ids: ReadonlySet<string> = new Set()
    function H(): null {
      ids = useMatchedApartmentIds(true)
      return null
    }
    await act(async () => {
      create(createElement(H))
      await Promise.resolve()
    })
    expect(mocks.getMyRecommendations).toHaveBeenCalledWith(12)
    expect([...ids]).toEqual(['a', 'b'])

    mocks.getMyRecommendations.mockRejectedValue(new Error('500'))
    await act(async () => {
      create(createElement(H))
      await Promise.resolve()
    })
    expect(ids.size).toBe(0)
  })
})
