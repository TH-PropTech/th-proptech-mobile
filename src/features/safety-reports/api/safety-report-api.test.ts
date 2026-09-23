import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createSafetyReportMobile,
  getMySafetyReportsMobile,
} from './safety-report-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('safety report mobile API', () => {
  it('creates a report with its target and evidence payload', async () => {
    const payload = {
      targetType: 'listing' as const,
      targetId: 'apartment-1',
      category: 'fake_listing' as const,
      description: 'Ná»™i dung bÃ¡o cÃ¡o Ä‘á»§ dÃ i.',
      evidenceUrls: ['https://example.test/evidence.png'],
    }
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'report-1' })

    await createSafetyReportMobile(payload)

    expect(apiClient.post).toHaveBeenCalledWith('/safety-reports', payload)
  })

  it('loads only the current user report history', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ items: [], total: 0 })

    await getMySafetyReportsMobile()

    expect(apiClient.get).toHaveBeenCalledWith('/safety-reports/my')
  })
})
