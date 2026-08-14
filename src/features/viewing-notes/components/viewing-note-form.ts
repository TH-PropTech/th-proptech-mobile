import type {
  MobileViewingNoteInput,
  ViewingNoteRating,
} from '../api/viewing-notes-api'

export type ViewingNoteDraft = { smell: string } & Partial<
  Record<ViewingNoteRating, number>
>

const RATING_FIELDS: ViewingNoteRating[] = [
  'noise',
  'lighting',
  'signal',
  'waterPressure',
  'parking',
  'neighbors',
]

export function buildViewingNotePayload(
  apartmentId: string,
  draft: ViewingNoteDraft
): MobileViewingNoteInput {
  const payload: MobileViewingNoteInput = { apartmentId }
  const smell = draft.smell.trim()
  if (smell) payload.smell = smell

  for (const field of RATING_FIELDS) {
    const value = draft[field]
    if (
      value !== undefined &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 5
    ) {
      payload[field] = value
    }
  }

  return payload
}
