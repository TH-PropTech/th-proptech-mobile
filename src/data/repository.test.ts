import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { mobileRepository } from './repository'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}))

describe('mobileRepository favorites methods', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('listFavorites', () => {
    it('returns array of apartment IDs when API returns array of string or objects', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce([
        'PROP-1',
        { id: 'PROP-2' },
        { apartmentId: 'PROP-3' },
        { _id: 'PROP-4' },
      ])

      const result = await mobileRepository.listFavorites()
      expect(apiClient.get).toHaveBeenCalledWith('/favorites?limit=100')
      expect(result).toEqual(['PROP-1', 'PROP-2', 'PROP-3', 'PROP-4'])
    })

    it('returns array of apartment IDs when API returns object with items or favorites key', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        items: [{ apartmentId: 'PROP-A' }, { id: 'PROP-B' }],
      })

      const result = await mobileRepository.listFavorites()
      expect(result).toEqual(['PROP-A', 'PROP-B'])
    })

    it('returns null (not []) when API throws error so callers can tell failure from empty', async () => {
      vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network error'))
      const result = await mobileRepository.listFavorites()
      expect(result).toBeNull()
    })

    it('returns empty array when the user truly has no favorites', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({ items: [] })
      expect(await mobileRepository.listFavorites()).toEqual([])
    })
  })

  describe('addFavorite', () => {
    it('calls POST /favorites/:id and returns true on success', async () => {
      vi.mocked(apiClient.post).mockResolvedValueOnce({ isFavorite: true })
      const result = await mobileRepository.addFavorite('PROP-123')
      expect(apiClient.post).toHaveBeenCalledWith('/favorites/PROP-123', {})
      expect(result).toBe(true)
    })

    it('returns false when API call fails', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('Failed'))
      const result = await mobileRepository.addFavorite('PROP-123')
      expect(result).toBe(false)
    })
  })

  describe('removeFavorite', () => {
    it('calls DELETE /favorites/:id and returns true on success', async () => {
      vi.mocked(apiClient.delete).mockResolvedValueOnce({ success: true })
      const result = await mobileRepository.removeFavorite('PROP-123')
      expect(apiClient.delete).toHaveBeenCalledWith('/favorites/PROP-123')
      expect(result).toBe(true)
    })

    it('returns false when API call fails', async () => {
      vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Failed'))
      const result = await mobileRepository.removeFavorite('PROP-123')
      expect(result).toBe(false)
    })
  })

  describe('syncFavorites', () => {
    it('posts apartmentIds to /favorites/sync and returns synced IDs', async () => {
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        syncedCount: 2,
        favorites: ['PROP-1', 'PROP-2'],
      })
      const result = await mobileRepository.syncFavorites(['PROP-1', 'PROP-2'])
      expect(apiClient.post).toHaveBeenCalledWith('/favorites/sync', {
        apartmentIds: ['PROP-1', 'PROP-2'],
      })
      expect(result).toEqual(['PROP-1', 'PROP-2'])
    })

    it('falls back to input apartmentIds when API fails', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('Failed'))
      const result = await mobileRepository.syncFavorites(['PROP-1'])
      expect(result).toEqual(['PROP-1'])
    })
  })

  describe('clearFavorites', () => {
    it('calls DELETE /favorites and returns true on success', async () => {
      vi.mocked(apiClient.delete).mockResolvedValueOnce({ count: 5 })
      const result = await mobileRepository.clearFavorites()
      expect(apiClient.delete).toHaveBeenCalledWith('/favorites')
      expect(result).toBe(true)
    })

    it('returns false when API call fails', async () => {
      vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Failed'))
      const result = await mobileRepository.clearFavorites()
      expect(result).toBe(false)
    })
  })

  describe('mobileRepository.listProperties', () => {
    beforeEach(() => vi.clearAllMocks())

    it('does not turn the availability filter into a verified-only query', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce([{ id: 'p-1' }])

      await mobileRepository.listProperties({ onlyAvailable: true })

      const url = vi.mocked(apiClient.get).mock.calls[0]?.[0] as string
      expect(url).not.toContain('isVerified')
    })
  })
})
