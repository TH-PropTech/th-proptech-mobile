import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PropertyDetail } from '@/domain/types'

import {
  EXPLORE_LIST_PAGE_LIMIT,
  EXPLORE_MAP_VIEW_LIMIT,
  useExploreState,
  type UseExploreStateResult,
} from './use-explore-state'

const listPropertiesPageMock = vi.fn()

vi.mock('@/data/repository', () => ({
  mobileRepository: {
    listPropertiesPage: (...args: unknown[]) => listPropertiesPageMock(...args),
  },
}))

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  Linking: { canOpenURL: vi.fn(), openURL: vi.fn() },
  Platform: { select: (obj: Record<string, string>) => obj.default },
}))(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const makeProperty = (id: string): PropertyDetail => ({
  id,
  title: `Căn hộ ${id}`,
  projectName: 'Project A',
  location: 'Quận 1',
  city: 'TP.HCM',
  priceMonthly: 15,
  area: 55,
  bedrooms: 2,
  bathrooms: 1,
  status: 'available',
  verified: true,
  image: 'https://example.com/1.jpg',
  amenities: ['pool'],
  description: 'Mô tả',
  address: '123 Đường ABC',
  category: 'Căn hộ chung cư',
  direction: 'Đông Nam',
  balconyDirection: 'Nam',
  furniture: 'Đầy đủ',
  moveInTime: 'Ngay lập tức',
  electricity: 'Theo giá nhà nước',
  water: 'Theo giá nhà nước',
  internet: 'Miễn phí',
  gallery: ['https://example.com/1.jpg'],
  landlord: {
    id: 'landlord-1',
    fullName: 'Chủ nhà',
    email: 'landlord@example.com',
    phone: '0900000000',
    avatar: 'https://example.com/avatar.jpg',
    kycStatus: 'VERIFIED',
  },
})

function mountHook(): {
  getState: () => UseExploreStateResult
  unmount: () => void
} {
  let latest!: UseExploreStateResult
  function Harness(): null {
    latest = useExploreState()
    return null
  }
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(createElement(Harness))
  })
  return {
    getState: () => latest,
    unmount: () => {
      act(() => {
        renderer.unmount()
      })
    },
  }
}

const flushPromises = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('useExploreState pagination & error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads page 1 with EXPLORE_LIST_PAGE_LIMIT and loads more with id deduplication', async () => {
    const page1 = [makeProperty('1'), makeProperty('2')]
    const page2 = [makeProperty('2'), makeProperty('3')]

    listPropertiesPageMock
      .mockResolvedValueOnce({ items: page1, total: 3 })
      .mockResolvedValueOnce({ items: page2, total: 3 })

    const { getState, unmount } = mountHook()
    await flushPromises()

    expect(listPropertiesPageMock).toHaveBeenNthCalledWith(
      1,
      expect.any(Object),
      { page: 1, limit: EXPLORE_LIST_PAGE_LIMIT }
    )
    expect(getState().allProperties.map(p => p.id)).toEqual(['1', '2'])
    expect(getState().hasMore).toBe(true)
    expect(getState().page).toBe(1)

    act(() => {
      getState().loadMore()
    })
    await flushPromises()

    expect(listPropertiesPageMock).toHaveBeenNthCalledWith(
      2,
      expect.any(Object),
      { page: 2, limit: EXPLORE_LIST_PAGE_LIMIT }
    )
    expect(getState().allProperties.map(p => p.id)).toEqual(['1', '2', '3'])
    expect(getState().page).toBe(2)
    expect(getState().hasMore).toBe(false)

    // Calling loadMore when hasMore is false should not trigger another request
    act(() => {
      getState().loadMore()
    })
    await flushPromises()
    expect(listPropertiesPageMock).toHaveBeenCalledTimes(2)

    unmount()
  })

  it('resets to page 1 when filters change and ignores stale responses', async () => {
    let resolveFirst!: (val: { items: PropertyDetail[]; total: number }) => void
    const firstPromise = new Promise<{
      items: PropertyDetail[]
      total: number
    }>(resolve => {
      resolveFirst = resolve
    })

    listPropertiesPageMock
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce({ items: [makeProperty('hn-1')], total: 1 })

    const { getState, unmount } = mountHook()

    // Change filter before first request resolves
    act(() => {
      getState().setSelectedCity('Hà Nội')
    })
    await flushPromises()

    // Resolve stale first request afterwards
    await act(async () => {
      resolveFirst({ items: [makeProperty('old-1')], total: 10 })
      await Promise.resolve()
    })

    expect(getState().allProperties.map(p => p.id)).toEqual(['hn-1'])
    expect(getState().page).toBe(1)
    expect(getState().hasMore).toBe(false)

    unmount()
  })

  it('fetches with EXPLORE_MAP_VIEW_LIMIT when switching to map mode while hasMore is true', async () => {
    listPropertiesPageMock
      .mockResolvedValueOnce({ items: [makeProperty('1')], total: 50 })
      .mockResolvedValueOnce({
        items: [makeProperty('1'), makeProperty('2'), makeProperty('3')],
        total: 3,
      })

    const { getState, unmount } = mountHook()
    await flushPromises()

    expect(getState().hasMore).toBe(true)

    act(() => {
      getState().setViewMode('map')
    })
    await flushPromises()

    expect(listPropertiesPageMock).toHaveBeenNthCalledWith(
      2,
      expect.any(Object),
      { page: 1, limit: EXPLORE_MAP_VIEW_LIMIT }
    )
    expect(getState().allProperties).toHaveLength(3)
    expect(getState().hasMore).toBe(false)

    unmount()
  })

  it('sets error when page 1 fails and retries cleanly', async () => {
    listPropertiesPageMock
      .mockRejectedValueOnce(new Error('Không thể kết nối máy chủ'))
      .mockResolvedValueOnce({ items: [makeProperty('1')], total: 1 })

    const { getState, unmount } = mountHook()
    await flushPromises()

    expect(getState().error).toBe('Không thể kết nối máy chủ')
    expect(getState().allProperties).toEqual([])

    act(() => {
      getState().retry()
    })
    await flushPromises()

    expect(getState().error).toBeNull()
    expect(getState().allProperties.map(p => p.id)).toEqual(['1'])

    unmount()
  })

  it('keeps empty array without mock fallback when API returns []', async () => {
    listPropertiesPageMock.mockResolvedValueOnce({ items: [], total: 0 })

    const { getState, unmount } = mountHook()
    await flushPromises()

    expect(getState().allProperties).toEqual([])
    expect(getState().error).toBeNull()
    expect(getState().hasMore).toBe(false)

    unmount()
  })
})
