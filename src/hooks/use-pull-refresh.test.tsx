import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { usePullRefresh } from './use-pull-refresh'

vi.mock('react-native', () => ({ RefreshControl: 'RefreshControl' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: { primary: '#9F3F2A' },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function mount(load: () => Promise<unknown>): {
  control: () => ReturnType<typeof usePullRefresh>
} {
  let latest: ReturnType<typeof usePullRefresh> | undefined
  function Harness(): null {
    latest = usePullRefresh(load)
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return {
    control: () => {
      if (!latest) throw new Error('hook not mounted')
      return latest
    },
  }
}

describe('usePullRefresh', () => {
  it('spins until the load settles', async () => {
    let finish: () => void = () => undefined
    const load = vi.fn(
      () =>
        new Promise<void>(resolve => {
          finish = resolve
        })
    )
    const { control } = mount(load)
    expect(control().props.refreshing).toBe(false)

    await act(async () => control().props.onRefresh?.())
    expect(load).toHaveBeenCalledOnce()
    expect(control().props.refreshing).toBe(true)

    await act(async () => finish())
    expect(control().props.refreshing).toBe(false)
  })

  it('stops spinning when the load fails', async () => {
    const { control } = mount(() => Promise.reject(new Error('offline')))

    await act(async () => control().props.onRefresh?.())

    expect(control().props.refreshing).toBe(false)
  })
})
