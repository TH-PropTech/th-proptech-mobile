import { apiClient } from '../../../shared/api/api-client'

export interface MobileSupportTicket {
  _id: string
  subject: string
  category: string
  priority: 'low' | 'normal' | 'high' | 'urgent'
  status: 'open' | 'waiting_staff' | 'waiting_user' | 'resolved' | 'closed'
  slaDeadline: string
  createdAt: string
}

export interface MobileTicketMessage {
  _id: string
  senderRole: 'tenant' | 'landlord' | 'staff' | 'admin'
  content: string
  createdAt: string
}

export async function getMySupportTicketsMobile(): Promise<{
  items: MobileSupportTicket[]
  total: number
}> {
  return apiClient.get<{ items: MobileSupportTicket[]; total: number }>(
    '/support-tickets/my'
  )
}

export async function createSupportTicketMobile(payload: {
  category: string
  subject: string
  description: string
  priority?: string
}): Promise<MobileSupportTicket> {
  return apiClient.post<MobileSupportTicket>('/support-tickets', payload)
}

export async function getSupportTicketDetailMobile(
  ticketId: string
): Promise<{ ticket: MobileSupportTicket; messages: MobileTicketMessage[] }> {
  return apiClient.get<{
    ticket: MobileSupportTicket
    messages: MobileTicketMessage[]
  }>(`/support-tickets/${ticketId}`)
}

export async function addTicketMessageMobile(
  ticketId: string,
  content: string
): Promise<MobileTicketMessage> {
  return apiClient.post<MobileTicketMessage>(
    `/support-tickets/${ticketId}/messages`,
    { content }
  )
}
