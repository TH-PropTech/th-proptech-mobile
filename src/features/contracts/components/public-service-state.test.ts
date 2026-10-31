import { describe, expect, it } from 'vitest'
import type { MobileLegalSource } from '../api/public-service-api'
import {
  CHECKLIST_STATUS,
  isSafeExternalUrl,
  splitLegalSources,
} from './public-service-state'

function source(
  kind: MobileLegalSource['kind'],
  key: string
): MobileLegalSource {
  return {
    key,
    kind,
    code: key.toUpperCase(),
    title: key,
    subtitle: '',
    agency: '',
    duration: '',
    fee: '',
    externalUrl: 'https://dichvucong.gov.vn',
    description: '',
    dossierItems: [],
    steps: [],
    legalGrounds: [],
    notes: [],
  }
}

describe('splitLegalSources', () => {
  it('drops duplicate keys and keeps the first occurrence in order', () => {
    const result = splitLegalSources([
      source('procedure', 'dvc-1'),
      source('procedure', 'dvc-1'),
      source('legal_text', 'law-1'),
      source('legal_text', 'law-1'),
      source('procedure', 'dvc-2'),
    ])

    expect(result.procedures.map(item => item.key)).toEqual(['dvc-1', 'dvc-2'])
    expect(result.legalTexts.map(item => item.key)).toEqual(['law-1'])
  })

  it('separates online procedures from legal texts and keeps order', () => {
    const result = splitLegalSources([
      source('legal_text', 'law-1'),
      source('procedure', 'dvc-1'),
      source('procedure', 'dvc-2'),
    ])

    expect(result.procedures.map(item => item.key)).toEqual(['dvc-1', 'dvc-2'])
    expect(result.legalTexts.map(item => item.key)).toEqual(['law-1'])
  })

  it('returns empty groups for no sources', () => {
    expect(splitLegalSources([])).toEqual({ procedures: [], legalTexts: [] })
  })
})

describe('isSafeExternalUrl', () => {
  it('accepts https links only', () => {
    expect(isSafeExternalUrl('https://dichvucong.gov.vn/p/home')).toBe(true)
    expect(isSafeExternalUrl('http://dichvucong.gov.vn')).toBe(false)
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeExternalUrl('not a url')).toBe(false)
    expect(isSafeExternalUrl(undefined)).toBe(false)
  })
})

describe('CHECKLIST_STATUS', () => {
  it('flags work still required before submission as a warning', () => {
    expect(CHECKLIST_STATUS['required-before-submission'].tone).toBe('warning')
    expect(CHECKLIST_STATUS.available.tone).toBe('success')
  })
})
