import { describe, expect, it } from 'vitest'
import { buildListingPayload } from './build-listing-payload'

const form = {
  city: 'TP.HCM',
  district: 'Quận 9',
  ward: 'Long Thạnh Mỹ',
  street: 'Nguyễn Xiển',
  address: '',
  location: '',
  title: 'Căn hộ 2PN Vinhomes Grand Park',
  priceMonthly: '15000000',
  area: '65',
  bedrooms: '2',
  bathrooms: '2',
}

describe('buildListingPayload', () => {
  it('sends the price typed in full VND as-is', () => {
    expect(buildListingPayload(form, []).priceMonthly).toBe(15_000_000)
  })

  it.each([
    ['12500000', 12_500_000],
    ['100000', 100_000],
    ['1000000', 1_000_000],
  ])('keeps %s as %d VND', (typed, vnd) => {
    expect(
      buildListingPayload({ ...form, priceMonthly: typed }, []).priceMonthly
    ).toBe(vnd)
  })

  it('coerces numeric fields from the text inputs', () => {
    const payload = buildListingPayload(form, [])

    expect(payload.area).toBe(65)
    expect(payload.bedrooms).toBe(2)
    expect(payload.bathrooms).toBe(2)
  })

  it('falls back to street for address and composes the location', () => {
    const payload = buildListingPayload(form, [])

    expect(payload.address).toBe('Nguyễn Xiển')
    expect(payload.location).toBe('Nguyễn Xiển, Long Thạnh Mỹ, Quận 9, TP.HCM')
  })

  it('keeps an address and location the user already filled in', () => {
    const payload = buildListingPayload(
      { ...form, address: '12 Nguyễn Xiển', location: 'Vinhomes GP, Q9' },
      []
    )

    expect(payload.address).toBe('12 Nguyễn Xiển')
    expect(payload.location).toBe('Vinhomes GP, Q9')
  })

  it('attaches the uploaded image urls as the gallery', () => {
    const urls = [
      'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/apartments/a.jpg',
      'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/apartments/b.jpg',
    ]
    const payload = buildListingPayload(form, urls)

    expect(payload.gallery).toEqual(urls)
  })

  it('sends an empty gallery when there are no images', () => {
    expect(buildListingPayload(form, []).gallery).toEqual([])
  })

  it('sends no field the backend would reject (whitelist + forbidNonWhitelisted)', () => {
    const payload = buildListingPayload(form, ['https://x/a.jpg'])

    // Ảnh bìa là gallery[0]; `image` không thuộc CreateApartmentDto nên sẽ bị 400.
    expect(payload).not.toHaveProperty('image')
  })

  it('never sends VR/360 media: staff attach those', () => {
    const payload = buildListingPayload(form, ['https://x/a.jpg'])

    expect(payload).not.toHaveProperty('vrUrl')
    expect(payload).not.toHaveProperty('images360')
  })

  it('sends maxOccupants as a number and omits it when blank', () => {
    expect(
      buildListingPayload({ ...form, maxOccupants: '4' }, []).maxOccupants
    ).toBe(4)
    expect(
      buildListingPayload({ ...form, maxOccupants: ' ' }, [])
    ).not.toHaveProperty('maxOccupants')
    expect(buildListingPayload(form, [])).not.toHaveProperty('maxOccupants')
  })

  it('passes utilityRates through on each package', () => {
    const utilityRates = {
      electricityPerKwh: 3500,
      waterPerM3: 20000,
      serviceFeeMonthly: 150000,
      note: 'công tơ riêng',
    }
    const payload = buildListingPayload(
      {
        ...form,
        rentalPackages: [
          {
            packageId: 'pkg-12m',
            version: 1,
            durationMonths: 12,
            monthlyRent: 15_000_000,
            depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
            status: 'active',
            utilityRates,
          },
        ],
      },
      []
    )
    expect(payload.rentalPackages[0]?.utilityRates).toEqual(utilityRates)
  })

  it('does not mutate the form data', () => {
    const snapshot = { ...form }
    buildListingPayload(form, [])

    expect(form).toEqual(snapshot)
  })
})
