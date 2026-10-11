import { describe, expect, it } from 'vitest'
import {
  describeEvidencePackageFailure,
  evidencePackageFilename,
  readErrorCodeFromBody,
} from './evidence-package'

describe('evidencePackageFilename', () => {
  it('builds a zip name from a safe contract id', () => {
    expect(evidencePackageFilename('6aca4161146fce79a5eea50d')).toBe(
      'evidence-package-6aca4161146fce79a5eea50d.zip'
    )
  })

  it('sanitizes path-like ids and falls back when nothing is left', () => {
    expect(evidencePackageFilename('../../etc/passwd')).toBe(
      'evidence-package-etc-passwd.zip'
    )
    expect(evidencePackageFilename('///')).toBe('evidence-package-contract.zip')
  })
})

describe('describeEvidencePackageFailure', () => {
  it('prefers the domain code over the http status', () => {
    expect(
      describeEvidencePackageFailure(409, 'EVIDENCE_PACKAGE_INCOMPLETE')
    ).toContain('chưa đầy đủ')
  })

  it('maps status codes and offline to readable messages', () => {
    expect(describeEvidencePackageFailure(403, null)).toContain(
      'không có quyền'
    )
    expect(describeEvidencePackageFailure(404, null)).toContain(
      'Không tìm thấy'
    )
    expect(describeEvidencePackageFailure(401, null)).toContain('hết hạn')
    expect(describeEvidencePackageFailure(0, null)).toContain('kết nối')
    expect(describeEvidencePackageFailure(500, 'SOMETHING_ELSE')).toBe(
      'Không thể tải gói bằng chứng. Hãy thử lại sau.'
    )
  })
})

describe('readErrorCodeFromBody', () => {
  it('reads the nested domain code', () => {
    expect(
      readErrorCodeFromBody(
        JSON.stringify({
          code: 'HTTP_409',
          details: { code: 'EVIDENCE_ARTIFACT_MISMATCH' },
        })
      )
    ).toBe('EVIDENCE_ARTIFACT_MISMATCH')
  })

  it('ignores malformed bodies and non-code values', () => {
    expect(readErrorCodeFromBody('<html>')).toBeNull()
    expect(readErrorCodeFromBody('"text"')).toBeNull()
    expect(
      readErrorCodeFromBody(JSON.stringify({ code: 'not a code' }))
    ).toBeNull()
  })
})
