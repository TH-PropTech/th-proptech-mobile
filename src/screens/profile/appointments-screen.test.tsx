import React, { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppointmentsScreen } from './appointments-screen'
import * as appointmentsApi from '@/features/appointments/api/appointments-api'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: vi.fn() },
  Modal: 'Modal',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))

vi.mock('expo-router', () => ({
  router: { back: vi.fn(), push: vi.fn() },
  useFocusEffect: (cb: () => void) => {
    React.useEffect(() => {
      cb()
    }, [cb])
  },
}))

vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/shared/ui/app-header', () => ({
  AppHeader: ({ title }: { title?: string }) =>
    createElement('AppHeader' as never, { title } as never),
}))
vi.mock('@/shared/ui/button', () => ({
  Button: ({
    children,
    onPress,
  }: {
    children?: ReactNode
    onPress?: () => void
  }) => createElement('Button' as never, { onPress } as never, children),
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    user: { id: 'u1', roles: ['tenant', 'landlord'] },
    role: 'tenant',
    setRole: vi.fn(),
  }),
}))

vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))

vi.mock('@/features/appointments/api/appointments-api', () => ({
  fetchAppointments: vi.fn(),
  approveBooking: vi.fn(),
  rejectBooking: vi.fn(),
  completeBooking: vi.fn(),
  cancelBooking: vi.fn(),
}))

const mockFetch = vi.mocked(appointmentsApi.fetchAppointments)

function collectText(
  node: ReturnType<ReactTestRenderer['toJSON']> | string
): string {
  if (!node) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(c => collectText(c)).join(' ')
  return (node.children ?? []).map(c => collectText(c)).join(' ')
}

describe('AppointmentsScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and renders tenant appointments with filter chips', async () => {
    mockFetch.mockResolvedValueOnce({
      items: [
        {
          id: 'bk-1',
          apartmentId: 'apt-1',
          apartmentTitle: 'Masteri Thảo Điền',
          visitAt: '2026-12-15T09:00:00.000Z',
          method: 'onsite',
          status: 'pending',
          tenantName: 'Nguyễn Văn A',
          tenantPhone: '0901234567',
          landlordName: 'Trần Chủ Nhà',
          landlordPhone: '0909888777',
          note: 'Xem buổi sáng',
          rejectedReason: null,
        },
      ],
      statusCounts: {
        pending: 1,
        confirmed: 0,
        rejected: 0,
        cancelled: 0,
        completed: 0,
      },
    })

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(<AppointmentsScreen />)
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Masteri Thảo Điền')
    expect(text).toContain('Trần Chủ Nhà')
    expect(text).toContain('Trực tiếp')
    expect(text).toContain('Hủy lịch')
    expect(text).toContain('Chờ duyệt')
  })
})
