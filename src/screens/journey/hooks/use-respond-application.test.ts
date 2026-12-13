import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { Alert } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { respondRentalApplicationMobile } from '@/features/rental-application/api/rental-application-api'
import {
  useRespondApplication,
  type UseRespondApplicationResult,
} from './use-respond-application'

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
}))
vi.mock('@/features/rental-application/api/rental-application-api', () => ({
  respondRentalApplicationMobile: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function mountHook(onSuccess?: () => Promise<void> | void): {
  current: () => UseRespondApplicationResult
} {
  let latest!: UseRespondApplicationResult
  function Harness(): null {
    latest = useRespondApplication(onSuccess ? { onSuccess } : undefined)
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return { current: () => latest }
}

describe('useRespondApplication', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('validates that reason is non-empty before showing confirmation', () => {
    const hook = mountHook()

    act(() => {
      hook.current().respond('app-1', 'rejected', '   ')
    })

    expect(Alert.alert).toHaveBeenCalledWith(
      'Lưu ý',
      'Vui lòng nhập lý do trước khi xác nhận.'
    )
    expect(respondRentalApplicationMobile).not.toHaveBeenCalled()
  })

  it('asks for confirmation via Alert.alert and calls API + onSuccess when confirmed', async () => {
    const onSuccess = vi.fn(async () => undefined)
    vi.mocked(respondRentalApplicationMobile).mockResolvedValue({} as never)
    const hook = mountHook(onSuccess)

    act(() => {
      hook.current().respond('app-1', 'accepted', 'Đủ điều kiện thuê')
    })

    expect(Alert.alert).toHaveBeenCalledTimes(1)
    const [title, , buttons] = vi.mocked(Alert.alert).mock.calls[0] ?? []
    expect(title).toBe('Xác nhận chấp nhận')
    const confirmBtn = Array.isArray(buttons) ? buttons[1] : undefined
    expect(confirmBtn?.text).toBe('Chấp nhận')

    await act(async () => {
      confirmBtn?.onPress?.()
    })

    expect(respondRentalApplicationMobile).toHaveBeenCalledWith(
      'app-1',
      'accepted',
      'Đủ điều kiện thuê'
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(hook.current().savingAppId).toBeNull()
  })

  it('alerts an error message when API fails', async () => {
    vi.mocked(respondRentalApplicationMobile).mockRejectedValue(
      new Error('Lỗi máy chủ')
    )
    const hook = mountHook()

    act(() => {
      hook.current().respond('app-1', 'rejected', 'Không phù hợp')
    })

    const [, , buttons] = vi.mocked(Alert.alert).mock.calls[0] ?? []
    const confirmBtn = Array.isArray(buttons) ? buttons[1] : undefined

    await act(async () => {
      confirmBtn?.onPress?.()
    })

    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Không thể cập nhật',
      'Lỗi máy chủ'
    )
    expect(hook.current().savingAppId).toBeNull()
  })
})
