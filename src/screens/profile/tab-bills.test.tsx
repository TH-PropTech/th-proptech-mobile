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
  Modal: 'Modal',
}))

// Mock expo vector icons
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))

const { push } = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('expo-router', () => ({ router: { push } }))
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
      dueDate: '2099-03-05T00:00:00.000Z',
      status: 'unpaid',
    },
  ]

  const render = (
    props: Partial<Parameters<typeof TabBills>[0]>
  ): ReactTestRenderer => {
    let tree: ReactTestRenderer | undefined
    act(() => {
      tree = create(
        createElement(TabBills, {
          role: 'tenant',
          bills: [],
          firstMonthPaid: false,
          activeContract: null,
          ...props,
        })
      )
    })
    return tree!
  }

  it('shows empty state without summary cards or chart when there are no bills', () => {
    const text = textOf(render({}).root)
    expect(text).toContain('Chưa có hóa đơn nào cần thanh toán')
    expect(text).not.toContain('Cần thanh toán')
    expect(text).not.toContain('Phân bổ chi phí')
  })

  it('shows summary of unpaid and paid bills with unified status label', () => {
    const text = textOf(render({ bills: mockBills }).root)
    expect(text).toContain('Cần thanh toán')
    expect(text).toMatch(/1\s+hóa đơn/)
    expect(text).toContain('Chưa thanh toán')
    expect(text).not.toContain('Chờ thanh toán')
    expect(text).not.toContain('Xuất PDF')
  })

  it('lists unpaid bills before paid and routes Thanh toán to the contract', () => {
    const tree = render({
      bills: [
        { ...mockBills[0]!, contractId: 'abc' },
        { ...mockBills[1]!, contractId: 'abc' },
      ],
    })
    const titles = tree.root
      .findAll(n => (n.type as unknown) === 'Text')
      .map(n => textOf(n))
    expect(titles.indexOf('Tiền thuê tháng 03/2026')).toBeLessThan(
      titles.indexOf('Tiền cọc giữ chỗ')
    )
    const pay = tree.root.findAll(
      n =>
        (n.type as unknown) === 'Pressable' && textOf(n).includes('Thanh toán')
    )
    expect(pay).toHaveLength(1)
    act(() => pay[0]!.props.onPress())
    expect(push).toHaveBeenCalledWith('/contracts/abc')
  })

  it('labels unpaid bills with a past due date as overdue', () => {
    const text = textOf(
      render({
        bills: [{ ...mockBills[1]!, dueDate: '2020-01-01T00:00:00.000Z' }],
      }).root
    )
    expect(text).toContain('Quá hạn thanh toán')
    expect(text).not.toContain('Chưa thanh toán')
  })

  describe('nhiều hợp đồng', () => {
    const multi: RentalBill[] = [
      {
        id: 'a',
        title: 'Tiền thuê A',
        amount: 10_000_000,
        dueDate: '2099-03-05T00:00:00.000Z',
        status: 'unpaid',
        contractId: 'cA',
        contractCode: 'HD-A',
        propertyName: 'Căn Alpha',
      },
      {
        id: 'b',
        title: 'Tiền thuê B',
        amount: 6_000_000,
        dueDate: '2099-03-01T00:00:00.000Z',
        status: 'unpaid',
        contractId: 'cB',
        contractCode: 'HD-B',
        propertyName: 'Căn Beta',
      },
    ]
    const pressable = (tree: ReactTestRenderer, label: string) =>
      tree.root.find(
        n => (n.type as unknown) === 'Pressable' && textOf(n).trim() === label
      )

    it('gộp tổng, không có chip lọc, hiện tên căn kèm mã rút gọn', () => {
      const tree = render({ bills: multi })
      const text = textOf(tree.root)
      expect(text).toContain('16.000.000')
      expect(text).toContain('Tổng của tất cả 2 căn')
      expect(text).toContain('Căn Alpha')
      expect(text).toContain('HD-A')
      expect(
        tree.root.findAll(n => n.props.accessibilityRole === 'tab')
      ).toHaveLength(0)
      expect(text).not.toContain('Hợp đồng HD-A')
    })

    it('hai căn trùng tên vẫn phân biệt được nhờ mã rút gọn', () => {
      const dup = multi.map((b, i) => ({
        ...b,
        propertyName: '151 An Phu Dong',
        contractCode: `HD-2026-0000ab${i}d`,
      }))
      const text = textOf(render({ bills: dup }).root)
      expect(text).toContain('…ab0d')
      expect(text).toContain('…ab1d')
    })

    it('nút Thanh toán dẫn tới đúng hợp đồng và gọn (cao 32px, hitSlop)', () => {
      const tree = render({ bills: multi })
      const btn = tree.root.findAll(
        n =>
          (n.type as unknown) === 'Pressable' &&
          textOf(n).trim() === 'Thanh toán'
      )[1]!
      expect(btn.props.className).toContain('h-8')
      expect(btn.props.hitSlop).toBeTruthy()
      act(() => btn.props.onPress())
      expect(push).toHaveBeenCalledWith('/contracts/cA')
    })

    it('chỉ hiện 5 hóa đơn đã trả mới nhất, "Xem thêm" mở phần còn lại', () => {
      const paid: RentalBill[] = Array.from({ length: 8 }, (_, i) => ({
        id: `p${i}`,
        title: `Kỳ ${i + 1}`,
        amount: 1000,
        dueDate: `2025-0${i + 1}-01T00:00:00.000Z`,
        status: 'paid' as const,
        contractId: i % 2 ? 'cA' : 'cB',
        propertyName: i % 2 ? 'Căn Alpha' : 'Căn Beta',
      }))
      const tree = render({ bills: paid })
      expect(textOf(tree.root)).not.toContain('Kỳ 1 ')
      act(() => pressable(tree, 'Xem thêm (3)').props.onPress())
      expect(textOf(tree.root)).toContain('Kỳ 1')
    })

    it('một hợp đồng: giữ mã đầy đủ ở đầu danh sách, không dòng tên căn', () => {
      const text = textOf(render({ bills: multi.slice(0, 1) }).root)
      expect(text).toContain('Hợp đồng')
      expect(text).toContain('HD-A')
      expect(text).not.toContain('Căn Alpha')
    })

    it('báo căn không tải được kèm nút thử lại', () => {
      const onRetryBills = vi.fn()
      const tree = render({
        bills: multi,
        failedContracts: [{ id: 'cC', name: 'Căn Gamma' }],
        onRetryBills,
      })
      expect(textOf(tree.root)).toContain('Chưa gồm Căn Gamma')
      act(() => pressable(tree, 'Thử lại').props.onPress())
      expect(onRetryBills).toHaveBeenCalled()
    })
  })

  it('landlord view has no hard-coded chart or profit card', () => {
    const text = textOf(
      render({
        role: 'landlord',
        activeContract: { monthlyRent: 15_000_000, deposit: 15_000_000 },
      }).root
    )
    expect(text).toContain('Khoản thu & dòng tiền')
    expect(text).not.toContain('Phân tích lợi nhuận')
    expect(text).not.toContain('Báo cáo doanh thu ròng')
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

  it('shows the contract code once and opens the receipt only for paid bills with a hash', () => {
    const tree = render({
      bills: [
        { ...mockBills[0]!, contractCode: 'HD-APP-123456' },
        { ...mockBills[1]!, contractCode: 'HD-APP-123456', contractId: 'abc' },
      ],
    })
    const codeNodes = tree.root.findAll(
      n => (n.type as unknown) === 'Text' && textOf(n) === 'HD-APP-123456'
    )
    expect(codeNodes).toHaveLength(1)
    expect(textOf(tree.root)).not.toContain('Mã tham chiếu')

    const receiptBtn = tree.root.findAll(
      n =>
        (n.type as unknown) === 'Pressable' && textOf(n).trim() === 'Biên nhận'
    )
    expect(receiptBtn).toHaveLength(1)
    act(() => receiptBtn[0]!.props.onPress())
    expect(textOf(tree.root)).toContain('Biên nhận thanh toán')
    expect(textOf(tree.root)).toContain(mockBills[0]!.txHash!)
  })
})
