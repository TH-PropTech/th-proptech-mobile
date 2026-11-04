import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UseSigningMethodsResult } from './use-signing-methods'
import { NO_RESPONSE_MESSAGE } from '../lib/smartca-v2-error'
import { SigningMethodsSheet } from './signing-methods-sheet'

const { useSigningMethodsMock, testSignMobileContract } = vi.hoisted(() => ({
  useSigningMethodsMock: vi.fn(),
  testSignMobileContract: vi.fn(),
}))

vi.mock('./use-signing-methods', () => ({
  useSigningMethods: useSigningMethodsMock,
  MOBILE_UNSUPPORTED_METHODS: ['biometric_smart_otp'],
}))
vi.mock('../api/contracts-api', () => ({ testSignMobileContract }))
vi.mock('./smartca-sign-sheet', () => ({
  SmartCaSignSheet: 'SmartCaSignSheet',
}))
vi.mock('./smartca-v2-sign-sheet', () => ({
  SmartCaV2SignSheet: 'SmartCaV2SignSheet',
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
// dev_sign is hidden outside dev builds; most tests run as if in dev.
;(globalThis as { __DEV__?: boolean }).__DEV__ = true

const METHODS = [
  {
    id: 'smartca_v1' as const,
    label: 'VNPT SmartCA (xác nhận trên app)',
    description: '',
    available: true,
    inputs: [],
  },
  {
    id: 'smartca_v2' as const,
    label: 'VNPT SmartCA (mật khẩu + OTP)',
    description: '',
    available: true,
    inputs: ['smartCaPassword', 'smartCaOtp'],
  },
  {
    id: 'biometric_smart_otp' as const,
    label: 'Sinh trắc học + Smart OTP',
    description: '',
    available: true,
    inputs: [],
  },
  {
    id: 'dev_sign' as const,
    label: 'Ký thử nghiệm (dev)',
    description: '',
    available: true,
    inputs: [],
  },
]

function state(
  overrides: Partial<UseSigningMethodsResult> = {}
): UseSigningMethodsResult {
  return {
    methods: METHODS,
    selected: 'smartca_v1',
    select: vi.fn(),
    loading: false,
    error: null,
    reload: vi.fn(),
    ...overrides,
  }
}

function render(onSigned = vi.fn()): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(SigningMethodsSheet, {
        contractId: 'c1',
        visible: true,
        onClose: vi.fn(),
        onSigned,
      })
    )
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

function texts(renderer: ReactTestRenderer): string {
  return renderer.root
    .findAll(node => (node.type as unknown) === 'Text')
    .flatMap(node => node.children)
    .join(' ')
}

describe('SigningMethodsSheet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the backend methods and shows only the selected panel', () => {
    useSigningMethodsMock.mockReturnValue(state())
    const renderer = render()

    expect(
      renderer.root.findAllByProps({ accessibilityRole: 'radio' })
    ).toHaveLength(4)
    expect(
      renderer.root.findAllByType('SmartCaSignSheet' as never)
    ).toHaveLength(1)
    expect(
      renderer.root.findAllByType('SmartCaV2SignSheet' as never)
    ).toHaveLength(0)
  })

  it('shows the SmartCA v2 sheet when that method is selected', () => {
    useSigningMethodsMock.mockReturnValue(state({ selected: 'smartca_v2' }))
    const renderer = render()

    expect(
      renderer.root.findAllByType('SmartCaV2SignSheet' as never)
    ).toHaveLength(1)
    expect(
      renderer.root.findAllByType('SmartCaSignSheet' as never)
    ).toHaveLength(0)
  })

  it('blocks signing until the consent box is ticked', () => {
    useSigningMethodsMock.mockReturnValue(state())
    const renderer = render()
    const sheet = (): { disabled?: boolean } =>
      renderer.root.findByType('SmartCaSignSheet' as never).props as {
        disabled?: boolean
      }

    expect(sheet().disabled).toBe(true)
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Xác nhận đồng thuận' })
        .props.onPress()
    )
    expect(sheet().disabled).toBe(false)
  })

  it('marks biometric + Smart OTP as web-only and disables it', () => {
    useSigningMethodsMock.mockReturnValue(state())
    const renderer = render()

    expect(texts(renderer)).toContain('Chỉ hỗ trợ trên web.')
    const biometric = renderer.root.findByProps({
      accessibilityLabel: 'Sinh trắc học + Smart OTP',
    })
    expect(biometric.props.disabled).toBe(true)
  })

  it('does not render a dev sign button unless the backend returns it', () => {
    useSigningMethodsMock.mockReturnValue(
      state({ methods: METHODS.slice(0, 2), selected: 'smartca_v1' })
    )
    const renderer = render()

    expect(
      renderer.root.findAllByProps({
        accessibilityLabel: 'Xác nhận ký (chế độ test)',
      })
    ).toHaveLength(0)
  })

  it('signs with dev sign and reports success', async () => {
    testSignMobileContract.mockResolvedValue({})
    useSigningMethodsMock.mockReturnValue(state({ selected: 'dev_sign' }))
    const onSigned = vi.fn()
    const renderer = render(onSigned)

    await act(async () => {
      renderer.root
        .findByProps({ accessibilityLabel: 'Xác nhận ký (chế độ test)' })
        .props.onPress()
    })

    expect(testSignMobileContract).toHaveBeenCalledWith('c1')
    // The signer sees the result first; the contract reloads once they confirm.
    expect(onSigned).not.toHaveBeenCalled()
    expect(texts(renderer)).toContain('Ký hợp đồng thành công')
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Hoàn tất' })
        .props.onPress()
    )
    expect(onSigned).toHaveBeenCalledTimes(1)
  })

  it('shows a success notice when a SmartCA sheet reports a signature', () => {
    useSigningMethodsMock.mockReturnValue(state({ selected: 'smartca_v2' }))
    const onSigned = vi.fn()
    const renderer = render(onSigned)

    act(() =>
      renderer.root.findByType('SmartCaV2SignSheet' as never).props.onSigned()
    )

    expect(texts(renderer)).toContain('Ký hợp đồng thành công')
    expect(onSigned).not.toHaveBeenCalled()
  })

  it('shows the reason on a failure and returns to the form on retry', () => {
    useSigningMethodsMock.mockReturnValue(state({ selected: 'smartca_v2' }))
    const renderer = render()

    act(() =>
      renderer.root
        .findByType('SmartCaV2SignSheet' as never)
        .props.onFailed('Mã OTP không đúng hoặc đã hết hạn.')
    )
    expect(texts(renderer)).toContain('Ký hợp đồng chưa thành công')
    expect(texts(renderer)).toContain('Mã OTP không đúng')
    expect(
      renderer.root.findAllByType('SmartCaV2SignSheet' as never)
    ).toHaveLength(0)

    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Thử ký lại' })
        .props.onPress()
    )
    expect(
      renderer.root.findAllByType('SmartCaV2SignSheet' as never)
    ).toHaveLength(1)
    expect(texts(renderer)).not.toContain('chưa thành công')
  })

  it('says the result is unknown when the request was cut off and reloads on check', () => {
    useSigningMethodsMock.mockReturnValue(state({ selected: 'smartca_v2' }))
    const onSigned = vi.fn()
    const renderer = render(onSigned)

    act(() =>
      renderer.root
        .findByType('SmartCaV2SignSheet' as never)
        .props.onFailed(NO_RESPONSE_MESSAGE)
    )
    expect(texts(renderer)).toContain('Chưa rõ kết quả ký')
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: 'Thử ký lại' })
    ).toHaveLength(0)

    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Kiểm tra lại hợp đồng' })
        .props.onPress()
    )
    expect(onSigned).toHaveBeenCalledTimes(1)
  })

  it('hides dev sign outside dev builds even when the backend offers it', () => {
    ;(globalThis as { __DEV__?: boolean }).__DEV__ = false
    try {
      useSigningMethodsMock.mockReturnValue(state({ selected: 'smartca_v1' }))
      const renderer = render()

      expect(
        renderer.root.findAllByProps({
          accessibilityLabel: 'Ký thử nghiệm (dev)',
        })
      ).toHaveLength(0)
    } finally {
      ;(globalThis as { __DEV__?: boolean }).__DEV__ = true
    }
  })

  it('shows a retryable error when the methods cannot be loaded', () => {
    const reload = vi.fn()
    useSigningMethodsMock.mockReturnValue(
      state({ methods: [], selected: null, error: 'boom', reload })
    )
    const renderer = render()

    expect(texts(renderer)).toContain('boom')
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Tải lại phương thức ký' })
        .props.onPress()
    )
    expect(reload).toHaveBeenCalled()
  })
})
