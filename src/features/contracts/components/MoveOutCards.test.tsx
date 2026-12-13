import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { DepositStatement, MoveOutHandover } from '../api/move-out-api'
import { MoveOutCards } from './MoveOutCards'
import { deriveMoveOutStage, type MoveOutStage } from './move-out-state'
import type { MoveOutState } from './use-move-out'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Image: 'Image',
  Linking: { openURL: vi.fn() },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('./HandoverPdfButton', () => ({ HandoverPdfButton: 'PdfButton' }))
vi.mock('./RefundViaMocbank', () => ({ TenantRefundWallet: 'RefundWallet' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const FUTURE = '2099-01-01T00:00:00Z'
const PAST = '2020-01-01T00:00:00Z'

const handover = (over: Partial<MoveOutHandover> = {}): MoveOutHandover => ({
  _id: 'h1',
  contractId: 'c1',
  revision: 1,
  handedBackAt: PAST,
  meterReadings: { electricity: 10, water: 2 },
  keyCount: 2,
  inventoryItems: [
    {
      name: 'Tủ lạnh',
      quantity: 1,
      conditionAtMoveIn: 'good',
      condition: 'damaged',
    },
  ],
  discrepancies: [],
  responseDueAt: FUTURE,
  status: 'recorded',
  handoverHash: 'abc',
  tenantConfirmation: null,
  completedAt: null,
  completionReason: null,
  dispute: null,
  ...over,
})

const statement = (over: Partial<DepositStatement> = {}): DepositStatement => ({
  _id: 's1',
  contractId: 'c1',
  status: 'awaiting-tenant',
  depositAmount: 10_000_000,
  lines: [
    {
      id: 'l1',
      reason: 'Sơn lại tường',
      amount: 1_000_000,
      evidenceUrls: ['https://cdn.example.com/a.jpg'],
      tenantResponse: null,
    },
  ],
  refunds: [],
  responseDueAt: FUTURE,
  refundDueAt: null,
  acceptedReason: null,
  closeReason: null,
  dispute: null,
  ...over,
})

function makeState(
  h: MoveOutHandover | null,
  s: DepositStatement | null,
  over: Partial<MoveOutState> = {}
): MoveOutState {
  return {
    stage: deriveMoveOutStage(h, s),
    handover: h,
    statement: s,
    isLoading: false,
    busy: false,
    error: null,
    reload: vi.fn(),
    actions: {
      confirmHandover: vi.fn(),
      objectHandover: vi.fn(),
      disputeHandover: vi.fn(),
      respond: vi.fn(),
      disputeStatement: vi.fn(),
      acknowledgeRefund: vi.fn(),
      reportReturned: vi.fn(),
    },
    ...over,
  } as MoveOutState
}

function render(state: MoveOutState): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(MoveOutCards, { state }))
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join('')
}

const allText = (r: ReactTestRenderer): string => textOf(r.root)

function press(r: ReactTestRenderer, label: string): void {
  const target = r.root
    .findAll(n => String(n.type) === 'Pressable' && textOf(n) === label)
    .at(0)
  if (!target) throw new Error(`NO_BUTTON_${label}`)
  act(() => {
    target.props.onPress()
  })
}

const hasButton = (r: ReactTestRenderer, label: string): boolean =>
  r.root.findAll(n => String(n.type) === 'Pressable' && textOf(n) === label)
    .length > 0

describe('MoveOutCards', () => {
  it('confirms the handover (happy path) and offers an objection', () => {
    const state = makeState(handover(), null)
    const r = render(state)
    expect(allText(r)).toContain('Tủ lạnh')
    expect(allText(r)).toContain('Hư hỏng')
    press(r, 'Xác nhận biên bản trả nhà')
    expect(state.actions.confirmHandover).toHaveBeenCalledTimes(1)
    expect(hasButton(r, 'Phản đối biên bản')).toBe(true)
  })

  it('shows deduction evidence photos and blocks a reject without a reason', () => {
    const state = makeState(handover({ status: 'completed' }), statement())
    const r = render(state)
    expect(r.root.findAllByType('Image' as never)).toHaveLength(1)
    press(r, 'Phản đối')
    press(r, 'Gửi phản hồi')
    expect(allText(r)).toContain('Vui lòng ghi lý do')
    expect(state.actions.respond).not.toHaveBeenCalled()
  })

  it('submits per-line responses once every line is decided', () => {
    const state = makeState(handover({ status: 'completed' }), statement())
    const r = render(state)
    press(r, 'Chấp nhận')
    press(r, 'Gửi phản hồi')
    expect(state.actions.respond).toHaveBeenCalledWith([
      { lineId: 'l1', decision: 'accept' },
    ])
  })

  it('hides line responses after the deadline but keeps the dispute action', () => {
    const state = makeState(
      handover({ status: 'completed' }),
      statement({ responseDueAt: PAST })
    )
    const r = render(state)
    expect(hasButton(r, 'Gửi phản hồi')).toBe(false)
    expect(hasButton(r, 'Chấp nhận')).toBe(false)
    expect(hasButton(r, 'Yêu cầu tranh chấp')).toBe(true)
  })

  it('renders statement dispute action only when statement is disputable', () => {
    const completed = handover({ status: 'completed' })

    const acceptedState = makeState(
      completed,
      statement({ status: 'accepted' })
    )
    expect(hasButton(render(acceptedState), 'Yêu cầu tranh chấp')).toBe(true)

    const expiredState = makeState(
      completed,
      statement({ status: 'awaiting-tenant', responseDueAt: PAST })
    )
    expect(hasButton(render(expiredState), 'Yêu cầu tranh chấp')).toBe(true)

    const refundAcknowledgedState = makeState(
      completed,
      statement({
        status: 'refund-recorded',
        refunds: [
          {
            id: 'r1',
            amount: 1,
            transactionRef: 'x',
            paidAt: PAST,
            recordedAt: PAST,
            tenantAcknowledgedAt: PAST,
          },
        ],
      })
    )
    expect(
      hasButton(render(refundAcknowledgedState), 'Yêu cầu tranh chấp')
    ).toBe(false)

    const disputedState = makeState(
      completed,
      statement({
        status: 'disputed',
        dispute: { by: 'tenant', note: 'Không đồng ý', at: PAST },
      })
    )
    expect(hasButton(render(disputedState), 'Yêu cầu tranh chấp')).toBe(false)
  })

  it('acknowledges a declared refund', () => {
    const state = makeState(
      handover({ status: 'completed' }),
      statement({
        status: 'refund-recorded',
        refunds: [
          {
            id: 'r1',
            amount: 9_000_000,
            transactionRef: 'GD123',
            paidAt: PAST,
            recordedAt: PAST,
            tenantAcknowledgedAt: null,
          },
        ],
      })
    )
    const r = render(state)
    expect(allText(r)).toContain('không kiểm chứng tiền')
    press(r, 'Tôi đã nhận được tiền')
    expect(state.actions.acknowledgeRefund).toHaveBeenCalledWith('r1')
  })

  it('lets the tenant link Ví Mộc while waiting for the refund', () => {
    const state = makeState(
      handover({ status: 'completed' }),
      statement({ status: 'accepted' })
    )
    expect(
      render(state).root.findAll(n => String(n.type) === 'RefundWallet')
    ).toHaveLength(1)
  })

  it('renders the empty state when nothing has started', () => {
    const r = render(makeState(null, null))
    expect(allText(r)).toContain('Chưa có biên bản trả nhà')
  })

  it('renders a loading indicator and an error message', () => {
    const loading = render(makeState(null, null, { isLoading: true }))
    expect(
      loading.root.findAllByType('ActivityIndicator' as never)
    ).toHaveLength(1)
    const failed = render(makeState(handover(), null, { error: 'Lỗi mạng' }))
    expect(allText(failed)).toContain('Lỗi mạng')
  })

  it('never shows banned terms or internal codes at any stage', () => {
    const completed = handover({ status: 'completed' })
    const refund = {
      id: 'r1',
      amount: 1,
      transactionRef: 'GD1',
      paidAt: PAST,
      recordedAt: PAST,
      tenantAcknowledgedAt: null,
    }
    const cases: [MoveOutHandover | null, DepositStatement | null][] = [
      [null, null],
      [handover(), null],
      [handover({ responseDueAt: PAST }), null],
      [handover({ status: 'disputed' }), null],
      [completed, null],
      [completed, statement()],
      [completed, statement({ responseDueAt: PAST })],
      [completed, statement({ status: 'disputed' })],
      [completed, statement({ status: 'accepted' })],
      [completed, statement({ status: 'refund-recorded', refunds: [refund] })],
      [completed, statement({ status: 'closed' })],
    ]
    const seen = new Set<MoveOutStage>()
    for (const [h, s] of cases) {
      const state = makeState(h, s)
      seen.add(state.stage)
      const text = allText(render(state))
      expect(text).not.toMatch(/escrow|ký quỹ/i)
      expect(text).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){2,}/)
    }
    expect(seen.size).toBe(11)
  })
})
