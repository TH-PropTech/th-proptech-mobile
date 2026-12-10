import type {
  MobileChecklistItemId,
  MobileChecklistItemStatus,
  MobileLegalSource,
} from '../api/public-service-api'

export const CHECKLIST_ITEM_LABEL: Record<MobileChecklistItemId, string> = {
  'locked-contract-copy':
    'Bản hợp đồng đã lưu trữ an toàn, không thể chỉnh sửa',
  'signing-evidence': 'Bằng chứng ký số / lưu vết',
  'notarization-or-authentication':
    'Công chứng hoặc chứng thực (nếu thỏa thuận)',
}

export const CHECKLIST_STATUS: Record<
  MobileChecklistItemStatus,
  { label: string; tone: 'success' | 'primary' | 'warning' }
> = {
  available: { label: 'Có sẵn', tone: 'success' },
  'evidence-present': { label: 'Đã có bằng chứng', tone: 'primary' },
  'required-before-submission': {
    label: 'Cần hoàn tất trước khi nộp',
    tone: 'warning',
  },
}

export const DEFAULT_DISCLAIMER =
  'Hệ thống hỗ trợ đối soát dữ liệu và trích xuất hồ sơ điện tử; công dân tự thực hiện nộp và nhận kết quả trực tuyến trên Cổng Dịch vụ công Quốc gia theo quy định.'

export function splitLegalSources(sources: MobileLegalSource[]): {
  procedures: MobileLegalSource[]
  legalTexts: MobileLegalSource[]
} {
  // Khử trùng theo key (giữ bản đầu tiên) để không phát cảnh báo key trùng khi render.
  const unique = sources.filter(
    (source, index) => sources.findIndex(s => s.key === source.key) === index
  )
  return {
    procedures: unique.filter(source => source.kind === 'procedure'),
    legalTexts: unique.filter(source => source.kind === 'legal_text'),
  }
}

/** Chỉ cho mở liên kết https để tránh scheme lạ do dữ liệu quản trị nhập sai. */
export function isSafeExternalUrl(value: string | undefined): value is string {
  if (!value) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
