import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import { ContractsListScreen } from './contracts-list-screen'

let focusCallback: (() => void) | null = null

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { push: vi.fn(), back: vi.fn() },
  useFocusEffect: (cb: () => void) => {
    focusCallback = cb
  },
}))
vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/shared/ui/badge', () => ({ Badge: 'Badge' }))
vi.mock('@/shared/ui/skeleton', () => ({ Skeleton: 'Skeleton' }))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))
vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContracts: vi.fn(),
}))

function makeContract(overrides: Partial<MobileContract>): MobileContract {
  return {
    _id: 'c-1',
    contractCode: 'HD-001',
    propertyTitle: '151 An Phu Dong',
    status: 'active',
    tenantId: 't-1',
    landlordId: 'l-1',
    monthlyRent: 8_000_000,
    deposit: 16_000_000,
    signedByTenant: true,
    signedByLandlord: true,
    contractHash: null,
    blockchainAddress: null,
    ...overrides,
  }
}

function collectText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(collectText).join(' ')
  }
  if (node && typeof node === 'object') {
    const obj = node as { children?: unknown[] }
    if (Array.isArray(obj.children)) {
      return obj.children.map(collectText).join(' ')
    }
  }
  return ''
}

describe('ContractsListScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    focusCallback = null
  })

  it('renders AppHeader with showBack enabled', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([])
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })
    const header = tree.root.findByType('AppHeader' as never)
    expect(header.props.showBack).toBe(true)
    expect(header.props.title).toBe('Hợp đồng của tôi')
  })

  it('shows two distinct contract codes for cards with the same apartment name and groups by progress', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([
      makeContract({
        _id: 'c-1',
        contractCode: 'HD-2026-001',
        propertyTitle: '151 An Phu Dong',
        status: 'active',
        monthlyRent: 8_000_000,
      }),
      makeContract({
        _id: 'c-2',
        contractCode: 'HD-2026-002',
        propertyTitle: '151 An Phu Dong',
        status: 'cancelled',
        monthlyRent: 9_500_000,
      }),
    ])

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('HD-2026-001')
    expect(text).toContain('HD-2026-002')
    expect(text).toContain('Đang xử lý')
    expect(text).toContain('Đã kết thúc')

    const badges = tree.root.findAllByType('Badge' as never)
    expect(badges.map(b => b.props.variant)).toEqual(['success', 'danger'])
  })

  it('hides empty section when only active contracts exist', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([
      makeContract({ _id: 'c-1', status: 'active' }),
    ])

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Đang xử lý')
    expect(text).not.toContain('Đã kết thúc')
  })

  it('does not show a loading spinner when refocusing with existing data', async () => {
    vi.mocked(getMobileContracts).mockResolvedValueOnce([
      makeContract({ _id: 'c-1', contractCode: 'HD-001', status: 'active' }),
    ])

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })

    expect(tree.root.findAllByType('Skeleton' as never)).toHaveLength(0)

    let resolveSecond!: (value: MobileContract[]) => void
    vi.mocked(getMobileContracts).mockImplementationOnce(
      () =>
        new Promise<MobileContract[]>(resolve => {
          resolveSecond = resolve
        })
    )

    await act(async () => {
      focusCallback?.()
    })

    expect(tree.root.findAllByType('Skeleton' as never)).toHaveLength(0)
    expect(collectText(tree.toJSON())).toContain('HD-001')

    await act(async () => {
      resolveSecond([
        makeContract({ _id: 'c-1', contractCode: 'HD-001', status: 'active' }),
        makeContract({
          _id: 'c-2',
          contractCode: 'HD-002',
          status: 'completed',
        }),
      ])
    })

    expect(collectText(tree.toJSON())).toContain('HD-002')
  })

  it('groups action-needed contracts under "Cần bạn xử lý" at the top and formats rent with "Thuê X ₫/tháng"', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([
      makeContract({
        _id: 'c-active',
        contractCode: 'HD-ACTIVE',
        status: 'active',
        monthlyRent: 8_000_000,
        endDate: '2027-06-01T00:00:00.000Z',
      }),
      makeContract({
        _id: 'c-deposit',
        contractCode: 'HD-DEPOSIT',
        status: 'fully-signed-pending-deposit',
        monthlyRent: 10_000_000,
      }),
    ])

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Cần bạn xử lý')
    expect(text).toContain('Thuê 8.000.000 ₫/tháng')
    expect(text).toContain('Thuê 10.000.000 ₫/tháng')
    expect(text).toContain('Hết hạn: 01/06/2027')
    expect(text.indexOf('Cần bạn xử lý')).toBeLessThan(
      text.indexOf('Đang xử lý')
    )
  })

  it('shows friendly error message without raw Error.message when loading fails', async () => {
    vi.mocked(getMobileContracts).mockRejectedValue(
      new Error('ECONNREFUSED 127.0.0.1:3000')
    )

    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(createElement(ContractsListScreen))
    })
    await act(async () => {
      focusCallback?.()
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Không thể tải danh sách hợp đồng')
    expect(text).not.toContain('ECONNREFUSED')
    expect(text).toContain('Thử lại')
  })
})
