import { PdfShareButton } from '@/shared/ui/pdf-share-button'
import { downloadMoveOutHandoverPdf } from '../api/move-out-pdf-api'

/** Tải và chia sẻ PDF biên bản trả nhà đã hoàn tất; dùng cho cả chủ nhà và khách thuê. */
export function HandoverPdfButton({
  contractId,
}: {
  contractId: string
}): React.ReactElement {
  return (
    <PdfShareButton
      label="Tải PDF biên bản trả nhà"
      dialogTitle="Lưu hoặc chia sẻ biên bản trả nhà"
      fallbackError="Không tải được bản PDF biên bản trả nhà."
      download={() => downloadMoveOutHandoverPdf(contractId)}
    />
  )
}
