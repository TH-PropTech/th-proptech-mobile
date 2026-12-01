import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  CreateTerminationInput,
  TerminationGround,
} from '../api/termination-api'
import { TerminationWizard } from './termination-wizard'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Modal: 'Modal',
  Platform: {
    OS: 'ios',
    select: vi.fn((x: Record<string, string>) => x?.default ?? ''),
  },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const sampleGrounds: TerminationGround[] = [
  {
    code: 'LNO_172_3_A',
    citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
    description: 'Chủ nhà không sửa nhà',
  },
  {
    code: 'NO_STATED_GROUND',
    citation: 'Không nêu căn cứ',
    description: 'Chế tài phạt cọc và bồi thường',
  },
]

const landlordGrounds: TerminationGround[] = [
  {
    code: 'LNO_172_2_B',
    citation: 'Điểm b khoản 2 Điều 172 Luật Nhà ở 2023',
    description: 'Bên thuê không trả đủ tiền thuê từ 03 tháng trở lên',
  },
]

function getTextContent(node: ReactTestInstance): string {
  if (typeof node.props.children === 'string') return node.props.children
  if (typeof node.props.children === 'number')
    return String(node.props.children)
  if (Array.isArray(node.props.children)) {
    return node.props.children
      .map((c: unknown) => {
        if (typeof c === 'string' || typeof c === 'number') return String(c)
        if (c && typeof c === 'object' && 'props' in c)
          return getTextContent(c as ReactTestInstance)
        return ''
      })
      .join('')
  }
  return ''
}

function findByText(
  root: ReactTestInstance,
  text: string
): ReactTestInstance | undefined {
  return root.findAll(node => {
    if (String(node.type) !== 'Text') return false
    return getTextContent(node).includes(text)
  })[0]
}

function findByLabel(
  root: ReactTestInstance,
  label: string
): ReactTestInstance | undefined {
  return root.findAll(node => node.props.accessibilityLabel === label)[0]
}

describe('TerminationWizard', () => {
  let onSubmit: (input: CreateTerminationInput) => Promise<boolean>
  let onClose: () => void

  beforeEach(() => {
    onSubmit = vi.fn().mockResolvedValue(true) as never
    onClose = vi.fn() as never
  })

  it('renders nothing when visible is false', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(TerminationWizard, {
          visible: false,
          onClose,
          contractId: 'c1',
          grounds: sampleGrounds,
          onSubmit,
        })
      )
    })
    expect(renderer.toJSON()).toBeNull()
  })

  it('steps through agreement flow and submits', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationWizard, {
          visible: true,
          onClose,
          contractId: 'c1',
          grounds: sampleGrounds,
          onSubmit,
        })
      )
    })

    // Step 1: Default agreement is selected. Click Tiếp tục
    const nextBtn1 = findByLabel(renderer.root, 'Tiếp tục')
    expect(nextBtn1).toBeDefined()
    await act(async () => {
      nextBtn1?.props.onPress()
    })

    // Step 2: Try click Tiếp tục without reason -> validation error
    const nextBtn2 = findByLabel(renderer.root, 'Tiếp tục')
    await act(async () => {
      nextBtn2?.props.onPress()
    })
    expect(findByText(renderer.root, 'Vui lòng nhập lý do')).toBeDefined()

    // Enter reason
    const reasonInput = renderer.root.findAll(
      node =>
        String(node.type) === 'TextInput' &&
        node.props.placeholder?.includes('lý do')
    )[0]
    expect(reasonInput).toBeDefined()
    await act(async () => {
      reasonInput?.props.onChangeText('Hai bên thỏa thuận chấm dứt sớm.')
    })

    // Click Tiếp tục -> advances to step 3
    const nextBtn2Fresh = findByLabel(renderer.root, 'Tiếp tục')
    await act(async () => {
      nextBtn2Fresh?.props.onPress()
    })

    expect(findByText(renderer.root, 'Bước 3 / 3')).toBeDefined()
    expect(
      findByText(renderer.root, 'Hai bên thỏa thuận chấm dứt sớm.')
    ).toBeDefined()

    // Consent checkbox
    const consent = findByLabel(
      renderer.root,
      'Xác nhận gửi thông báo chấm dứt'
    )
    expect(consent).toBeDefined()
    await act(async () => {
      consent?.props.onPress()
    })

    // Submit
    const submitBtn = findByLabel(renderer.root, 'Xác nhận và gửi')
    expect(submitBtn).toBeDefined()
    await act(async () => {
      submitBtn?.props.onPress()
    })

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const callArg = vi.mocked(onSubmit).mock.calls[0]?.[0]
    expect(callArg?.mode).toBe('agreement')
    expect(callArg?.groundCode).toBe('MUTUAL')
    expect(callArg?.reason).toBe('Hai bên thỏa thuận chấm dứt sớm.')
    expect(onClose).toHaveBeenCalled()
  })

  describe('ground list by role', () => {
    const openUnilateralStep2 = async (
      grounds: TerminationGround[]
    ): Promise<ReactTestRenderer> => {
      let renderer!: ReactTestRenderer
      await act(async () => {
        renderer = create(
          createElement(TerminationWizard, {
            visible: true,
            onClose,
            contractId: 'c1',
            grounds,
            noticeDays: 30,
            onSubmit,
          })
        )
      })
      await act(async () => {
        findByLabel(
          renderer.root,
          'Thông báo đơn phương chấm dứt'
        )?.props.onPress()
      })
      await act(async () => {
        findByLabel(renderer.root, 'Tiếp tục')?.props.onPress()
      })
      return renderer
    }

    it('does not offer "không nêu căn cứ" to the landlord and points to the agreement', async () => {
      const renderer = await openUnilateralStep2(landlordGrounds)

      expect(
        findByLabel(renderer.root, 'Không nêu căn cứ (tự nguyện đơn phương)')
      ).toBeUndefined()
      expect(
        findByText(
          renderer.root,
          'Chưa có căn cứ theo luật? Hãy gửi đề nghị thỏa thuận chấm dứt để hai bên tự thương lượng.'
        )
      ).toBeDefined()
    })

    it('offers it once to the tenant and hides the hint', async () => {
      const renderer = await openUnilateralStep2(sampleGrounds)

      const radios = renderer.root.findAll(
        node =>
          node.props.accessibilityLabel ===
          'Không nêu căn cứ (tự nguyện đơn phương)'
      )
      expect(radios.length).toBeGreaterThan(0)
      expect(
        renderer.root.findAll(
          node => node.props.accessibilityLabel === 'Không nêu căn cứ'
        )
      ).toHaveLength(0)
      expect(
        findByText(renderer.root, 'Chưa có căn cứ theo luật? Hãy gửi đề nghị')
      ).toBeUndefined()
    })

    it('never lists the mutual ground among the unilateral grounds', async () => {
      const renderer = await openUnilateralStep2([
        {
          code: 'MUTUAL',
          citation: 'Điểm b khoản 2 Điều 171 Luật Nhà ở 2023',
          description: 'Hai bên thỏa thuận chấm dứt hợp đồng',
        },
        ...sampleGrounds,
      ])

      expect(
        findByLabel(renderer.root, 'Điểm b khoản 2 Điều 171 Luật Nhà ở 2023')
      ).toBeUndefined()
    })
  })

  it('enforces 30 days notice for unilateral and shows warning for NO_STATED_GROUND', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationWizard, {
          visible: true,
          onClose,
          contractId: 'c1',
          grounds: sampleGrounds,
          noticeDays: 30,
          onSubmit,
        })
      )
    })

    // Select unilateral
    const unilateralRadio = findByLabel(
      renderer.root,
      'Thông báo đơn phương chấm dứt'
    )
    expect(unilateralRadio).toBeDefined()
    await act(async () => {
      unilateralRadio?.props.onPress()
    })

    // Next to Step 2
    const nextBtn1 = findByLabel(renderer.root, 'Tiếp tục')
    await act(async () => {
      nextBtn1?.props.onPress()
    })

    // Select NO_STATED_GROUND
    const noGroundRadio = findByLabel(
      renderer.root,
      'Không nêu căn cứ (tự nguyện đơn phương)'
    )
    expect(noGroundRadio).toBeDefined()
    await act(async () => {
      noGroundRadio?.props.onPress()
    })

    // Ngày hiệu lực chọn bằng lịch (không còn ô gõ tay), mặc định là ngày sớm nhất hợp lệ.
    const dateButton = renderer.root.findAll(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel?.startsWith('Ngày hiệu lực chấm dứt:')
    )[0]
    expect(dateButton).toBeDefined()

    const reasonInput = renderer.root.findAll(
      node =>
        String(node.type) === 'TextInput' &&
        node.props.placeholder?.includes('lý do')
    )[0]
    await act(async () => {
      reasonInput?.props.onChangeText('Đơn phương nghỉ thuê.')
    })

    // Hint cho biết ngày sớm nhất theo số ngày báo trước.
    expect(
      findByText(renderer.root, 'Báo trước tối thiểu 30 ngày')
    ).toBeDefined()

    const nextBtn2Fresh = findByLabel(renderer.root, 'Tiếp tục')
    await act(async () => {
      nextBtn2Fresh?.props.onPress()
    })

    expect(findByText(renderer.root, 'Bước 3 / 3')).toBeDefined()
    // Verify BLDS 328 & 428 warning is shown for NO_STATED_GROUND
    expect(
      findByText(
        renderer.root,
        'Điều 328 khoản 2 và Điều 428 Bộ luật Dân sự 2015'
      )
    ).toBeDefined()
  })

  it('does not warn about losing a deposit when none was recorded yet', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationWizard, {
          visible: true,
          onClose,
          contractId: 'c1',
          grounds: sampleGrounds,
          noticeDays: 30,
          depositRecorded: false,
          onSubmit,
        })
      )
    })
    await act(async () => {
      findByLabel(
        renderer.root,
        'Thông báo đơn phương chấm dứt'
      )?.props.onPress()
    })
    await act(async () => {
      findByLabel(renderer.root, 'Tiếp tục')?.props.onPress()
    })
    await act(async () => {
      findByLabel(
        renderer.root,
        'Không nêu căn cứ (tự nguyện đơn phương)'
      )?.props.onPress()
    })
    const reasonInput = renderer.root.findAll(
      node =>
        String(node.type) === 'TextInput' &&
        node.props.placeholder?.includes('lý do')
    )[0]
    await act(async () => {
      reasonInput?.props.onChangeText('Đơn phương nghỉ thuê.')
    })
    await act(async () => {
      findByLabel(renderer.root, 'Tiếp tục')?.props.onPress()
    })

    expect(
      findByText(renderer.root, 'chưa có khoản tiền đặt cọc')
    ).toBeDefined()
    expect(
      findByText(renderer.root, 'mất toàn bộ tiền đặt cọc')
    ).toBeUndefined()
  })

  it('starts again from step 1 when it is closed and reopened', async () => {
    const props = {
      onClose: vi.fn(),
      contractId: 'c1',
      grounds: sampleGrounds,
      noticeDays: 30,
      onSubmit: vi.fn(),
    }
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationWizard, { ...props, visible: true })
      )
    })
    await act(async () => {
      findByLabel(renderer.root, 'Tiếp tục')?.props.onPress()
    })
    expect(findByText(renderer.root, 'Bước 2 / 3')).toBeDefined()

    await act(async () => {
      renderer.update(
        createElement(TerminationWizard, { ...props, visible: false })
      )
    })
    await act(async () => {
      renderer.update(
        createElement(TerminationWizard, { ...props, visible: true })
      )
    })

    expect(findByText(renderer.root, 'Bước 1 / 3')).toBeDefined()
  })
})
