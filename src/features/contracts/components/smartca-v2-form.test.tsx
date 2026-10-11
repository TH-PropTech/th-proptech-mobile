import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SmartCaV2Form } from './smartca-v2-form'

const { signMobileSmartCaV2 } = vi.hoisted(() => ({
  signMobileSmartCaV2: vi.fn(),
}))

vi.mock('../api/contracts-api', () => ({ signMobileSmartCaV2 }))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function render(onSigned = vi.fn()): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(SmartCaV2Form, { contractId: 'c1', onSigned })
    )
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

function input(renderer: ReactTestRenderer, label: string) {
  return renderer.root.findByProps({ accessibilityLabel: label })
}

describe('SmartCaV2Form', () => {
  beforeEach(() => vi.clearAllMocks())

  it('masks the password and keeps submit disabled until both fields are filled', () => {
    const renderer = render()

    expect(input(renderer, 'Mật khẩu SmartCA').props.secureTextEntry).toBe(true)
    const submit = renderer.root.findByProps({
      accessibilityLabel: 'Ký bằng SmartCA (mật khẩu + OTP)',
    })
    expect(submit.props.disabled).toBe(true)
  })

  it('submits the credentials once and clears them afterwards', async () => {
    signMobileSmartCaV2.mockResolvedValue({ status: 'signed' })
    const onSigned = vi.fn()
    const renderer = render(onSigned)

    act(() => {
      input(renderer, 'Mật khẩu SmartCA').props.onChangeText('pw-secret')
      input(renderer, 'OTP SmartCA').props.onChangeText('123456')
    })
    await act(async () => {
      renderer.root
        .findByProps({ accessibilityLabel: 'Ký bằng SmartCA (mật khẩu + OTP)' })
        .props.onPress()
    })

    expect(signMobileSmartCaV2).toHaveBeenCalledWith('c1', {
      smartCaPassword: 'pw-secret',
      smartCaOtp: '123456',
    })
    expect(onSigned).toHaveBeenCalled()
    expect(input(renderer, 'Mật khẩu SmartCA').props.value).toBe('')
    expect(input(renderer, 'OTP SmartCA').props.value).toBe('')
  })

  it('shows a generic error without echoing credentials and clears them', async () => {
    signMobileSmartCaV2.mockRejectedValue(
      new Error('SMARTCA_CREDENTIAL_REJECTED')
    )
    const renderer = render()

    act(() => {
      input(renderer, 'Mật khẩu SmartCA').props.onChangeText('pw-secret')
      input(renderer, 'OTP SmartCA').props.onChangeText('123456')
    })
    await act(async () => {
      renderer.root
        .findByProps({ accessibilityLabel: 'Ký bằng SmartCA (mật khẩu + OTP)' })
        .props.onPress()
    })

    const text = renderer.root
      .findAll(node => (node.type as unknown) === 'Text')
      .flatMap(node => node.children)
      .join(' ')
    expect(text).toContain('Không ký được bằng SmartCA')
    expect(text).not.toContain('pw-secret')
    expect(input(renderer, 'Mật khẩu SmartCA').props.value).toBe('')
  })
})
