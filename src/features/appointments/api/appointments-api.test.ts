import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  approveBooking,
  cancelBooking,
  completeBooking,
  fetchAppointments,
  rejectBooking,
} from './appointments-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

const mockGet = vi.mocked(apiClient.get)
const mockPatch = vi.mocked(apiClient.patch)

describe('appointments-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches tenant appointments with statusCounts from /bookings/my', async () => {
    mockGet.mockResolvedValueOnce({
      items: [
        {
          _id: 'bk-1',
          apartmentId: 'apt-1',
          apartmentTitle: 'Masteri 2PN',
          visitAt: '2026-12-15T09:00:00.000Z',
          method: 'video',
          status: 'pending',
          landlordName: 'Chủ nhà A',
          landlordPhone: '0909111222',
          note: 'Xem online',
        },
      ],
      statusCounts: {
        pending: 1,
        confirmed: 2,
        rejected: 0,
        cancelled: 0,
        completed: 1,
      },
    })

    const res = await fetchAppointments('tenant', 'pending')

    expect(mockGet).toHaveBeenCalledWith(
      '/bookings/my?limit=100&status=pending'
    )
    expect(res.items[0]).toMatchObject({
      id: 'bk-1',
      apartmentTitle: 'Masteri 2PN',
      method: 'video',
      landlordName: 'Chủ nhà A',
      note: 'Xem online',
    })
    expect(res.statusCounts.confirmed).toBe(2)
  })

  it('fetches landlord appointments from /bookings/landlord', async () => {
    mockGet.mockResolvedValueOnce({ items: [] })
    const res = await fetchAppointments('landlord', 'all')

    expect(mockGet).toHaveBeenCalledWith('/bookings/landlord?limit=100')
    expect(res.items).toEqual([])
    expect(res.statusCounts).toEqual({
      pending: 0,
      confirmed: 0,
      rejected: 0,
      cancelled: 0,
      completed: 0,
    })
  })

  it('calls booking mutation endpoints with expected payloads', async () => {
    mockPatch.mockResolvedValue({})

    await approveBooking('bk-1')
    expect(mockPatch).toHaveBeenCalledWith('/bookings/bk-1/status', {
      status: 'confirmed',
    })

    await rejectBooking('bk-1', 'Bận việc')
    expect(mockPatch).toHaveBeenCalledWith('/bookings/bk-1/status', {
      status: 'rejected',
      rejectedReason: 'Bận việc',
    })

    await completeBooking('bk-1')
    expect(mockPatch).toHaveBeenCalledWith('/bookings/bk-1/status', {
      status: 'completed',
    })

    await cancelBooking('bk-1')
    expect(mockPatch).toHaveBeenCalledWith('/bookings/bk-1/cancel', {})
  })
})
