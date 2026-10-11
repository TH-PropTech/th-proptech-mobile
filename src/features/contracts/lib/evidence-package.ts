const SAFE_ID_CHARS = /[^A-Za-z0-9_-]+/g

/** Tên tệp tất định từ id hợp đồng; id lạ được làm sạch để không tạo đường dẫn nguy hiểm. */
export function evidencePackageFilename(contractId: string): string {
  const safeId =
    contractId.replace(SAFE_ID_CHARS, '-').replace(/^-+|-+$/g, '') || 'contract'
  return `evidence-package-${safeId}.zip`
}

const CODE_MESSAGES: Record<string, string> = {
  EVIDENCE_PACKAGE_INCOMPLETE:
    'Bằng chứng của hợp đồng chưa đầy đủ nên chưa thể xuất gói. Hãy thử lại sau khi các bằng chứng bắt buộc được ghi nhận.',
  EVIDENCE_PACKAGE_TOO_LARGE:
    'Gói bằng chứng quá lớn để xuất trực tuyến. Hãy liên hệ nhân viên hỗ trợ.',
  EVIDENCE_ARTIFACT_MISMATCH:
    'Phát hiện sai lệch toàn vẹn ở tài liệu hợp đồng nên gói bị chặn. Hãy liên hệ nhân viên hỗ trợ.',
}

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Phiên đăng nhập đã hết hạn. Hãy mở lại ứng dụng và thử lại.',
  403: 'Bạn không có quyền xuất gói bằng chứng của hợp đồng này.',
  404: 'Không tìm thấy hợp đồng hoặc phiên bản cần xuất.',
}

const FALLBACK_MESSAGE = 'Không thể tải gói bằng chứng. Hãy thử lại sau.'

/** `status` là mã HTTP (0 nếu mất mạng), `code` là mã lỗi miền nếu server trả JSON. */
export function describeEvidencePackageFailure(
  status: number,
  code: string | null
): string {
  if (status === 0) {
    return 'Không thể kết nối tới máy chủ. Hãy kiểm tra mạng và thử lại.'
  }
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code]
  return STATUS_MESSAGES[status] ?? FALLBACK_MESSAGE
}

/** Server bọc lỗi miền ở `details.code`; chấp nhận cả `code` cấp ngoài nếu là mã ổn định. */
export function readErrorCodeFromBody(raw: string): string | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const details = (parsed as { details?: unknown }).details
    const nested =
      typeof details === 'object' && details !== null
        ? (details as { code?: unknown }).code
        : undefined
    const candidate =
      typeof nested === 'string' ? nested : (parsed as { code?: unknown }).code
    return typeof candidate === 'string' &&
      /^[A-Z][A-Z0-9_]{2,63}$/.test(candidate)
      ? candidate
      : null
  } catch {
    return null
  }
}
