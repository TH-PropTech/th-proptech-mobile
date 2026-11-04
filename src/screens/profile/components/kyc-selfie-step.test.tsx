import * as React from 'react'
import type { CameraView } from 'expo-camera'
import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { KycSelfieStep } from './kyc-selfie-step'

vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Image: 'Image',
  Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-camera', () => ({ CameraView: 'CameraView' }))
vi.mock('@/shared/ui/button', () => ({ Button: 'Button' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

type Props = Parameters<typeof KycSelfieStep>[0]

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

function render(overrides: Partial<Props> = {}): {
  renderer: ReactTestRenderer
  props: Props
} {
  const props: Props = {
    selfiePreview: '',
    isVerifying: false,
    isCheckingPose: false,
    isCameraActive: false,
    cameraRef: React.createRef<CameraView>(),
    poseStep: 0,
    faceError: '',
    maintenanceMode: false,
    startCamera: vi.fn(),
    capture: vi.fn(),
    retake: vi.fn(),
    verify: vi.fn(),
    onBack: vi.fn(),
    ...overrides,
  }
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(KycSelfieStep, props))
  })
  if (!renderer) throw new Error('render failed')
  return { renderer, props }
}

function buttonLabelled(
  renderer: ReactTestRenderer,
  label: string
): ReactTestInstance {
  const match = renderer.root
    .findAllByType('Button' as never)
    .find(button => textOf(button).trim() === label)
  if (!match) throw new Error(`No button "${label}"`)
  return match
}

describe('KycSelfieStep', () => {
  it('starts empty: camera offered, verify disabled, consent shown', () => {
    const { renderer, props } = render()

    expect(textOf(renderer.root)).toContain('Mở camera')
    expect(textOf(renderer.root)).toContain('lưu mã hóa')
    expect(buttonLabelled(renderer, 'Xác thực khuôn mặt').props.disabled).toBe(
      true
    )
    const camera = renderer.root.findByType('Pressable' as never)
    act(() => camera.props.onPress())
    expect(props.startCamera).toHaveBeenCalledOnce()
    expect(props.capture).not.toHaveBeenCalled()
  })

  it('shows the live camera with the current direction and captures from it', () => {
    const { renderer, props } = render({ isCameraActive: true, poseStep: 1 })

    expect(renderer.root.findAllByType('CameraView' as never)).toHaveLength(1)
    expect(textOf(renderer.root)).toContain('Quay mặt sang trái')
    expect(textOf(renderer.root)).toMatch(/Bước\s+2\s*\/\s*4/)
    expect(buttonLabelled(renderer, 'Xác thực khuôn mặt').props.disabled).toBe(
      true
    )
    act(() => renderer.root.findByType('Pressable' as never).props.onPress())
    expect(props.capture).toHaveBeenCalledOnce()
  })

  it('with a selfie: verify enabled, retake offered, error shown', () => {
    const { renderer, props } = render({
      selfiePreview: 'file://selfie.jpg',
      faceError: 'Khuôn mặt không khớp với ảnh trên CCCD.',
    })

    expect(textOf(renderer.root)).toContain('không khớp')
    expect(textOf(renderer.root)).toContain('Chụp lại')
    const verify = buttonLabelled(renderer, 'Xác thực khuôn mặt')
    expect(verify.props.disabled).toBe(false)
    act(() => verify.props.onPress())
    expect(props.verify).toHaveBeenCalledOnce()
    act(() => renderer.root.findByType('Pressable' as never).props.onPress())
    expect(props.retake).toHaveBeenCalledOnce()
  })

  it('locks the controls in maintenance mode', () => {
    const { renderer } = render({
      selfiePreview: 'file://selfie.jpg',
      maintenanceMode: true,
    })

    expect(textOf(renderer.root)).toContain('tạm bảo trì')
    expect(buttonLabelled(renderer, 'Xác thực khuôn mặt').props.disabled).toBe(
      true
    )
  })

  it('shows progress instead of actions while verifying', () => {
    const { renderer } = render({
      selfiePreview: 'file://selfie.jpg',
      isVerifying: true,
    })

    expect(textOf(renderer.root)).toContain('Đang đối chiếu')
    expect(renderer.root.findAllByType('Button' as never)).toHaveLength(0)
  })
})
