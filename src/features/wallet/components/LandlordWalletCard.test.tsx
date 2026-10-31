import { createElement, type ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMobileWallet, getMobileWalletTransactions } from '../api/wallet-api'
import { LandlordWalletCard } from './LandlordWalletCard'

vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator',
  TextInput: 'TextInput',
}))
vi.mock('@/shared/ui/button', () => ({
  Button: ({ children }: { children: string }) =>
    createElement('Text', null, children),
}))
vi.mock('@/shared/ui/card', () => ({
  Card: ({ children }: { children: ReactNode }) =>
    createElement('View', null, children),
}))
vi.mock('@/shared/ui/text-field', () => ({ TextField: 'TextField' }))
vi.mock('../wallet-errors', () => ({
  describeWalletError: () => 'lỗi',
  formatVnd: (n: number) => `${n} VND`,
}))
vi.mock('../api/wallet-api', () => ({
  getMobileWallet: vi.fn(),
  getMobileWalletTransactions: vi.fn(),
  linkMobileWallet: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

async function render(): Promise<ReactTestRenderer> {
  let renderer: ReactTestRenderer | undefined
  await act(async () => {
    renderer = create(createElement(LandlordWalletCard))
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

const linked = {
  userId: 'u',
  status: 'linked' as const,
  simulation: false,
  bank: { code: 'MOC', name: 'Ví Mộc' },
  accountHolder: 'NGO NHUT HUY',
  accountNumberMasked: '****1234',
  linkedAt: null,
}

describe('LandlordWalletCard (Ví Mộc)', () => {
  beforeEach(() => {
    vi.mocked(getMobileWalletTransactions).mockResolvedValue({ items: [] })
  })

  it('shows the linked wallet with a masked number and a manage action', async () => {
    vi.mocked(getMobileWallet).mockResolvedValue(linked)
    const text = textOf((await render()).root)
    expect(text).toContain('Ví Mộc')
    expect(text).toContain('****1234')
    expect(text).toContain('Quản lý ví')
    expect(text).not.toMatch(/PayOS/i)
  })

  it('shows the link form when no wallet is linked', async () => {
    vi.mocked(getMobileWallet).mockResolvedValue({
      ...linked,
      status: 'unlinked',
      bank: null,
      accountNumberMasked: null,
    })
    const text = textOf((await render()).root)
    expect(text).toContain('Liên kết ví')
    expect(text).not.toContain('****1234')
  })

  it('shows an error state with retry when loading fails', async () => {
    vi.mocked(getMobileWallet).mockRejectedValue(new Error('boom'))
    const text = textOf((await render()).root)
    expect(text).toContain('Không thể tải thông tin ví.')
    expect(text).toContain('Thử lại')
  })

  it('shows a loading state before the wallet arrives', async () => {
    vi.mocked(getMobileWallet).mockReturnValue(new Promise(() => {}))
    const text = textOf((await render()).root)
    expect(text).toContain('Đang tải ví')
  })
})
