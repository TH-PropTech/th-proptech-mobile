import { File, Paths } from 'expo-file-system'
import {
  ApiClientError,
  DEFAULT_API_URL,
  authorizedFetch,
} from '@/shared/api/api-client'
import {
  contractPdfFilename,
  contractPdfPath,
  describeContractPdfFailure,
  type ContractPdfVariant,
} from '../lib/contract-pdf'

const DOWNLOAD_TIMEOUT_MS = 60_000

export class ContractPdfError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ContractPdfError'
  }
}

/** Tải PDF hợp đồng (bản gốc hoặc bản đã ký) vào cache của app để mở/chia sẻ. */
export async function downloadContractPdf(
  contractId: string,
  variant: ContractPdfVariant
): Promise<{ uri: string; filename: string }> {
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  let fetched: Awaited<ReturnType<typeof authorizedFetch>>
  try {
    fetched = await authorizedFetch(
      `${base}${contractPdfPath(contractId, variant)}`,
      { headers: { Accept: 'application/pdf' } },
      { timeoutMs: DOWNLOAD_TIMEOUT_MS }
    )
  } catch (err) {
    // Auth/refresh failures keep their status; transport errors map to 0.
    const status = err instanceof ApiClientError ? err.status : 0
    throw new ContractPdfError(describeContractPdfFailure(status, variant))
  }
  const { response, done } = fetched
  try {
    if (!response.ok) {
      throw new ContractPdfError(
        describeContractPdfFailure(response.status, variant)
      )
    }

    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await response.arrayBuffer())
    } catch {
      throw new ContractPdfError('Không thể đọc nội dung PDF hợp đồng.')
    }
    const filename = contractPdfFilename(contractId, variant)
    const file = new File(Paths.cache, filename)
    try {
      file.create({ overwrite: true })
      file.write(bytes)
    } catch {
      throw new ContractPdfError('Không thể lưu tệp PDF hợp đồng.')
    }
    return { uri: file.uri, filename }
  } finally {
    done()
  }
}
