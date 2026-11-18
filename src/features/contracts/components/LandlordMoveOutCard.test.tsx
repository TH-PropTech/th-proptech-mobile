import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '@/shared/api/api-client'
import type { HandoverFormInput } from '@/features/payments/components/handover-form-state'
import {
  recordDepositRefund,
  recordMoveOutHandover,
  reviseMoveOutHandover,
  saveDepositStatementDraft,
  submitDepositStatement,
  type DepositStatement,
  type MoveOutHandover,
} from '../api/move-out-api'
import {
  LandlordMoveOutCard,
  METER_REGRESSION_MESSAGE,
} from './LandlordMoveOutCard'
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
vi.mock('@/features/payments/components/HandoverForm', () => ({
  HandoverForm: 'HandoverForm',
}))
vi.mock('@/shared/lib/save-file', () => ({
  saveFileToDevice: vi.fn().mockResolvedValue('cancelled'),
  describeSaveResult: vi.fn(() => ''),
}))
vi.mock('../api/move-out-pdf-api', () => ({
  downloadMoveOutHandoverPdf: vi
    .fn()
    .mockResolvedValue({ uri: 'file://x.pdf', filename: 'x.pdf' }),
}))
vi.mock('./DeductionStatementEditor', () => ({
  DeductionStatementEditor: 'StatementEditor',
}))
vi.mock('./RefundRecordForm', () => ({ RefundRecordForm: 'RefundForm' }))
vi.mock('@/shared/api/api-client', () => {
  class ApiClientError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: unknown
    ) {
      super(message)
    }
  }
  return { ApiClientError, apiClient: { get: vi.fn(), post: vi.fn() } }
})
vi.mock('../api/move-out-api', async importOriginal => ({
  ...(await importOriginal<typeof import('../api/move-out-api')>()),
  recordMoveOutHandover: vi.fn(),
  reviseMoveOutHandover: vi.fn(),
  saveDepositStatementDraft: vi.fn(),
  submitDepositStatement: vi.fn(),
  recordDepositRefund: vi.fn(),
  getUtilitySuggestions: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const record = vi.mocked(recordMoveOutHandover)

const formInput: HandoverFormInput = {
  electricity: 90,
  water: 20,
  keyCount: 2,
  meterPhotos: {
    electricity: ['https://cdn.example/e.jpg'],
    water: ['https://cdn.example/w.jpg'],
  },
}

const makeState = (over: Partial<MoveOutState> = {}): MoveOutState => ({
  stage: 'not-started',
  handover: null,
  statement: null,
  isLoading: false,
  busy: false,
  error: null,
  reload: vi.fn().mockResolvedValue(undefined),
  actions: {
    confirmHandover: vi.fn(),
    objectHandover: vi.fn(),
    disputeHandover: vi.fn(),
    respond: vi.fn(),
    disputeStatement: vi.fn(),
    acknowledgeRefund: vi.fn(),
  },
  ...over,
})

function render(
  state: MoveOutState,
  canRecord: boolean,
  skipsHandover = false
): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(LandlordMoveOutCard, {
        contractId: 'c1',
        state,
        canRecord,
        depositAmount: 10_000_000,
        skipsHandover,
      })
    )
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join('')
}

function press(r: ReactTestRenderer, label: string): void {
  const target = r.root
    .findAll(n => String(n.type) === 'Pressable' && textOf(n) === label)
    .at(0)
  if (!target) throw new Error(`NO_BUTTON_${label}`)
  act(() => {
    target.props.onPress()
  })
}

async function submitForm(r: ReactTestRenderer): Promise<void> {
  const form = r.root.find(n => String(n.type) === 'HandoverForm')
  await act(async () => {
    await form.props.onSubmit(formInput)
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('LandlordMoveOutCard', () => {
  it('renders nothing when recording is not allowed and nothing was recorded', () => {
    expect(render(makeState(), false).toJSON()).toBeNull()
  })

  it('shows the recorded handover afterwards', () => {
    const handover = {
      _id: 'h1',
      handedBackAt: '2030-02-01T00:00:00.000Z',
      meterReadings: { electricity: 90, water: 20 },
      keyCount: 2,
      inventoryItems: [],
      responseDueAt: null,
      status: 'recorded',
    } as unknown as MoveOutHandover
    const r = render(makeState({ handover }), true)
    expect(textOf(r.root)).toContain('Biên bản trả nhà')
    expect(textOf(r.root)).toContain('Chờ khách thuê xác nhận')
    expect(r.root.findAll(n => String(n.type) === 'HandoverForm')).toHaveLength(
      0
    )
  })

  it('submits readings with meter photos to the move-out API', async () => {
    record.mockResolvedValue({} as MoveOutHandover)
    const state = makeState()
    const r = render(state, true)
    press(r, 'Ghi biên bản trả nhà')
    await submitForm(r)

    expect(record).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        ...formInput,
        handedBackAt: expect.any(String),
      })
    )
    expect(state.reload).toHaveBeenCalled()
  })

  it('warns on meter regression and resends with the acknowledgement', async () => {
    record.mockRejectedValueOnce(
      new ApiClientError('x', 409, {
        code: 'HTTP_409',
        message: 'x',
        details: { code: 'METER_READING_REGRESSION' },
      })
    )
    const r = render(makeState(), true)
    press(r, 'Ghi biên bản trả nhà')
    await submitForm(r)
    expect(textOf(r.root)).toContain(METER_REGRESSION_MESSAGE)

    record.mockResolvedValueOnce({} as MoveOutHandover)
    await act(async () => {
      press(r, 'Công tơ đã được thay, vẫn ghi biên bản')
      await Promise.resolve()
    })
    expect(record).toHaveBeenLastCalledWith(
      'c1',
      expect.objectContaining({
        meterPhotos: formInput.meterPhotos,
        acknowledgeMeterRegression: true,
      })
    )
  })

  it('shows a Vietnamese fallback instead of a raw error code', async () => {
    record.mockRejectedValueOnce(new Error('MOVE_IN_HANDOVER_NOT_COMPLETED'))
    const r = render(makeState(), true)
    press(r, 'Ghi biên bản trả nhà')
    await submitForm(r)
    const text = textOf(r.root)
    expect(text).toContain('Không thể ghi biên bản trả nhà.')
    expect(text).not.toContain('MOVE_IN_HANDOVER_NOT_COMPLETED')
  })

  describe('after the handover is recorded', () => {
    const handoverWith = (status: string): MoveOutHandover =>
      ({
        _id: 'h1',
        handedBackAt: '2026-01-05T08:00:00.000Z',
        meterReadings: { electricity: 90, water: 20 },
        keyCount: 2,
        inventoryItems: [],
        responseDueAt: null,
        status,
      }) as unknown as MoveOutHandover

    const statementWith = (
      status: string,
      over: Partial<DepositStatement> = {}
    ): DepositStatement =>
      ({
        _id: 's1',
        status,
        depositAmount: 10_000_000,
        lines: [],
        refunds: [],
        responseDueAt: null,
        refundDueAt: null,
        closeReason: null,
        dispute: null,
        ...over,
      }) as unknown as DepositStatement

    it('lets the landlord revise a handover the tenant has not confirmed', async () => {
      vi.mocked(reviseMoveOutHandover).mockResolvedValue({} as MoveOutHandover)
      const state = makeState({ handover: handoverWith('recorded') })
      const r = render(state, true)
      press(r, 'Sửa biên bản (tạo bản mới, khách xác nhận lại)')
      await submitForm(r)

      expect(reviseMoveOutHandover).toHaveBeenCalledWith(
        'c1',
        expect.objectContaining({
          ...formInput,
          handedBackAt: expect.any(String),
          inventoryItems: [],
        })
      )
      expect(record).not.toHaveBeenCalled()
      expect(state.reload).toHaveBeenCalled()
    })

    it('offers the deduction editor without a handover when the contract ended before move-in', () => {
      const r = render(makeState(), false, true)
      expect(
        r.root.find(n => String(n.type) === 'StatementEditor').props
          .depositAmount
      ).toBe(10_000_000)
      expect(
        r.root.findAll(n => n.props.testID === 'move-out-handover-skipped')
      ).not.toHaveLength(0)
      expect(textOf(r.root)).not.toContain('Ghi biên bản trả nhà')
      expect(textOf(r.root)).not.toContain('Tải PDF biên bản trả nhà')
    })

    it('offers the deduction editor and the PDF once the handover is completed', () => {
      const r = render(makeState({ handover: handoverWith('completed') }), true)
      const editor = r.root.find(n => String(n.type) === 'StatementEditor')

      expect(editor.props.depositAmount).toBe(10_000_000)
      expect(textOf(r.root)).toContain('Tải PDF biên bản trả nhà')
    })

    it('saves the draft, then submits it to the tenant in order', async () => {
      vi.mocked(saveDepositStatementDraft).mockResolvedValue(
        {} as DepositStatement
      )
      vi.mocked(submitDepositStatement).mockResolvedValue(
        {} as DepositStatement
      )
      const state = makeState({ handover: handoverWith('completed') })
      const r = render(state, true)
      const editor = r.root.find(n => String(n.type) === 'StatementEditor')
      const lines = [{ reason: 'Hỏng cửa', amount: 500_000 }]

      await act(async () => {
        editor.props.onSubmit(lines)
        await Promise.resolve()
      })

      expect(saveDepositStatementDraft).toHaveBeenCalledWith('c1', lines)
      expect(submitDepositStatement).toHaveBeenCalledWith('c1')
      expect(state.reload).toHaveBeenCalled()
    })

    it('hides the editor once the statement was sent and shows the refund form', () => {
      const r = render(
        makeState({
          handover: handoverWith('completed'),
          statement: statementWith('accepted'),
        }),
        true
      )

      expect(
        r.root.findAll(n => String(n.type) === 'StatementEditor')
      ).toHaveLength(0)
      expect(r.root.findAll(n => String(n.type) === 'RefundForm')).toHaveLength(
        1
      )
    })

    it('records a refund through the API', async () => {
      vi.mocked(recordDepositRefund).mockResolvedValue({} as DepositStatement)
      const state = makeState({
        handover: handoverWith('completed'),
        statement: statementWith('accepted'),
      })
      const r = render(state, true)
      const form = r.root.find(n => String(n.type) === 'RefundForm')
      const input = {
        amount: 10_000_000,
        transactionRef: 'FT1',
        paidAt: '2030-02-02T05:00:00.000Z',
      }

      await act(async () => {
        form.props.onSubmit(input)
        await Promise.resolve()
      })

      expect(recordDepositRefund).toHaveBeenCalledWith('c1', input)
      expect(state.reload).toHaveBeenCalled()
    })
  })
})
