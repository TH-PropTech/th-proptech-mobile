import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { MobilePayment } from '../api/payments-api'
import { PaymentIntentCard } from './PaymentIntentCard'

vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: { success: '#0a0', onPrimary: '#fff' },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

function render(description: string): ReactTestRenderer {
  const payment: MobilePayment = {
    _id: 'p1',
    contractId: 'c1',
    type: 'rent',
    amount: 5000000,
    description,
    dueDate: '2028-05-05',
    status: 'unpaid',
    txRef: null,
    txHash: null,
    ledgerStatus: 'not-required',
  }
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(PaymentIntentCard, {
        payment,
        simulation: false,
        intent: null,
        busy: false,
        onPay: () => undefined,
      })
    )
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

describe('PaymentIntentCard description', () => {
  it('shows Vietnamese period label and leaks no raw "Rent "', () => {
    const text = textOf(render('Rent 2028-05').root)
    expect(text).toContain('Tiền thuê tháng 05/2028')
    expect(text).not.toMatch(/Rent /)
  })

  it('keeps non-rent descriptions as is', () => {
    expect(textOf(render('Phí dịch vụ').root)).toContain('Phí dịch vụ')
  })
})
