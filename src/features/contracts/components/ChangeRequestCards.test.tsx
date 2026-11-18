import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { ContractChangeRequest } from '../api/change-requests-api'
import { ChangeRequestCards } from './ChangeRequestCards'
import type { ChangeRequestsState } from './use-change-requests'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const pending: ContractChangeRequest = {
  _id: 'r1',
  contractId: 'c1',
  sequence: 1,
  status: 'pending-counterparty',
  requestedBy: 'landlord-1',
  requestedRole: 'landlord',
  changes: [{ field: 'terminationNoticeDays', before: 30, after: 45 }],
  reason: 'Cần báo trước lâu hơn',
  expiresAt: '2099-01-01T00:00:00Z',
}

function makeState(
  items: ContractChangeRequest[],
  over: Partial<ChangeRequestsState> = {}
): ChangeRequestsState {
  return {
    items,
    isLoading: false,
    busy: false,
    error: null,
    accept: vi.fn(),
    reject: vi.fn(),
    withdraw: vi.fn(),
    reload: vi.fn(),
    ...over,
  }
}

function render(state: ChangeRequestsState, userId: string): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(ChangeRequestCards, { state, userId }))
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join('')
}

const buttons = (r: ReactTestRenderer, label: string): ReactTestInstance[] =>
  r.root.findAll(n => String(n.type) === 'Pressable' && textOf(n) === label)

describe('ChangeRequestCards', () => {
  it('renders nothing when there is no request and no error', () => {
    expect(render(makeState([]), 'tenant-1').toJSON()).toBeNull()
  })

  it('shows the diff and lets the tenant accept', () => {
    const state = makeState([pending])
    const r = render(state, 'tenant-1')
    const text = textOf(r.root)
    expect(text).toContain('Số ngày báo trước khi chấm dứt: 30 → 45')
    expect(text).toContain('Lý do: Cần báo trước lâu hơn')
    const accept = buttons(r, 'Đồng ý chỉnh sửa').at(0)
    if (!accept) throw new Error('NO_ACCEPT')
    act(() => {
      accept.props.onPress()
    })
    expect(state.accept).toHaveBeenCalledWith('r1')
    expect(buttons(r, 'Từ chối')).toHaveLength(1)
  })

  it('offers only withdraw to the requester', () => {
    const r = render(makeState([pending]), 'landlord-1')
    expect(buttons(r, 'Đồng ý chỉnh sửa')).toHaveLength(0)
    expect(buttons(r, 'Từ chối')).toHaveLength(0)
    expect(buttons(r, 'Rút yêu cầu')).toHaveLength(1)
  })

  it('shows no action for a decided request but keeps the reason', () => {
    const r = render(
      makeState([
        { ...pending, status: 'rejected', decisionReason: 'Không đồng ý' },
      ]),
      'tenant-1'
    )
    expect(textOf(r.root)).toContain('Bị từ chối')
    expect(textOf(r.root)).toContain('Phản hồi: Không đồng ý')
    expect(buttons(r, 'Đồng ý chỉnh sửa')).toHaveLength(0)
  })

  it('shows a load error even with no request', () => {
    const r = render(
      makeState([], { error: 'Không tải được yêu cầu chỉnh sửa.' }),
      'tenant-1'
    )
    expect(textOf(r.root)).toContain('Không tải được yêu cầu chỉnh sửa.')
  })
})
