import { File, Paths } from 'expo-file-system'
import {
  ApiClientError,
  DEFAULT_API_URL,
  authorizedFetch,
} from '@/shared/api/api-client'
import {
  describeEvidencePackageFailure,
  evidencePackageFilename,
  readErrorCodeFromBody,
} from '../lib/evidence-package'

const DOWNLOAD_TIMEOUT_MS = 60_000

export class EvidencePackageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EvidencePackageError'
  }
}

async function fetchPackage(
  contractId: string
): Promise<Awaited<ReturnType<typeof authorizedFetch>>> {
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  try {
    return await authorizedFetch(
      `${base}/contracts/${encodeURIComponent(contractId)}/evidence-package`,
      { headers: { Accept: 'application/zip' } },
      { timeoutMs: DOWNLOAD_TIMEOUT_MS }
    )
  } catch (err) {
    const status = err instanceof ApiClientError ? err.status : 0
    throw new EvidencePackageError(describeEvidencePackageFailure(status, null))
  }
}

async function failureFrom(response: Response): Promise<EvidencePackageError> {
  const code = readErrorCodeFromBody(await response.text().catch(() => ''))
  return new EvidencePackageError(
    describeEvidencePackageFailure(response.status, code)
  )
}

/** Tải ZIP vào thư mục cache của app để chia sẻ/lưu; ghi đè bản cũ cùng hợp đồng. */
export async function downloadEvidencePackage(
  contractId: string
): Promise<{ uri: string; filename: string }> {
  const { response, done } = await fetchPackage(contractId)
  try {
    if (!response.ok) throw await failureFrom(response)

    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await response.arrayBuffer())
    } catch {
      throw new EvidencePackageError('Không thể đọc nội dung gói bằng chứng.')
    }
    const filename = evidencePackageFilename(contractId)
    const file = new File(Paths.cache, filename)
    try {
      file.create({ overwrite: true })
      file.write(bytes)
    } catch {
      throw new EvidencePackageError('Không thể lưu tệp gói bằng chứng.')
    }
    return { uri: file.uri, filename }
  } finally {
    done()
  }
}
