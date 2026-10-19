import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClient } from './api-client'

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}))

vi.mock('expo-constants', () => ({ default: { expoConfig: null } }))
vi.mock('react-native', () => ({
  Platform: {
    select: (values: Record<string, string>): string => values.default ?? '',
  },
}))

describe('ApiClient empty responses', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('accepts a 204 response without attempting to parse JSON', async (): Promise<void> => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    )

    await expect(
      new ApiClient('https://api.test').delete('/session')
    ).resolves.toBeUndefined()
  })

  it('accepts a successful response with an empty body', async (): Promise<void> => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
    )

    await expect(
      new ApiClient('https://api.test').post('/session', {})
    ).resolves.toBeUndefined()
  })

  it('throws ApiClientError with the http status on a non-JSON (HTML) body', async (): Promise<void> => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html>502 Bad Gateway</html>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        })
      )
    )

    await expect(
      new ApiClient('https://api.test').get('/thing')
    ).rejects.toMatchObject({ status: 502 })
  })

  it('throws ApiClientError(status 0) on non-JSON body for a successful response', async (): Promise<void> => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('not json', {
          status: 200,
          headers: { 'content-type': 'text/plain' },
        })
      )
    )

    await expect(
      new ApiClient('https://api.test').get('/thing')
    ).rejects.toThrow()
  })
})

describe('ApiClient 401 refresh race', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('does not null a newer refreshTokenPromise set by a concurrent request', async (): Promise<void> => {
    const { setAuthToken, setRefreshToken, getRefreshToken } =
      await import('./api-client')
    await setRefreshToken('refresh-1')
    await setAuthToken('expired-token')

    let refreshCalls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        if (url.includes('/auth/refresh')) {
          refreshCalls += 1
          return Promise.resolve(
            new Response(
              JSON.stringify({
                success: true,
                data: { accessToken: 'new-token', refreshToken: 'refresh-2' },
                error: null,
                meta: null,
              }),
              { status: 200, headers: { 'content-type': 'application/json' } }
            )
          )
        }
        const auth = new Headers(init?.headers).get('Authorization')
        if (auth === 'Bearer expired-token') {
          return Promise.resolve(new Response(null, { status: 401 }))
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              data: { ok: true },
              error: null,
              meta: null,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        )
      })
    )

    const client = new ApiClient('https://api.test')
    const [a, b] = await Promise.all([client.get('/a'), client.get('/b')])

    expect(a).toEqual({ ok: true })
    expect(b).toEqual({ ok: true })
    // Only one refresh call for both concurrent 401s (single-flight).
    expect(refreshCalls).toBe(1)
    expect(getRefreshToken()).toBe('refresh-2')
  })

  it('keeps the session when refresh fails with a 5xx (transient failure)', async (): Promise<void> => {
    const { setAuthToken, setRefreshToken, getAuthToken, getRefreshToken } =
      await import('./api-client')
    await setRefreshToken('refresh-keep')
    await setAuthToken('expired-token')

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/auth/refresh')) {
          return Promise.resolve(new Response('', { status: 503 }))
        }
        return Promise.resolve(new Response(null, { status: 401 }))
      })
    )

    const client = new ApiClient('https://api.test')
    await expect(client.get('/a')).rejects.toThrow()

    // Session must survive a transient (5xx) refresh failure.
    expect(getAuthToken()).toBe('expired-token')
    expect(getRefreshToken()).toBe('refresh-keep')
  })

  it('clears the session when refresh is rejected with 401 (invalid refresh token)', async (): Promise<void> => {
    const {
      setAuthToken,
      setRefreshToken,
      getAuthToken,
      getRefreshToken,
      onSessionExpired,
    } = await import('./api-client')
    await setRefreshToken('refresh-bad')
    await setAuthToken('expired-token')

    let expired = false
    const unsubscribe = onSessionExpired(() => {
      expired = true
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/auth/refresh')) {
          return Promise.resolve(new Response('', { status: 401 }))
        }
        return Promise.resolve(new Response(null, { status: 401 }))
      })
    )

    const client = new ApiClient('https://api.test')
    await expect(client.get('/a')).rejects.toThrow()

    expect(getAuthToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(expired).toBe(true)
    unsubscribe()
  })
})
