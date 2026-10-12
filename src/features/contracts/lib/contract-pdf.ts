export type ContractPdfVariant = 'canonical' | 'signed'

const SAFE_ID_CHARS = /[^A-Za-z0-9_-]+/g

/** Tên tệp tất định từ id hợp đồng; id lạ được làm sạch để không tạo đường dẫn nguy hiểm. */
export function contractPdfFilename(
  contractId: string,
  variant: ContractPdfVariant
): string {
  const safeId =
    contractId.replace(SAFE_ID_CHARS, '-').replace(/^-+|-+$/g, '') || 'contract'
  return variant === 'signed'
    ? `contract-${safeId}-signed.pdf`
    : `contract-${safeId}.pdf`
}

export function contractPdfPath(
  contractId: string,
  variant: ContractPdfVariant
): string {
  const id = encodeURIComponent(contractId)
  return variant === 'signed'
    ? `/contracts/${id}/pdf/signed`
    : `/contracts/${id}/pdf?format=pdf`
}

/** `status` là mã HTTP (0 nếu mất mạng). */
export function describeContractPdfFailure(
  status: number,
  variant: ContractPdfVariant
): string {
  if (status === 0) {
    return 'Không thể kết nối tới máy chủ. Hãy kiểm tra mạng và thử lại.'
  }
  if (status === 401) {
    return 'Phiên đăng nhập đã hết hạn. Hãy mở lại ứng dụng và thử lại.'
  }
  if (status === 403) return 'Bạn không có quyền tải tài liệu của hợp đồng này.'
  if (status === 404) {
    return variant === 'signed'
      ? 'Chưa có bản PDF đã ký. Bản này chỉ có khi hợp đồng được ký bằng chứng thư số VNPT SmartCA; bạn vẫn tải được bản gốc.'
      : 'Bản PDF hợp đồng chưa sẵn sàng. Hãy khóa nội dung hợp đồng trước.'
  }
  return 'Không thể tải bản PDF hợp đồng. Hãy thử lại sau.'
}
