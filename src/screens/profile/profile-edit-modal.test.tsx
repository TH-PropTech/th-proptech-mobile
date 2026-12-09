import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, apiClient } from '@/shared/api/api-client'
import {
  ProfileEditModal,
  buildPayload,
  isValidVietnamPhone,
  readServerFieldErrors,
  validateProfile,
} from './profile-edit-modal'

vi.mock('react-native', () => ({
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'ios' },
  Text: 'Text',
  View: 'View',
  Modal: 'Modal',
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: vi.fn() },
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/api/api-client', () => {
  class ApiClientError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: unknown
    ) {
      super(message)
    }
  }
  return { ApiClientError, apiClient: { patch: vi.fn() } }
})
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const patch = apiClient.patch as unknown as ReturnType<typeof vi.fn>

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

function badRequest(details: unknown, message = 'lỗi'): ApiClientError {
  return new ApiClientError(message, 400, {
    code: 'HTTP_400',
    message,
    details,
  })
}

function setup(initialFullName = 'Ngô Nhựt Huy', initialPhone = '0912345678') {
  const onClose = vi.fn()
  const onSaved = vi.fn()
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(ProfileEditModal, {
        visible: true,
        email: 'huy@example.com',
        initialFullName,
        initialPhone,
        onClose,
        onSaved,
      })
    )
  })
  if (!renderer) throw new Error('render failed')
  const root = renderer.root
  const input = (label: string): ReactTestInstance =>
    root.findByProps({ accessibilityLabel: label })
  const typeInto = (label: string, value: string): void => {
    act(() => {
      input(label).props.onChangeText(value)
    })
  }
  const save = async (): Promise<void> => {
    const btn = root.findAll(
      n => String(n.type) === 'Pressable' && textOf(n).includes('Lưu thay đổi')
    )[0]
    await act(async () => {
      await btn?.props.onPress()
    })
  }
  return { root, onClose, onSaved, typeInto, save }
}

const NAME = 'Họ và tên hiển thị'
const PHONE = 'Số điện thoại'

describe('profile validation helpers', () => {
  it('validates Vietnamese phone numbers', () => {
    for (const ok of ['0901234567', '0398765432', '+84901234567', '']) {
      expect(isValidVietnamPhone(ok)).toBe(true)
    }
    for (const bad of ['123', '0123456789', '0281234567', 'abcd123456']) {
      expect(isValidVietnamPhone(bad)).toBe(false)
    }
  })

  it.each([
    ['', true],
    ['   ', true],
    ['a', true],
    ['a'.repeat(101), true],
    ['ab', false],
    ['a'.repeat(100), false],
    ['  Ngô Nhựt Huy  ', false],
  ])('fullName %j invalid=%s', (name, invalid) => {
    expect(Boolean(validateProfile(name, '', false).fullName)).toBe(invalid)
  })

  it('rejects clearing an existing phone but allows empty when none existed', () => {
    expect(validateProfile('Huy', '  ', true).phone).toBe(
      'Không thể để trống số điện thoại'
    )
    expect(validateProfile('Huy', '', false).phone).toBeUndefined()
  })

  it('rejects malformed phone', () => {
    expect(validateProfile('Huy', '12345', false).phone).toBe(
      'Số điện thoại không đúng định dạng Việt Nam'
    )
  })

  it('buildPayload only includes changed fields and trims', () => {
    expect(
      buildPayload(' Huy Ngô ', '0912345678', 'Huy Ngô', '0912345678')
    ).toEqual({})
    expect(
      buildPayload('Huy Ngô', ' 0987654321 ', 'Huy Ngô', '0912345678')
    ).toEqual({ phone: '0987654321' })
    expect(buildPayload('Abc', '', 'Huy Ngô', '')).toEqual({ fullName: 'Abc' })
  })

  it('readServerFieldErrors maps known fields only on 400', () => {
    expect(
      readServerFieldErrors(
        badRequest({
          errors: [
            { field: 'phone', message: 'p' },
            { field: 'email', message: 'e' },
            { field: 'fullName', message: 'n' },
          ],
        })
      )
    ).toEqual({ phone: 'p', fullName: 'n' })
    expect(readServerFieldErrors(badRequest(undefined))).toEqual({})
    expect(readServerFieldErrors(new ApiClientError('x', 500, null))).toEqual(
      {}
    )
    expect(readServerFieldErrors(new Error('net'))).toEqual({})
  })
})

describe('ProfileEditModal', () => {
  beforeEach(() => {
    patch.mockReset()
  })

  it('shows the readonly email and the contract-name note', () => {
    const text = textOf(setup().root)
    expect(text).toContain('huy@example.com')
    expect(text).toContain('Họ tên trên hợp đồng lấy theo CCCD đã xác minh.')
  })

  it('blocks an invalid name without calling the API', async () => {
    const { root, typeInto, save } = setup()
    typeInto(NAME, 'a')
    await save()
    expect(textOf(root)).toContain('từ 2 đến 100 ký tự')
    expect(patch).not.toHaveBeenCalled()
  })

  it('blocks clearing an existing phone', async () => {
    const { root, typeInto, save } = setup()
    typeInto(PHONE, '')
    await save()
    expect(textOf(root)).toContain('Không thể để trống số điện thoại')
    expect(patch).not.toHaveBeenCalled()
  })

  it('closes without calling the API when nothing changed', async () => {
    const { onClose, save } = setup()
    await save()
    expect(onClose).toHaveBeenCalled()
    expect(patch).not.toHaveBeenCalled()
  })

  it('sends only changed fields and reports the saved profile', async () => {
    patch.mockResolvedValue({})
    const { onSaved, onClose, typeInto, save } = setup()
    typeInto(NAME, '  Huy Ngô  ')
    await save()
    expect(patch).toHaveBeenCalledWith('/users/me', { fullName: 'Huy Ngô' })
    expect(onSaved).toHaveBeenCalledWith({
      fullName: 'Huy Ngô',
      phone: '0912345678',
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('omits phone from the saved profile when the account has none', async () => {
    patch.mockResolvedValue({})
    const { onSaved, typeInto, save } = setup('Huy', '')
    typeInto(NAME, 'Huy Ngô')
    await save()
    expect(onSaved).toHaveBeenCalledWith({ fullName: 'Huy Ngô' })
  })

  it('shows a server field error under the phone input and keeps the form open', async () => {
    patch.mockRejectedValue(
      badRequest({
        errors: [
          {
            field: 'phone',
            message: 'Số điện thoại đã được sử dụng bởi tài khoản khác',
          },
        ],
      })
    )
    const { root, onClose, typeInto, save } = setup()
    typeInto(PHONE, '0987654321')
    await save()
    expect(textOf(root)).toContain(
      'Số điện thoại đã được sử dụng bởi tài khoản khác'
    )
    expect(onClose).not.toHaveBeenCalled()
  })

  it('shows a general error on 500 and keeps the typed data', async () => {
    patch.mockRejectedValue(new ApiClientError('Lỗi máy chủ', 500, null))
    const { root, onClose, typeInto, save } = setup()
    typeInto(NAME, 'Huy Ngô')
    await save()
    expect(textOf(root)).toContain('Lỗi máy chủ')
    expect(onClose).not.toHaveBeenCalled()
    expect(root.findByProps({ accessibilityLabel: NAME }).props.value).toBe(
      'Huy Ngô'
    )
  })

  it('falls back to a generic message for non-Error rejections', async () => {
    patch.mockRejectedValue('boom')
    const { root, typeInto, save } = setup()
    typeInto(NAME, 'Huy Ngô')
    await save()
    expect(textOf(root)).toContain('Không thể cập nhật hồ sơ cá nhân')
  })

  it('clears a field error when the user edits that field', async () => {
    const { root, typeInto, save } = setup()
    typeInto(NAME, '')
    await save()
    expect(textOf(root)).toContain('từ 2 đến 100 ký tự')
    typeInto(NAME, 'Huy')
    expect(textOf(root)).not.toContain('từ 2 đến 100 ký tự')
  })

  it('has 44px touch targets for save, cancel and close', () => {
    const { root } = setup()
    const pressables = root.findAll(n => String(n.type) === 'Pressable')
    expect(pressables.length).toBe(3)
    for (const p of pressables) expect(p.props.className).toContain('min-h-11')
  })
})
