import { File, Paths } from 'expo-file-system'
import {
  ApiClientError,
  DEFAULT_API_URL,
  authorizedFetch,
} from '@/shared/api/api-client'

const DOWNLOAD_TIMEOUT_MS = 60_000

export class MoveOutPdfError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MoveOutPdfError'
  }
}

export function moveOutHandoverPdfPath(contractId: string): string {
  return `/move-out-handovers/contract/${encodeURIComponent(contractId)}/pdf`
}

export function describeMoveOutPdfFailure(status: number): string {
  if (status === 404 || status === 409) {
    return 'Bản PDF biên bản trả nhà chưa sẵn sàng. Biên bản cần hoàn tất trước.'
  }
  if (status === 401 || status === 403) {
    return 'Bạn không có quyền tải biên bản trả nhà này.'
  }
  return 'Không tải được bản PDF biên bản trả nhà. Vui lòng thử lại.'
}

/** Tải PDF biên bản trả nhà đã hoàn tất vào cache của app để mở hoặc chia sẻ. */
export async function downloadMoveOutHandoverPdf(
  contractId: string
): Promise<{ uri: string; filename: string }> {
  const base = DEFAULT_API_URL.replace(/\/$/, '')
  let fetched: Awaited<ReturnType<typeof authorizedFetch>>
  try {
    fetched = await authorizedFetch(
      `${base}${moveOutHandoverPdfPath(contractId)}`,
      { headers: { Accept: 'application/pdf' } },
      { timeoutMs: DOWNLOAD_TIMEOUT_MS }
    )
  } catch (error) {
    const status = error instanceof ApiClientError ? error.status : 0
    throw new MoveOutPdfError(describeMoveOutPdfFailure(status))
  }
  const { response, done } = fetched
  try {
    if (!response.ok) {
      throw new MoveOutPdfError(describeMoveOutPdfFailure(response.status))
    }
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await response.arrayBuffer())
    } catch {
      throw new MoveOutPdfError('Không thể đọc nội dung PDF biên bản trả nhà.')
    }
    const filename = `bien-ban-tra-nha-${contractId}.pdf`
    const file = new File(Paths.cache, filename)
    try {
      file.create({ overwrite: true })
      file.write(bytes)
    } catch {
      throw new MoveOutPdfError('Không thể lưu tệp PDF biên bản trả nhà.')
    }
    return { uri: file.uri, filename }
  } finally {
    done()
  }
}
