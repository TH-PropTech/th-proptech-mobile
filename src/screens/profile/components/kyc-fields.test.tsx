import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useVietnamLocations } from '../lib/use-vietnam-locations'
import { KycAddressField } from './kyc-address-field'
import { KycDateField } from './kyc-date-field'
import { PickerModal } from './kyc-picker-modal'

vi.mock('react-native', () => ({
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'ios' },
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  Modal: 'Modal',
  FlatList: 'FlatList',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('../lib/use-vietnam-locations', () => ({
  useVietnamLocations: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const PROVINCES = [
  { name: 'Thành phố Hồ Chí Minh', code: 79 },
  { name: 'Tỉnh Đắk Lắk', code: 66 },
]

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(child => textOf(child)).join(' ')
}

function render(element: React.ReactElement): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(element)
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

function modalTitled(renderer: ReactTestRenderer, title: string) {
  const modal = renderer.root
    .findAllByType(PickerModal)
    .find(candidate => candidate.props.title === title)
  if (!modal) throw new Error(`No picker "${title}"`)
  return modal.props as React.ComponentProps<typeof PickerModal>
}

describe('KycDateField', () => {
  const props = { label: 'Ngày sinh', minYear: 1900, maxYear: 2026 }

  it('prefills day, month and year from the OCR value', () => {
    const text = textOf(
      render(
        createElement(KycDateField, {
          ...props,
          value: '22/10/2004',
          onChange: vi.fn(),
        })
      ).root
    )

    expect(text).toContain('22')
    expect(text).toContain('Tháng 10')
    expect(text).toContain('2004')
  })

  it('shows placeholders and reports nothing until every part is chosen', () => {
    const onChange = vi.fn()
    const renderer = render(
      createElement(KycDateField, { ...props, value: '', onChange })
    )
    expect(textOf(renderer.root)).toContain('Ngày')

    act(() => modalTitled(renderer, 'Chọn năm').onSelect('1999'))
    expect(onChange).toHaveBeenLastCalledWith('')
  })

  it('reports a complete date once the last part is picked', () => {
    const onChange = vi.fn()
    const renderer = render(
      createElement(KycDateField, { ...props, value: '', onChange })
    )

    act(() => modalTitled(renderer, 'Chọn năm').onSelect('1999'))
    act(() => modalTitled(renderer, 'Chọn tháng').onSelect('3'))
    act(() => modalTitled(renderer, 'Chọn ngày').onSelect('5'))

    expect(onChange).toHaveBeenLastCalledWith('05/03/1999')
  })

  it('clamps the day when the month gets shorter', () => {
    const onChange = vi.fn()
    const renderer = render(
      createElement(KycDateField, { ...props, value: '31/01/2003', onChange })
    )

    act(() => modalTitled(renderer, 'Chọn tháng').onSelect('2'))

    expect(onChange).toHaveBeenLastCalledWith('28/02/2003')
  })

  it('lists only the months days and years that exist', () => {
    const renderer = render(
      createElement(KycDateField, {
        ...props,
        value: '10/02/2004',
        onChange: vi.fn(),
      })
    )

    expect(modalTitled(renderer, 'Chọn ngày').options).toHaveLength(29)
    const years = modalTitled(renderer, 'Chọn năm').options
    expect(years[0]?.value).toBe('2026')
    expect(years[years.length - 1]?.value).toBe('1900')
  })

  it('shows the validation message', () => {
    const text = textOf(
      render(
        createElement(KycDateField, {
          ...props,
          value: '',
          onChange: vi.fn(),
          error: 'Vui lòng chọn ngày sinh',
        })
      ).root
    )

    expect(text).toContain('Vui lòng chọn ngày sinh')
  })
})

describe('KycAddressField', () => {
  beforeEach(() => {
    vi.mocked(useVietnamLocations).mockReturnValue({
      provinces: PROVINCES,
      wards: [],
      isLoadingProvinces: false,
      isLoadingWards: false,
    })
  })

  it('splits an OCR address into the province and the detail line', () => {
    const renderer = render(
      createElement(KycAddressField, {
        label: 'Nơi thường trú',
        value: '12 Lê Lợi, Thành phố Hồ Chí Minh',
        onChange: vi.fn(),
      })
    )

    expect(textOf(renderer.root)).toContain('Thành phố Hồ Chí Minh')
    const detail = renderer.root.findByProps({
      accessibilityLabel: 'Nơi thường trú: địa chỉ chi tiết',
    })
    expect(detail.props.value).toBe('12 Lê Lợi')
  })

  it('re-joins the detail and the chosen province', () => {
    const onChange = vi.fn()
    const renderer = render(
      createElement(KycAddressField, {
        label: 'Nơi thường trú',
        value: '12 Lê Lợi',
        onChange,
      })
    )

    act(() => {
      const picker = renderer.root
        .findAllByType(PickerModal)
        .find(candidate => candidate.props.title === 'Chọn Tỉnh/Thành phố')
      picker?.props.onSelect('66')
    })

    expect(onChange).toHaveBeenLastCalledWith('12 Lê Lợi, Tỉnh Đắk Lắk')
  })

  it('keeps an old-province address as detail and asks to pick the current one', () => {
    const renderer = render(
      createElement(KycAddressField, {
        label: 'Quê quán',
        value: 'Hòa An, Phú Hòa, Phú Yên',
        onChange: vi.fn(),
      })
    )

    expect(textOf(renderer.root)).toContain('Chọn Tỉnh/Thành phố hiện hành')
  })

  it('falls back to one free-text line when the province list cannot load', () => {
    vi.mocked(useVietnamLocations).mockReturnValue({
      provinces: [],
      wards: [],
      isLoadingProvinces: false,
      isLoadingWards: false,
    })
    const onChange = vi.fn()
    const renderer = render(
      createElement(KycAddressField, {
        label: 'Nơi thường trú',
        value: '12 Lê Lợi',
        onChange,
      })
    )

    expect(renderer.root.findAllByType(PickerModal)).toHaveLength(0)
    act(() =>
      renderer.root
        .findByProps({ accessibilityLabel: 'Nơi thường trú' })
        .props.onChangeText('99 Hai Bà Trưng')
    )
    expect(onChange).toHaveBeenCalledWith('99 Hai Bà Trưng')
  })
})
