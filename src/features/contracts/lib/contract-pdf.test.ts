import { describe, expect, it } from 'vitest'
import {
  contractPdfFilename,
  contractPdfPath,
  describeContractPdfFailure,
} from './contract-pdf'

describe('contract pdf helpers', () => {
  it('builds deterministic safe filenames per variant', () => {
    expect(contractPdfFilename('6acb17e6', 'canonical')).toBe(
      'contract-6acb17e6.pdf'
    )
    expect(contractPdfFilename('6acb17e6', 'signed')).toBe(
      'contract-6acb17e6-signed.pdf'
    )
    expect(contractPdfFilename('../../etc/passwd', 'canonical')).toBe(
      'contract-etc-passwd.pdf'
    )
    expect(contractPdfFilename('///', 'signed')).toBe(
      'contract-contract-signed.pdf'
    )
  })

  it('points at the canonical and signed endpoints', () => {
    expect(contractPdfPath('c 1', 'canonical')).toBe(
      '/contracts/c%201/pdf?format=pdf'
    )
    expect(contractPdfPath('c1', 'signed')).toBe('/contracts/c1/pdf/signed')
  })

  it('explains a missing signed copy differently from a missing original', () => {
    expect(describeContractPdfFailure(404, 'signed')).toContain('Chưa có bản')
    expect(describeContractPdfFailure(404, 'canonical')).toContain(
      'khóa nội dung'
    )
    expect(describeContractPdfFailure(0, 'signed')).toContain('kết nối')
    expect(describeContractPdfFailure(500, 'canonical')).toContain('thử lại')
  })
})
