import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import {
  PropertyCarouselCard,
  type PropertyCardData,
} from './property-carousel-card'

vi.mock('react-native', () => ({
  Image: 'Image',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const sampleCard: PropertyCardData = {
  id: 'apt-1',
  title: 'Vinhomes Smart City - Căn hộ 2PN',
  price: 14_500_000,
  image: 'https://example.com/apt.jpg',
  location: 'Nam Từ Liêm, Hà Nội',
  landlordName: 'Thạch chủ nhà',
}

function renderCard(
  overrides: Partial<Parameters<typeof PropertyCarouselCard>[0]> = {}
): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      createElement(PropertyCarouselCard, {
        card: sampleCard,
        formattedPrice: '14.500.000 đ/tháng',
        onPressDetails: vi.fn(),
        onPressBook: vi.fn(),
        ...overrides,
      })
    )
  })
  return renderer
}

describe('PropertyCarouselCard', () => {
  it('stacks the price above a dedicated two-button action row so Đặt lịch is never clipped', () => {
    const renderer = renderCard()

    const priceNode = renderer.root.find(
      node =>
        (node.type as unknown) === 'Text' &&
        node.props.children === '14.500.000 đ/tháng'
    )
    expect(priceNode.parent?.props.className).not.toContain('flex-row')

    const buttonsRow = renderer.root.find(
      node =>
        (node.type as unknown) === 'View' &&
        typeof node.props.className === 'string' &&
        node.props.className.includes('flex-row gap-2')
    )
    const buttonLabels = buttonsRow
      .findAll(node => (node.type as unknown) === 'Text')
      .map(node => node.props.children)

    expect(buttonLabels).toEqual(['Chi tiết', 'Đặt lịch'])

    const buttonPressables = buttonsRow.findAll(
      node => (node.type as unknown) === 'Pressable'
    )
    expect(buttonPressables).toHaveLength(2)
    for (const pressable of buttonPressables) {
      expect(pressable.props.className).toContain('flex-1')
    }
  })

  it('triggers detail navigation and booking callbacks when pressed', () => {
    const onPressDetails = vi.fn()
    const onPressBook = vi.fn()
    const renderer = renderCard({ onPressDetails, onPressBook })

    const buttonsRow = renderer.root.find(
      node =>
        (node.type as unknown) === 'View' &&
        typeof node.props.className === 'string' &&
        node.props.className.includes('flex-row gap-2')
    )
    const [detailButton, bookButton] = buttonsRow.findAll(
      node => (node.type as unknown) === 'Pressable'
    )

    act(() => {
      detailButton?.props.onPress()
      bookButton?.props.onPress()
    })

    expect(onPressDetails).toHaveBeenCalledTimes(1)
    expect(onPressBook).toHaveBeenCalledTimes(1)
  })
})
