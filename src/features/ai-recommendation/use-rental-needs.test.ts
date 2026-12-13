import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useRentalNeeds, type UseRentalNeedsReturn } from './use-rental-needs'

const mocks = vi.hoisted(() => ({
  getRentalNeeds: vi.fn(),
  saveRentalNeeds: vi.fn(),
  getRecommendationLocations: vi.fn(),
}))

vi.mock('@/data/repository', () => ({ mobileRepository: mocks }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const LOCATIONS = [
  { city: 'Thành phố Hồ Chí Minh', count: 19, wards: [] },
  { city: 'Thành phố Hà Nội', count: 4, wards: [] },
]

async function renderNeeds(): Promise<() => UseRentalNeedsReturn> {
  let hook: UseRentalNeedsReturn | undefined
  function H(): null {
    hook = useRentalNeeds()
    return null
  }
  await act(async () => {
    create(createElement(H))
    await Promise.resolve()
    await Promise.resolve()
  })
  return () => {
    if (!hook) throw new Error('hook not rendered')
    return hook
  }
}

describe('useRentalNeeds [uc_search_apartment]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getRecommendationLocations.mockResolvedValue(LOCATIONS)
  })

  it('defaults to the city with most listings when never saved', async () => {
    mocks.getRentalNeeds.mockResolvedValue(null)
    const hook = await renderNeeds()
    expect(hook().isLoading).toBe(false)
    expect(hook().form).toMatchObject({
      monthlyBudget: 5_000_000,
      city: 'Thành phố Hồ Chí Minh',
      ward: '',
    })
    expect(hook().savedAt).toBeNull()
  })

  it('prefills saved needs and resets the ward when the city changes', async () => {
    mocks.getRentalNeeds.mockResolvedValue({
      monthlyBudget: 8_000_000,
      city: 'Thành phố Hồ Chí Minh',
      ward: 'Phường Bến Nghé',
      bedrooms: 2,
      needsGym: true,
      needsParking: false,
      updatedAt: '2026-12-13T08:00:00.000Z',
    })
    const hook = await renderNeeds()
    expect(hook().form.ward).toBe('Phường Bến Nghé')
    expect(hook().savedAt).toBe('2026-12-13T08:00:00.000Z')

    act(() => hook().setField('city', 'Thành phố Hà Nội'))
    expect(hook().form).toMatchObject({ city: 'Thành phố Hà Nội', ward: '' })
  })

  it('saves the whole form and marks it saved', async () => {
    mocks.getRentalNeeds.mockResolvedValue(null)
    mocks.saveRentalNeeds.mockImplementation((input: object) =>
      Promise.resolve({ ...input, updatedAt: '2026-12-13T09:00:00.000Z' })
    )
    const hook = await renderNeeds()
    act(() => hook().setField('monthlyBudget', 12_000_000))
    await act(async () => {
      await hook().save()
    })
    expect(mocks.saveRentalNeeds).toHaveBeenCalledWith({
      monthlyBudget: 12_000_000,
      city: 'Thành phố Hồ Chí Minh',
      ward: '',
      bedrooms: 1,
      needsGym: false,
      needsParking: false,
    })
    expect(hook().justSaved).toBe(true)
    expect(hook().savedAt).toBe('2026-12-13T09:00:00.000Z')
  })

  it('keeps the typed values and exposes the error when saving fails', async () => {
    mocks.getRentalNeeds.mockResolvedValue(null)
    mocks.saveRentalNeeds.mockRejectedValue(new Error('Máy chủ lỗi'))
    const hook = await renderNeeds()
    act(() => hook().setField('monthlyBudget', 7_500_000))
    await act(async () => {
      await hook().save()
    })
    expect(hook().saveError).toBe('Máy chủ lỗi')
    expect(hook().form.monthlyBudget).toBe(7_500_000)
    expect(hook().justSaved).toBe(false)
  })

  it('cannot save a budget below the minimum', async () => {
    mocks.getRentalNeeds.mockResolvedValue(null)
    const hook = await renderNeeds()
    act(() => hook().setField('monthlyBudget', 100_000))
    expect(hook().canSave).toBe(false)
  })
})
