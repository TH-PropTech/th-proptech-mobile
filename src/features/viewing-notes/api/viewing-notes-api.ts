import { apiClient } from '@/shared/api/api-client'

export type ViewingNoteRating =
  | 'noise'
  | 'lighting'
  | 'signal'
  | 'waterPressure'
  | 'parking'
  | 'neighbors'

export interface MobileViewingNoteInput {
  apartmentId: string
  smell?: string
  noise?: number
  lighting?: number
  signal?: number
  waterPressure?: number
  parking?: number
  neighbors?: number
}

export interface MobileViewingNote {
  _id: string
  userId: string
  apartmentId: string
  bookingId: string | null
  smell: string | null
  noise: number | null
  lighting: number | null
  signal: number | null
  waterPressure: number | null
  parking: number | null
  neighbors: number | null
  isPrivate: true
  createdAt: string
  updatedAt: string
}

export interface MobileViewingNoteList {
  items: MobileViewingNote[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export async function getViewingNotes(
  apartmentId: string
): Promise<MobileViewingNoteList> {
  const query = new URLSearchParams({ apartmentId, page: '1', limit: '20' })
  return apiClient.get<MobileViewingNoteList>(`/viewing-notes?${query}`)
}

export async function createViewingNote(
  input: MobileViewingNoteInput
): Promise<MobileViewingNote> {
  return apiClient.post<MobileViewingNote>('/viewing-notes', input)
}

export async function deleteViewingNote(noteId: string): Promise<void> {
  return apiClient.delete<void>(`/viewing-notes/${noteId}`)
}
