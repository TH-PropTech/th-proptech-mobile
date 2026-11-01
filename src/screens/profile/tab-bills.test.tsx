import { createElement } from 'react'
import { describe, it, expect, vi } from 'vitest'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'

import { TabBills } from './tab-bills'
import type { RentalBill } from './types'

// Mock react-native
vi.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
  Alert: { alert: vi.fn() },
}))

// Mock expo vector icons
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))

// Mock react-native-svg
vi.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Rect: 'Rect',
  Circle: 'Circle',
  Line: 'Line',
  Text: 'SvgText',
  Path: 'Path',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

describe('TabBills component', () => {
  const mockBills: RentalBill[] = [
    {
      id: 'bill-1',
      title: 'Tiền cọc giữ chỗ',
      amount: 15_000_000,
      dueDate: '2026-03-01T00:00:00.000Z',
      status: 'paid',
      txHash: '0x1234567890abcdef1234567890abcdef12345678',
    },
    {
      id: 'bill-2',
      title: 'Tiền thuê tháng 03/2026',
      amount: 15_000_000,
      dueDate: '2026-03-05T00:00:00.000Z',
      status: 'unpaid',
    },
  ]

  it('renders cost breakdown empty explanation when no contract or positive expenses', () => {
    let tree: ReactTestRenderer | undefined
    act(() => {
      tree = create(
        createElement(TabBills, {
          role: 'tenant',
          bills: [],
          firstMonthPaid: false,
          activeContract: null,
        })
      )
    })

    const text = textOf(tree!.root)
    expect(text).toContain('Chưa có dữ liệu phân bổ chi phí hàng tháng')
  })

  it('renders cost breakdown when activeContract has monthlyRent', () => {
    let tree: ReactTestRenderer | undefined
    act(() => {
      tree = create(
        createElement(TabBills, {
          role: 'tenant',
          bills: mockBills,
          firstMonthPaid: false,
          activeContract: { monthlyRent: 15_000_000, deposit: 15_000_000 },
        })
      )
    })

    const text = textOf(tree!.root)
    expect(text).toContain('Tiền thuê')
    expect(text).toContain('15.000.000')
  })

  it('does not contain banned terms (Techcombank, PayOS, ký quỹ)', () => {
    let tree: ReactTestRenderer | undefined
    act(() => {
      tree = create(
        createElement(TabBills, {
          role: 'tenant',
          bills: mockBills,
          firstMonthPaid: true,
          activeContract: { monthlyRent: 15_000_000, deposit: 15_000_000 },
        })
      )
    })

    const text = textOf(tree!.root)
    expect(text).not.toMatch(/Techcombank/i)
    expect(text).not.toMatch(/PayOS/i)
    expect(text).not.toMatch(/ký quỹ/i)
    expect(text).not.toMatch(/khóa bảo chứng/i)
    expect(text).toContain('Ví Mộc')
  })
})
