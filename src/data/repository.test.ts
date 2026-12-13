import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PropertyDetail } from '@/domain/types'

import { mobileRepository } from './repository'

const getWithMetaMock = vi.fn()
const getMock = vi.fn()

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    getWithMeta: (...args: unknown[]) => getWithMetaMock(...args),
    get: (...args: unknown[]) => getMock(...args),
  },
}))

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

describe('mobileRepository.listPropertiesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sends page, limit, and filter params and parses X-Total-Count header', async () => {
    const items = [makeProperty('1'), makeProperty('2')]
    getWithMetaMock.mockResolvedValue({
      data: items,
      headers: new Headers({ 'X-Total-Count': '42' }),
    })

    const result = await mobileRepository.listPropertiesPage(
      {
        query: 'Landmark',
        city: 'TP.HCM',
        maxPrice: 20,
        bedrooms: 2,
        amenities: ['pool', 'gym'],
      },
      { page: 2, limit: 15 }
    )

    expect(getWithMetaMock).toHaveBeenCalledTimes(1)
    const calledPath = getWithMetaMock.mock.calls[0]?.[0] as string
    expect(calledPath).toContain('/apartments?')
    expect(calledPath).toContain('format=mobile')
    expect(calledPath).toContain('page=2')
    expect(calledPath).toContain('limit=15')
    expect(calledPath).toContain('search=Landmark')
    expect(calledPath).toContain('maxPrice=20')
    expect(calledPath).toContain('bedrooms=2')
    expect(calledPath).toContain('amenities=')
    expect(result).toEqual({ items, total: 42 })
  })

  it('returns empty array without falling back to mock when API returns []', async () => {
    getWithMetaMock.mockResolvedValue({
      data: [],
      headers: new Headers({ 'X-Total-Count': '0' }),
    })

    const result = await mobileRepository.listPropertiesPage(undefined, {
      page: 1,
      limit: 15,
    })

    expect(result).toEqual({ items: [], total: 0 })
  })

  it('returns total: null when X-Total-Count header is absent', async () => {
    const items = [makeProperty('1')]
    getWithMetaMock.mockResolvedValue({
      data: items,
      headers: new Headers(),
    })

    const result = await mobileRepository.listPropertiesPage(undefined, {
      page: 1,
      limit: 15,
    })

    expect(result).toEqual({ items, total: null })
  })

  it('propagates errors instead of falling back to mock data', async () => {
    getWithMetaMock.mockRejectedValue(new Error('Network error'))

    await expect(
      mobileRepository.listPropertiesPage(undefined, { page: 1, limit: 15 })
    ).rejects.toThrow('Network error')
  })

  it('sends onlyAvailable=true when enabled and omits it when disabled', async () => {
    getWithMetaMock.mockResolvedValue({
      data: [],
      headers: new Headers({ 'X-Total-Count': '0' }),
    })

    await mobileRepository.listPropertiesPage(
      { onlyAvailable: true },
      { page: 1, limit: 15 }
    )
    const enabledPath = getWithMetaMock.mock.calls[0]?.[0] as string
    expect(enabledPath).toContain('onlyAvailable=true')

    await mobileRepository.listPropertiesPage(
      { onlyAvailable: false },
      { page: 1, limit: 15 }
    )
    const disabledPath = getWithMetaMock.mock.calls[1]?.[0] as string
    expect(disabledPath).not.toContain('onlyAvailable')
  })
})
