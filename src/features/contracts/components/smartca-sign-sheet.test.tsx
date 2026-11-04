import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UseSmartCaSigningResult } from './use-smartca-signing'
import { SmartCaSignSheet } from './smartca-sign-sheet'

const { useSmartCaSigningMock } = vi.hoisted(() => ({
  useSmartCaSigningMock: vi.fn(),
}))

vi.mock('./use-smartca-signing', () => ({
  useSmartCaSigning: useSmartCaSigningMock,
}))

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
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
  overrides: Partial<UseSmartCaSigningResult> = {}
): UseSmartCaSigningResult {
  return {
    certificates: [{ serialNumber: 'cert-1' }],
    certificateProblem: null,
    certificateSerial: 'cert-1',
    setCertificateSerial: vi.fn(),
    session: null,
    nativeResult: null,
    verifying: false,
    isWaitingForApproval: false,
    loadingCertificates: false,
    submitting: false,
    cancelling: false,
    checking: false,
    error: null,
    remainingMs: 60_000,
    loadCertificates: asyncNoop,
    submit: asyncNoop,
    openSmartCa: asyncNoop,
    checkStatus: asyncNoop,
    cancel: asyncNoop,
    reset: vi.fn(),
    ...overrides,
  }
}

function renderSheet(onFailed?: (reason: string) => void): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(SmartCaSignSheet, {
        contractId: 'contract-1',
        visible: true,
        onClose: vi.fn(),
        ...(onFailed ? { onFailed } : {}),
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

describe('SmartCaSignSheet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the pending transaction and manual reconciliation action', () => {
    const checkStatus = vi.fn().mockResolvedValue(undefined)
    const openSmartCa = vi.fn().mockResolvedValue(undefined)
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({
        session: pendingSession,
        isWaitingForApproval: true,
        checkStatus,
        openSmartCa,
      })
    )

    const renderer = renderSheet()
    const content = textContent(renderer)
    expect(content).toContain('contract-1-r1')
    expect(content).toContain('Tôi đã ký – Kiểm tra kết quả')

    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Mở VNPT SmartCA' })
        .props.onPress()
    )
    act(() =>
      renderer.root
        .findByProps({
          accessibilityLabel: 'Tôi đã ký – Kiểm tra kết quả',
        })
        .props.onPress()
    )
    expect(openSmartCa).toHaveBeenCalledTimes(1)
    expect(checkStatus).toHaveBeenCalledTimes(1)
  })

  it('shows verifying and app-unavailable guidance without exposing provider text', () => {
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({
        session: pendingSession,
        isWaitingForApproval: true,
        verifying: true,
        nativeResult: { kind: 'unavailable', reason: 'not_installed' },
      })
    )

    const content = textContent(renderSheet())
    expect(content).toContain('Đang xác minh chữ ký')
    expect(content).toContain('cài ứng dụng VNPT SmartCA')
    expect(content).not.toContain('provider message')
  })

  it('renders loading, empty, and error states', () => {
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({
        certificates: [],
        loadingCertificates: false,
        error: 'Không tải được chứng thư.',
      })
    )

    const content = textContent(renderSheet())
    expect(content).toContain('Không có chứng thư SmartCA hợp lệ')
    expect(content).toContain('Không tải được chứng thư.')
    expect(content).toContain('Tải lại chứng thư')
  })

  it('allows retry after a terminal rejection', () => {
    const submit = vi.fn().mockResolvedValue(undefined)
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({
        session: { ...pendingSession, status: 'rejected' },
        submit,
      })
    )

    const renderer = renderSheet()
    expect(textContent(renderer)).toContain('Bạn đã từ chối')
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Thử ký lại' })
        .props.onPress()
    )
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('reports a rejected approval to the sheet around it', () => {
    const onFailed = vi.fn()
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({ session: { ...pendingSession, status: 'rejected' } })
    )
    renderSheet(onFailed)
    expect(onFailed).toHaveBeenCalledWith(expect.stringContaining('từ chối'))
  })

  it('does not report a failure while the approval is pending', () => {
    const onFailed = vi.fn()
    useSmartCaSigningMock.mockReturnValue(
      createSigningState({
        session: pendingSession,
        isWaitingForApproval: true,
      })
    )
    renderSheet(onFailed)
    expect(onFailed).not.toHaveBeenCalled()
  })
})
