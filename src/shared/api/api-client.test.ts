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
})
