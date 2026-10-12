import { File, Paths } from 'expo-file-system'
import { DEFAULT_API_URL, getAuthToken } from '@/shared/api/api-client'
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
  const token = getAuthToken()
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(`${base}${contractPdfPath(contractId, variant)}`, {
      headers: {
        Accept: 'application/pdf',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: controller.signal,
    })
  } catch {
    throw new ContractPdfError(describeContractPdfFailure(0, variant))
  } finally {
    clearTimeout(timeoutId)
  }
  if (!response.ok) {
    throw new ContractPdfError(
      describeContractPdfFailure(response.status, variant)
    )
  }

  const filename = contractPdfFilename(contractId, variant)
  const file = new File(Paths.cache, filename)
  try {
    file.create({ overwrite: true })
    file.write(new Uint8Array(await response.arrayBuffer()))
  } catch {
    throw new ContractPdfError('Không thể lưu tệp PDF hợp đồng.')
  }
  return { uri: file.uri, filename }
}
