import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { KycStep1 } from './kyc-step1'

vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Image: 'Image',
  Pressable: 'Pressable',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/ui/button', () => ({ Button: 'Button' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

type Props = Parameters<typeof KycStep1>[0]

function render(overrides: Partial<Props> = {}): {
  renderer: ReactTestRenderer
  props: Props
} {
  const props: Props = {
    frontPreview: '',
    backPreview: '',
    pickCard: vi.fn(),
    handleExtractOcr: vi.fn(),
    maintenanceMode: false,
    ...overrides,
  }
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(KycStep1, props))
  })
  if (!renderer) throw new Error('render failed')
  return { renderer, props }
}

function buttons(
  renderer: ReactTestRenderer,
  label: string
): ReactTestInstance[] {
  return renderer.root.findAll(
    node =>
      (node.type as unknown) === 'Pressable' &&
      node.props.accessibilityLabel === label
  )
}

describe('KycStep1', () => {
  it('offers both the camera and the gallery on each side of the card', () => {
    const { renderer, props } = render()

    const camera = buttons(renderer, 'Chụp ảnh')
    const library = buttons(renderer, 'Chọn ảnh')
    expect(camera).toHaveLength(2)
    expect(library).toHaveLength(2)

    act(() => camera[0]?.props.onPress())
    act(() => library[0]?.props.onPress())
    act(() => camera[1]?.props.onPress())
    act(() => library[1]?.props.onPress())
    expect(props.pickCard).toHaveBeenNthCalledWith(1, 1, 'camera')
    expect(props.pickCard).toHaveBeenNthCalledWith(2, 1, 'library')
    expect(props.pickCard).toHaveBeenNthCalledWith(3, 2, 'camera')
    expect(props.pickCard).toHaveBeenNthCalledWith(4, 2, 'library')
  })

  it('locks every picker in maintenance mode', () => {
    const { renderer } = render({ maintenanceMode: true })

    for (const label of ['Chụp ảnh', 'Chọn ảnh']) {
      for (const button of buttons(renderer, label)) {
        expect(button.props.disabled).toBe(true)
      }
    }
  })
})
