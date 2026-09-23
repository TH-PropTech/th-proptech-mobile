import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  deleteSavedSearchMobile,
  markAllSearchAlertsReadMobile,
  markSearchAlertReadMobile,
  toggleSavedSearchAlertMobile,
} from './saved-search-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    delete: vi.fn(),
    patch: vi.fn(),
  },
}))

describe('saved search mobile actions', () => {
  it('deletes an owned saved search', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue(undefined)

    await deleteSavedSearchMobile('search-1')

    expect(apiClient.delete).toHaveBeenCalledWith('/saved-searches/search-1')
  })

  it('toggles alerts and marks individual alerts as read', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({
      _id: 'alert-1',
      isRead: true,
    })

    await toggleSavedSearchAlertMobile('search-1', false)
    await markSearchAlertReadMobile('alert-1')

    expect(apiClient.patch).toHaveBeenNthCalledWith(
      1,
      '/saved-searches/search-1/toggle-alert',
      { enabled: false }
    )
    expect(apiClient.patch).toHaveBeenNthCalledWith(
      2,
      '/saved-searches/alerts/alert-1/read',
      {}
    )
  })

  it('marks all alerts as read', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({ success: true })

    await markAllSearchAlertsReadMobile()

    expect(apiClient.patch).toHaveBeenCalledWith(
      '/saved-searches/alerts/read-all',
      {}
    )
  })
})
