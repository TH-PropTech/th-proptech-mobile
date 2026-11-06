import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createDesignRequest,
  sendDesignRequestAfterCreate,
} from './design-request-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { post: vi.fn() },
}))

const post = vi.mocked(apiClient.post)

describe('design request api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('posts to /design-requests', async () => {
    post.mockResolvedValue({})
    await createDesignRequest({ apartmentId: 'a1', kind: 'create', brief: 'b' })
    expect(post).toHaveBeenCalledWith('/design-requests', {
      apartmentId: 'a1',
      kind: 'create',
      brief: 'b',
    })
  })

  it('sends a trimmed brief when enabled', async () => {
    post.mockResolvedValue({})
    expect(
      await sendDesignRequestAfterCreate('a1', true, '  hiện đại ')
    ).toEqual({ failed: false })
    expect(post).toHaveBeenCalledWith('/design-requests', {
      apartmentId: 'a1',
      kind: 'create',
      brief: 'hiện đại',
    })
  })

  it.each([
    [false, 'brief'],
    [true, '   '],
  ])('skips when wantsDesign=%s brief=%j', async (wants, brief) => {
    expect(await sendDesignRequestAfterCreate('a1', wants, brief)).toEqual({
      failed: false,
    })
    expect(post).not.toHaveBeenCalled()
  })

  it('reports failure without throwing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    post.mockRejectedValue(new Error('500'))
    expect(await sendDesignRequestAfterCreate('a1', true, 'x')).toEqual({
      failed: true,
    })
  })
})
