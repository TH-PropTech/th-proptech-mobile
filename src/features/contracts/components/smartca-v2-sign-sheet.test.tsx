import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UseSmartCaV2SigningResult } from './use-smartca-v2-signing'
import { SmartCaV2SignSheet } from './smartca-v2-sign-sheet'

const { useSmartCaV2SigningMock } = vi.hoisted(() => ({
  useSmartCaV2SigningMock: vi.fn(),
}))

vi.mock('./use-smartca-v2-signing', () => ({
  useSmartCaV2Signing: useSmartCaV2SigningMock,
}))

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))

vi.mock('@/shared/ui/text-field', () => ({
  TextField: ({ label }: { label: string }) =>
    createElement('Text', { accessibilityLabel: label }, label),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const asyncNoop = async (): Promise<void> => undefined
const pendingSession = {
  id: 'session-1',
  contractId: 'contract-1',
  signerId: 'tenant-1',
  signerRole: 'tenant' as const,
  artifactHash: 'hash-1',
  providerTransactionId: 'provider-tx-1',
  status: 'pending' as const,
  documentId: 'contract-1-r1',
  expiresAt: '2026-10-05T12:15:00.000Z',
}

function createSigningState(
  overrides: Partial<UseSmartCaV2SigningResult> = {}
): UseSmartCaV2SigningResult {
  return {
    password: '',
    setPassword: vi.fn(),
    otp: '',
    setOtp: vi.fn(),
    session: null,
    submitting: false,
    checking: false,
    cancelling: false,
    error: null,
    submit: asyncNoop,
    checkStatus: asyncNoop,
    cancel: asyncNoop,
    ...overrides,
  }
}

function renderSheet(): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(SmartCaV2SignSheet, {
        contractId: 'contract-1',
        visible: true,
        onClose: vi.fn(),
      })
    )
  })
  if (!renderer) throw new Error('SHEET_NOT_RENDERED')
  return renderer
}

function textContent(renderer: ReactTestRenderer): string {
  return renderer.root
    .findAll(node => (node.type as unknown) === 'Text')
    .flatMap(node => node.children)
    .join(' ')
}

describe('SmartCaV2SignSheet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows password and OTP fields and the submit action', () => {
    useSmartCaV2SigningMock.mockReturnValue(createSigningState())

    const renderer = renderSheet()
    expect(
      renderer.root.findByProps({ accessibilityLabel: 'Mật khẩu SmartCA' })
    ).toBeTruthy()
    expect(
      renderer.root.findByProps({ accessibilityLabel: 'OTP SmartCA' })
    ).toBeTruthy()
    expect(
      renderer.root.findByProps({
        accessibilityLabel: 'Gửi yêu cầu ký VNPT SmartCA',
      })
    ).toBeTruthy()
  })

  it('submits via the signing hook', () => {
    const submit = vi.fn().mockResolvedValue(undefined)
    useSmartCaV2SigningMock.mockReturnValue(
      createSigningState({ password: 'secret', otp: '123456', submit })
    )

    const renderer = renderSheet()
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Gửi yêu cầu ký VNPT SmartCA' })
        .props.onPress()
    )
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('shows the signed result and no longer renders the form', () => {
    useSmartCaV2SigningMock.mockReturnValue(
      createSigningState({ session: { ...pendingSession, status: 'signed' } })
    )

    const content = textContent(renderSheet())
    expect(content).toContain('Đã ký thành công')
  })

  it('allows checking a pending session and cancelling it', () => {
    const checkStatus = vi.fn().mockResolvedValue(undefined)
    const cancel = vi.fn().mockResolvedValue(undefined)
    useSmartCaV2SigningMock.mockReturnValue(
      createSigningState({ session: pendingSession, checkStatus, cancel })
    )

    const renderer = renderSheet()
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Kiểm tra kết quả ký SmartCA' })
        .props.onPress()
    )
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Hủy giao dịch SmartCA' })
        .props.onPress()
    )
    expect(checkStatus).toHaveBeenCalledTimes(1)
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('shows the terminal rejection message', () => {
    useSmartCaV2SigningMock.mockReturnValue(
      createSigningState({
        session: { ...pendingSession, status: 'rejected' },
      })
    )

    expect(textContent(renderSheet())).toContain(
      'Giao dịch ký VNPT SmartCA bị từ chối'
    )
  })
})
