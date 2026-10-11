import { File, Paths } from 'expo-file-system'
import { DEFAULT_API_URL, getAuthToken } from '@/shared/api/api-client'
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

async function fetchPackage(contractId: string): Promise<Response> {
  const token = getAuthToken()
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)
  try {
    return await fetch(
      `${base}/contracts/${encodeURIComponent(contractId)}/evidence-package`,
      {
        headers: {
          Accept: 'application/zip',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      }
    )
  } catch {
    throw new EvidencePackageError(describeEvidencePackageFailure(0, null))
  } finally {
    clearTimeout(timeoutId)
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
  const response = await fetchPackage(contractId)
  if (!response.ok) throw await failureFrom(response)

  const filename = evidencePackageFilename(contractId)
  const file = new File(Paths.cache, filename)
  try {
    file.create({ overwrite: true })
    file.write(new Uint8Array(await response.arrayBuffer()))
  } catch {
    throw new EvidencePackageError('Không thể lưu tệp gói bằng chứng.')
  }
  return { uri: file.uri, filename }
}
