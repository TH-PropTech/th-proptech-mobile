import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  addTicketMessageMobile,
  closeSupportTicketMobile,
  getSupportTicketDetailMobile,
} from './support-ticket-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}))

describe('support ticket mobile API', () => {
  it('loads a ticket detail and sends a public reply', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ ticket: {}, messages: [] })
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'message-1' })

    await getSupportTicketDetailMobile('ticket-1')
    await addTicketMessageMobile('ticket-1', 'TÃ´i cáº§n thÃªm há»— trá»£.')

    expect(apiClient.get).toHaveBeenCalledWith('/support-tickets/ticket-1')
    expect(apiClient.post).toHaveBeenCalledWith(
      '/support-tickets/ticket-1/messages',
      { content: 'TÃ´i cáº§n thÃªm há»— trá»£.' }
    )
  })

  it('closes a ticket through the requester action', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({ status: 'closed' })

    await closeSupportTicketMobile('ticket-1')

    expect(apiClient.patch).toHaveBeenCalledWith(
      '/support-tickets/ticket-1/close',
      {}
    )
  })
})
