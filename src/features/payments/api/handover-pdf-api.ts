import { downloadPdfToCache } from '@/shared/api/download-pdf'

export function describeHandoverPdfFailure(status: number): string {
  if (status === 404 || status === 409) {
    return 'Bản PDF biên bản bàn giao chưa sẵn sàng. Hai bên cần xác nhận biên bản trước.'
  }
  if (status === 401 || status === 403) {
    return 'Bạn không có quyền tải biên bản bàn giao này.'
  }
  return 'Không tải được bản PDF biên bản bàn giao. Vui lòng thử lại.'
}

/** Tải PDF biên bản bàn giao nhà (nhận nhà) đã được hai bên xác nhận. */
export const downloadHandoverPdf = (
  settlementId: string
): Promise<{ uri: string; filename: string }> =>
  downloadPdfToCache({
    path: `/move-in-settlements/${encodeURIComponent(settlementId)}/handover/pdf`,
    filename: `bien-ban-ban-giao-${settlementId}.pdf`,
    label: 'biên bản bàn giao',
    describeFailure: describeHandoverPdfFailure,
  })
