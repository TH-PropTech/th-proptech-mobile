import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useVietnamLocations } from '../lib/use-vietnam-locations'
import { KycStep2 } from './kyc-step2'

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
vi.mock('@/shared/ui/button', () => ({ Button: 'Button' }))
vi.mock('@/shared/ui/choice-chip', () => ({ ChoiceChip: 'ChoiceChip' }))
vi.mock('../lib/use-vietnam-locations', () => ({
  useVietnamLocations: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

type Props = Parameters<typeof KycStep2>[0]
type Form = Props['form']

const VALID: Form = {
  fullName: 'TỐNG PHAN KIM THẠCH',
  cccdNumber: '054204004683',
  dob: '22/10/2004',
  address: '12 Lê Lợi, Thành phố Hồ Chí Minh',
  gender: 'Nam',
  nationality: 'Việt Nam',
  placeOfOrigin: '',
  issueDate: '',
  placeOfIssue: '',
}

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(child => textOf(child)).join(' ')
}

function renderStep(form: Form) {
  const handleConfirmKycAndSubmit = vi.fn()
  const props: Props = {
    form,
    setForm: vi.fn(),
    setCurrentStep: vi.fn(),
    handleConfirmKycAndSubmit,
  }
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(KycStep2, props))
  })
  if (!renderer) throw new Error('render failed')
  const submit = renderer.root
    .findAllByType('Button' as never)
    .find(button => textOf(button).includes('Xác nhận'))
  if (!submit) throw new Error('No submit button')
  return { renderer, submit, handleConfirmKycAndSubmit }
}

describe('KycStep2 form (mobile)', () => {
  beforeEach(() => {
    vi.mocked(useVietnamLocations).mockReturnValue({
      provinces: [{ name: 'Thành phố Hồ Chí Minh', code: 79 }],
      wards: [],
      isLoadingProvinces: false,
      isLoadingWards: false,
    })
  })

  it('blocks the submit and names what is missing when the form is incomplete', () => {
    const { renderer, submit, handleConfirmKycAndSubmit } = renderStep({
      ...VALID,
      dob: '',
      gender: '',
      cccdNumber: '123',
    })

    act(() => submit.props.onPress())

    expect(handleConfirmKycAndSubmit).not.toHaveBeenCalled()
    const text = textOf(renderer.root)
    expect(text).toContain('Vui lòng chọn ngày sinh')
    expect(text).toContain('Vui lòng chọn giới tính')
    expect(text).toContain('9 hoặc 12 chữ số')
    expect(text).toContain('kiểm tra lại các trường')
  })

  it('has no AI preferences panel', () => {
    const { renderer } = renderStep(VALID)

    expect(textOf(renderer.root)).not.toContain('AI Preferences')
    expect(textOf(renderer.root)).not.toContain('Khu vực thuê')
  })

  it('shows no errors before the first attempt', () => {
    const { renderer } = renderStep({ ...VALID, dob: '' })

    expect(textOf(renderer.root)).not.toContain('Vui lòng chọn ngày sinh')
  })

  it('submits when the form is complete', () => {
    const { submit, handleConfirmKycAndSubmit } = renderStep(VALID)

    act(() => submit.props.onPress())

    expect(handleConfirmKycAndSubmit).toHaveBeenCalledOnce()
  })
  it('lists the fields the OCR could not read', () => {
    const { renderer } = renderStep({ ...VALID, dob: '', gender: '' })

    expect(textOf(renderer.root)).toContain('ngày sinh, giới tính')
  })

  it('keeps nationality fixed to Việt Nam whatever the OCR read', () => {
    const { renderer } = renderStep({ ...VALID, nationality: 'ham' })

    const field = renderer.root
      .findAllByType('TextInput' as never)
      .find(input => input.props.accessibilityLabel === 'Quốc tịch')
    expect(field?.props.value).toBe('Việt Nam')
    expect(field?.props.editable).toBe(false)
  })
})
