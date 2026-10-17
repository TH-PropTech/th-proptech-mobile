import { describe, expect, it } from 'vitest'
import {
  normalizeMobileFloorplanConfig,
  toMobileFloorplanConfig,
} from './floorplan-config'

describe('mobile apartment floorplan config', () => {
  it('normalizes a valid property into the WebView contract', () => {
    expect(
      normalizeMobileFloorplanConfig({
        apartmentId: 'apt-1',
        bedrooms: 2,
        bathrooms: 2,
        areaM2: 75,
        furnishing: 'full',
      })
    ).toEqual({
      version: 1,
      apartmentId: 'apt-1',
      bedrooms: 2,
      bathrooms: 2,
      areaM2: 75,
      furnishing: 'full',
      designs: [],
      designId: null,
    })
  })

  it('rejects missing ids and non-positive areas', () => {
    expect(
      normalizeMobileFloorplanConfig({
        apartmentId: '',
        bedrooms: 1,
        bathrooms: 1,
        areaM2: 0,
        furnishing: 'partial',
      })
    ).toBeNull()
  })

  it('rejects non-finite and out-of-range numeric values', () => {
    expect(
      normalizeMobileFloorplanConfig({
        apartmentId: 'apt-1',
        bedrooms: Number.NaN,
        bathrooms: 1,
        areaM2: 50,
        furnishing: 'partial',
      })
    ).toBeNull()
    expect(
      normalizeMobileFloorplanConfig({
        apartmentId: 'apt-1',
        bedrooms: 1,
        bathrooms: 1,
        areaM2: 1_001,
        furnishing: 'partial',
      })
    ).toBeNull()
  })

  it('maps existing Vietnamese furniture labels', () => {
    const result = toMobileFloorplanConfig({
      id: 'apt-2',
      bedrooms: 1,
      bathrooms: 1,
      area: 48,
      furniture: 'Không nội thất',
    })

    expect(result?.furnishing).toBe('bare')
    expect(
      toMobileFloorplanConfig({
        id: 'apt-3',
        bedrooms: 1,
        bathrooms: 1,
        area: 48,
        furniture: 'Đầy đủ',
      })?.furnishing
    ).toBe('full')
    expect(
      toMobileFloorplanConfig({
        id: 'apt-4',
        bedrooms: 1,
        bathrooms: 1,
        area: 48,
        furniture: 'Cơ bản',
      })?.furnishing
    ).toBe('partial')
  })
})
