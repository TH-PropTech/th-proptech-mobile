import { describe, expect, it } from 'vitest'
import { resolveIndexRoute } from './resolve-index-route'

describe('resolveIndexRoute', () => {
  it('stays on the loading screen while the session is still being restored', () => {
    expect(
      resolveIndexRoute({ initializing: true, authenticated: false })
    ).toBeNull()
    expect(
      resolveIndexRoute({ initializing: true, authenticated: true })
    ).toBeNull()
  })

  it('goes straight to the tabs once a restored session is authenticated', () => {
    expect(
      resolveIndexRoute({ initializing: false, authenticated: true })
    ).toBe('/(tabs)')
  })

  it('sends an unauthenticated session to login', () => {
    expect(
      resolveIndexRoute({ initializing: false, authenticated: false })
    ).toBe('/(auth)/login')
  })
})
