import { describe, expect, it } from 'vitest'
import type { MobileContractView } from '../api/contracts-api'
import { buildContractTechnicalRows } from './contract-technical-rows'

const base = {
  contract: {
    id: 'c',
    code: 'HD-1',
    status: 'active',
    executionPolicy: { version: 2 },
  },
  document: { canonicalArtifact: null },
  parties: {
    tenant: { role: 'tenant', hasSigned: false },
    landlord: { role: 'landlord', hasSigned: false },
  },
  ledger: { networkMode: 'fabric', status: 'confirmed', txHash: null },
} as unknown as MobileContractView

describe('buildContractTechnicalRows', () => {
  it('always lists the contract code and ledger status', () => {
    const labels = buildContractTechnicalRows(base).map(row => row.label)
    expect(labels).toEqual([
      'Mã hợp đồng',
      'Phiên bản điều kiện thực hiện',
      'Chế độ lưu vết',
      'Trạng thái lưu vết',
    ])
  })

  it('adds artifact, signature and tx rows only when present', () => {
    const rows = buildContractTechnicalRows({
      ...base,
      document: {
        canonicalArtifact: {
          artifactId: 'art',
          revision: 1,
          templateKey: 'K',
          templateVersion: 3,
          artifactHash: 'h'.repeat(40),
        },
      },
      parties: {
        tenant: {
          role: 'tenant',
          hasSigned: true,
          providerTransactionId: 'TX',
        },
        landlord: { role: 'landlord', hasSigned: true, certificateSerial: 'S' },
      },
      ledger: { networkMode: 'simulation', status: 'x', txHash: 'tx9' },
    } as unknown as MobileContractView)
    const byLabel = Object.fromEntries(rows.map(r => [r.label, r.value]))
    expect(byLabel['Mẫu hợp đồng']).toBe('K@3')
    expect(byLabel['Mã xác thực nội dung']).toContain('…')
    expect(byLabel['Mã giao dịch ký (khách thuê)']).toBe('TX')
    expect(byLabel['Số chứng thư (chủ nhà)']).toBe('S')
    expect(byLabel['Chế độ lưu vết']).toBe('Thử nghiệm')
    expect(byLabel['Mã giao dịch lưu vết']).toBe('tx9')
  })
})
