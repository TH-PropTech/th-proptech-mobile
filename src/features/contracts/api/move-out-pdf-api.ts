import { downloadPdfToCache } from '@/shared/api/download-pdf'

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
export const downloadMoveOutHandoverPdf = (
  contractId: string
): Promise<{ uri: string; filename: string }> =>
  downloadPdfToCache({
    path: moveOutHandoverPdfPath(contractId),
    filename: `bien-ban-tra-nha-${contractId}.pdf`,
    label: 'biên bản trả nhà',
    describeFailure: describeMoveOutPdfFailure,
  })
