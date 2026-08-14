import { describe, expect, it } from 'vitest'
import { buildViewingNotePayload } from './viewing-note-form'

describe('buildViewingNotePayload', () => {
  it('keeps only valid observations and trims free text', () => {
    expect(
      buildViewingNotePayload('apartment-1', {
        smell: '  Thông thoáng  ',
        noise: 4,
        lighting: 0,
      })
    ).toEqual({
      apartmentId: 'apartment-1',
      smell: 'Thông thoáng',
      noise: 4,
    })
  })

  it('does not invent an observation for an empty form', () => {
    expect(buildViewingNotePayload('apartment-1', { smell: '  ' })).toEqual({
      apartmentId: 'apartment-1',
    })
  })
})
