import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePushRegistration } from './use-push-registration'

const mocks = vi.hoisted(() => ({
  register: vi.fn(),
  unregister: vi.fn(),
  push: vi.fn(),
  setNotificationHandler: vi.fn(),
  addReceived: vi.fn(),
  addResponse: vi.fn(),
  removeReceived: vi.fn(),
  removeResponse: vi.fn(),
  getLastResponse: vi.fn(),
  clearLastResponse: vi.fn(),
}))

vi.mock('./push-registration', () => ({
  registerForPushNotifications: mocks.register,
  unregisterFromPushNotifications: mocks.unregister,
}))

vi.mock('expo-router', () => ({ router: { push: mocks.push } }))

vi.mock('expo-notifications', () => ({
  setNotificationHandler: mocks.setNotificationHandler,
  addNotificationReceivedListener: mocks.addReceived,
  addNotificationResponseReceivedListener: mocks.addResponse,
  getLastNotificationResponseAsync: mocks.getLastResponse,
  clearLastNotificationResponse: mocks.clearLastResponse,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

interface HookProps {
  authenticated: boolean
  onReceived: () => void
}

interface Mounted {
  hook: () => ReturnType<typeof usePushRegistration>
  update: (props: Partial<HookProps>) => void
  unmount: () => void
}

let onReceived: () => void = () => undefined
let onResponse: () => void = () => undefined

function mount(initial: Partial<HookProps> = {}): Mounted {
  let props: HookProps = {
    authenticated: true,
    onReceived: vi.fn(),
    ...initial,
  }
  let current: ReturnType<typeof usePushRegistration> | undefined
  function Harness(p: HookProps): null {
    current = usePushRegistration(p)
    return null
  }
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(Harness, props))
  })
  return {
    hook: () => {
      if (!current) throw new Error('hook chưa được render')
      return current
    },
    update: next => {
      props = { ...props, ...next }
      act(() => renderer?.update(createElement(Harness, props)))
    },
    unmount: () => act(() => renderer?.unmount()),
  }
}

const flush = (): Promise<void> => act(async () => Promise.resolve())

describe('usePushRegistration', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    Object.values(mocks).forEach(mock => mock.mockReset())
    mocks.register.mockResolvedValue({
      status: 'registered',
      token: 'ExponentPushToken[abc]',
    })
    mocks.unregister.mockResolvedValue(undefined)
    mocks.getLastResponse.mockResolvedValue(null)
    mocks.addReceived.mockImplementation((listener: () => void) => {
      onReceived = listener
      return { remove: mocks.removeReceived }
    })
    mocks.addResponse.mockImplementation((listener: () => void) => {
      onResponse = listener
      return { remove: mocks.removeResponse }
    })
  })

  it('chưa đăng nhập: không xin quyền, không đăng ký, không nghe push', async () => {
    mount({ authenticated: false })
    await flush()

    expect(mocks.register).not.toHaveBeenCalled()
    expect(mocks.addResponse).not.toHaveBeenCalled()
  })

  it('đăng nhập: đăng ký token đúng một lần dù render lại', async () => {
    const view = mount()
    view.update({ authenticated: true })
    await flush()

    expect(mocks.register).toHaveBeenCalledTimes(1)
  })

  it('đăng nhập sau khi mở app: bắt đầu đăng ký khi authenticated chuyển thành true', async () => {
    const view = mount({ authenticated: false })
    await flush()
    expect(mocks.register).not.toHaveBeenCalled()

    view.update({ authenticated: true })
    await flush()

    expect(mocks.register).toHaveBeenCalledTimes(1)
  })

  it('đặt chế độ hiện thông báo khi app đang mở', async () => {
    mount()
    await flush()

    const handler = mocks.setNotificationHandler.mock.calls[0]?.[0] as {
      handleNotification: () => Promise<Record<string, boolean>>
    }
    await expect(handler.handleNotification()).resolves.toEqual(
      expect.objectContaining({ shouldShowBanner: true, shouldShowList: true })
    )
  })

  it('nhận push khi app đang mở: gọi onReceived mới nhất để làm mới số chưa đọc', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const view = mount({ onReceived: first })
    await flush()
    view.update({ onReceived: second })

    act(() => onReceived())

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('bấm vào push: mở màn thông báo', async () => {
    mount()
    await flush()

    act(() => onResponse())

    expect(mocks.push).toHaveBeenCalledWith('/notifications')
  })

  it('mở app từ push khi app đã tắt: điều hướng một lần rồi xóa phản hồi', async () => {
    mocks.getLastResponse.mockResolvedValue({ notification: {} })

    mount()
    await flush()

    expect(mocks.push).toHaveBeenCalledTimes(1)
    expect(mocks.push).toHaveBeenCalledWith('/notifications')
    expect(mocks.clearLastResponse).toHaveBeenCalledTimes(1)
  })

  it('không có push nào lúc mở app: không điều hướng', async () => {
    mount()
    await flush()

    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('rời đi: gỡ listener', async () => {
    const view = mount()
    await flush()

    view.unmount()

    expect(mocks.removeReceived).toHaveBeenCalledTimes(1)
    expect(mocks.removeResponse).toHaveBeenCalledTimes(1)
  })

  it('unregister hủy đúng token đã đăng ký rồi quên token', async () => {
    const view = mount()
    await flush()

    await act(async () => view.hook().unregister())
    await act(async () => view.hook().unregister())

    expect(mocks.unregister).toHaveBeenNthCalledWith(
      1,
      'ExponentPushToken[abc]'
    )
    expect(mocks.unregister).toHaveBeenNthCalledWith(2, null)
  })

  it('unregister khi bị từ chối quyền: truyền null', async () => {
    mocks.register.mockResolvedValue({ status: 'denied' })
    const view = mount()
    await flush()

    await act(async () => view.hook().unregister())

    expect(mocks.unregister).toHaveBeenCalledWith(null)
  })

  it('lỗi bất ngờ khi đăng ký chỉ ghi log, không làm hỏng app', async () => {
    mocks.register.mockRejectedValue(new Error('boom'))

    mount()
    await flush()

    expect(console.warn).toHaveBeenCalledWith(
      'Push registration failed:',
      expect.any(Error)
    )
  })

  it('đọc phản hồi cuối thất bại chỉ ghi log', async () => {
    mocks.getLastResponse.mockRejectedValue(new Error('boom'))

    mount()
    await flush()

    expect(console.warn).toHaveBeenCalled()
    expect(mocks.push).not.toHaveBeenCalled()
  })
})
