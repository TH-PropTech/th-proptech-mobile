import { describe, expect, it } from 'vitest'
import {
  certificateChoiceProblem,
  defaultCertificateSerial,
  describeCertificate,
} from './smartca-certificate-label'

describe('describeCertificate', () => {
  it('shows only the holder name and validity, never the ID in the subject', () => {
    const label = describeCertificate({
      serialNumber: '5404A1B2C3D4E5F60718',
      subject: 'CN=NGUYEN VAN A, UID=CCCD:079204001234, O=Ca nhan, C=VN',
      issuer: 'CN=VNPT-CA, O=VNPT, C=VN',
      validFrom: '2026-01-05T00:00:00.000Z',
      validTo: '2027-01-05T00:00:00.000Z',
    })

    expect(label.title).toBe('NGUYEN VAN A')
    expect(label.detail).toContain('Mã …0718')
    expect(label.detail).toMatch(/\d{2}\/\d{2}\/\d{4} - \d{2}\/\d{2}\/\d{4}/)
    const shown = `${label.title} ${label.detail}`
    expect(shown).not.toContain('079204001234')
    expect(shown).not.toContain('VNPT')
    expect(shown).not.toContain('5404A1B2C3D4E5F60718')
  })

  it('strips an ID number that sits inside the common name', () => {
    expect(
      describeCertificate({
        serialNumber: 'AB12',
        subject: 'CN=TRAN B CCCD:079204001234,O=X',
      }).title
    ).toBe('TRAN B')
  })

  it('falls back to a neutral title when the subject has no name', () => {
    expect(describeCertificate({ serialNumber: 'AB12CD34' }).title).toBe(
      'Chứng thư số'
    )
    expect(
      describeCertificate({ serialNumber: 'AB12CD34', subject: 'garbage' })
        .title
    ).toBe('Chứng thư số')
  })

  it('shows an expiry-only line when the start date is missing', () => {
    const label = describeCertificate({
      serialNumber: 'AB12CD34',
      subject: 'CN=A',
      validTo: '2027-01-05T00:00:00.000Z',
    })
    expect(label.detail).toContain('Hiệu lực đến')
  })

  it('tells the ordinary and the integrated certificate apart by kind, not by name', () => {
    const ordinary = describeCertificate({
      serialNumber: 'AAAAc163',
      serviceType: 'SMARTCA',
      subject: 'CN=NGUYEN VAN A, UID=CCCD:079204001234',
    })
    const integrated = describeCertificate({
      serialNumber: 'BBBB494d',
      serviceType: 'ESEAL',
      subject: 'CN=NGUYEN VAN A, UID=CCCD:079204001234',
    })

    expect(ordinary.title).toBe('Chứng thư thường (SmartCA)')
    expect(integrated.title).toBe('Chứng thư tích hợp (eSeal)')
    expect(integrated.detail).toContain('NGUYEN VAN A')
    expect(integrated.detail).toContain('Mã …494d')
    expect(`${ordinary.detail}${integrated.detail}`).not.toContain(
      '079204001234'
    )
  })
})

describe('choosing between certificates', () => {
  const ordinary = { serialNumber: 'ORD', serviceType: 'SMARTCA' }
  const integrated = { serialNumber: 'INT', serviceType: 'ESEAL' }

  it('defaults to the only certificate, or to the single integrated one', () => {
    expect(defaultCertificateSerial([ordinary])).toBe('ORD')
    expect(defaultCertificateSerial([ordinary, integrated])).toBe('INT')
    expect(
      defaultCertificateSerial([ordinary, { ...ordinary, serialNumber: 'O2' }])
    ).toBe('')
  })

  it('objects only to an ordinary choice when an integrated one exists', () => {
    expect(certificateChoiceProblem([ordinary, integrated], 'ORD')).toContain(
      'chứng thư tích hợp'
    )
    expect(certificateChoiceProblem([ordinary, integrated], 'INT')).toBeNull()
    expect(certificateChoiceProblem([ordinary], 'ORD')).toBeNull()
    expect(certificateChoiceProblem([ordinary, integrated], '')).toBeNull()
    expect(certificateChoiceProblem(null, 'ORD')).toBeNull()
  })
})
