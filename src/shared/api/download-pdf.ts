import { File, Paths } from 'expo-file-system'
import {
  ApiClientError,
  DEFAULT_API_URL,
  authorizedFetch,
} from '@/shared/api/api-client'

const DOWNLOAD_TIMEOUT_MS = 60_000

export class PdfDownloadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PdfDownloadError'
  }
}

interface DownloadPdfOptions {
  /** Đường dẫn API, bắt đầu bằng `/`. */
  path: string
  filename: string
  /** Tên tài liệu dùng trong thông báo lỗi đọc và lưu, ví dụ `biên bản bàn giao`. */
  label: string
  describeFailure: (status: number) => string
}

/** Tải một PDF có xác thực vào cache của app để mở hoặc chia sẻ. */
export async function downloadPdfToCache({
  path,
  filename,
  label,
  describeFailure,
}: DownloadPdfOptions): Promise<{ uri: string; filename: string }> {
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  let fetched: Awaited<ReturnType<typeof authorizedFetch>>
  try {
    fetched = await authorizedFetch(
      `${base}${path}`,
      { headers: { Accept: 'application/pdf' } },
      { timeoutMs: DOWNLOAD_TIMEOUT_MS }
    )
  } catch (error) {
    // Lỗi xác thực giữ nguyên mã; lỗi đường truyền quy về 0.
    const status = error instanceof ApiClientError ? error.status : 0
    throw new PdfDownloadError(describeFailure(status))
  }
  const { response, done } = fetched
  try {
    if (!response.ok)
      throw new PdfDownloadError(describeFailure(response.status))
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await response.arrayBuffer())
    } catch {
      throw new PdfDownloadError(`Không thể đọc nội dung PDF ${label}.`)
    }
    const file = new File(Paths.cache, filename)
    try {
      file.create({ overwrite: true })
      file.write(bytes)
    } catch {
      throw new PdfDownloadError(`Không thể lưu tệp PDF ${label}.`)
    }
    return { uri: file.uri, filename }
  } finally {
    done()
  }
}
