import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createViewingNote,
  deleteViewingNote,
  getViewingNotes,
} from './viewing-notes-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('viewing notes mobile API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads notes and creates a private note via the authenticated API', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ items: [], total: 0 })
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'note-1' })

    await getViewingNotes('apartment 1')
    await createViewingNote({
      apartmentId: 'apartment 1',
      smell: 'Thông thoáng',
    })

    expect(apiClient.get).toHaveBeenCalledWith(
      '/viewing-notes?apartmentId=apartment+1&page=1&limit=20'
    )
    expect(apiClient.post).toHaveBeenCalledWith('/viewing-notes', {
      apartmentId: 'apartment 1',
      smell: 'Thông thoáng',
    })
  })

  it('deletes a note only through its scoped endpoint', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue(undefined)
    await deleteViewingNote('note-1')
    expect(apiClient.delete).toHaveBeenCalledWith('/viewing-notes/note-1')
  })
})
