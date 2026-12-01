import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { cancelMobileContractBeforeActive } from '../api/contracts-api'
import { CancelContractCard } from './CancelContractCard'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('./use-contract-termination', () => ({
  readApiErrorCode: (cause: unknown) =>
    (cause as { code?: string } | null)?.code ?? null,
}))
vi.mock('../api/contracts-api', () => ({
  cancelMobileContractBeforeActive: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join('')
}

const pressable = (
  r: ReactTestRenderer,
  label: string
): ReactTestInstance | undefined =>
  r.root
    .findAll(n => String(n.type) === 'Pressable' && textOf(n) === label)
    .at(0)

function render(onCancelled = vi.fn()): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(CancelContractCard, {
        depositAgreementId: 'd1',
        onCancelled,
      })
    )
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

describe('CancelContractCard', () => {
  it('explains in plain words and cites the legal basis', () => {
    const text = textOf(render().root as unknown as ReactTestInstance)

    expect(text).toContain('chưa được hai bên ký đủ')
    expect(text).toContain('bên nào cũng có thể hủy')
    expect(text).toContain('không ai bị mất cọc')
    expect(text).toContain(
      'Căn cứ: khoản 9 Điều 12 hợp đồng thuê; Điều 400 và Điều 401 Bộ luật Dân sự 2015'
    )
    expect(text).toContain('khoản 2 Điều 328 Bộ luật Dân sự 2015')
  })

  it('tells when to cancel vs terminate and warns before confirming', () => {
    const r = render()
    const text = (): string => textOf(r.root as unknown as ReactTestInstance)

    expect(text()).toContain('chưa ký đủ')
    expect(text()).toContain('đã ký đủ, dù tiền cọc đã nộp hay chưa')
    expect(text()).toContain('Điều 422')
    expect(text()).toContain('Điều 428')
    expect(text()).not.toContain('không thể hoàn tác')

    act(() => pressable(r, 'Hủy hợp đồng')?.props.onPress())
    expect(text()).toContain('không thể hoàn tác')
  })

  it('asks for a reason, then cancels with the trimmed reason', async () => {
    vi.mocked(cancelMobileContractBeforeActive).mockResolvedValue({})
    const onCancelled = vi.fn()
    const r = render(onCancelled)

    act(() => pressable(r, 'Hủy hợp đồng')?.props.onPress())
    expect(pressable(r, 'Xác nhận hủy')?.props.disabled).toBe(true)

    act(() =>
      r.root
        .findByType('TextInput' as never)
        .props.onChangeText('  Đổi kế hoạch  ')
    )
    await act(async () => {
      pressable(r, 'Xác nhận hủy')?.props.onPress()
      await Promise.resolve()
    })

    expect(cancelMobileContractBeforeActive).toHaveBeenCalledWith(
      'd1',
      'Đổi kế hoạch'
    )
    expect(onCancelled).toHaveBeenCalled()
  })

  it('says the tenant is paying the deposit right now', async () => {
    vi.mocked(cancelMobileContractBeforeActive).mockRejectedValue({
      code: 'DEPOSIT_PAYMENT_IN_PROGRESS',
    })
    const r = render()

    act(() => pressable(r, 'Hủy hợp đồng')?.props.onPress())
    act(() =>
      r.root.findByType('TextInput' as never).props.onChangeText('Đổi kế hoạch')
    )
    await act(async () => {
      pressable(r, 'Xác nhận hủy')?.props.onPress()
      await Promise.resolve()
    })

    expect(textOf(r.root as unknown as ReactTestInstance)).toContain(
      'đang thanh toán tiền cọc'
    )
  })

  it('tells the user a fully signed contract can only be terminated', async () => {
    vi.mocked(cancelMobileContractBeforeActive).mockRejectedValue({
      code: 'CONTRACT_ALREADY_FULLY_SIGNED',
    })
    const r = render()

    act(() => pressable(r, 'Hủy hợp đồng')?.props.onPress())
    act(() =>
      r.root.findByType('TextInput' as never).props.onChangeText('Đổi kế hoạch')
    )
    await act(async () => {
      pressable(r, 'Xác nhận hủy')?.props.onPress()
      await Promise.resolve()
    })

    expect(textOf(r.root as unknown as ReactTestInstance)).toContain(
      'chỉ chấm dứt hợp đồng'
    )
  })
})
