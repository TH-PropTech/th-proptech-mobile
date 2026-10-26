const EVENT_LABEL: Record<string, string> = {
  KYC_VERIFIED: 'Đã xác thực danh tính',
  KYC_LANDLORD_VERIFIED: 'Chủ nhà đã xác thực danh tính',
  TOUR_CONFIRMED: 'Đã xác nhận lịch xem nhà',
  DEPOSIT_REQUESTED: 'Đã yêu cầu đặt cọc',
  PROPERTY_TOKENIZED: 'Đã lưu vết thông tin căn hộ',
}

/** Plain-Vietnamese label for a record event; unknown codes never show raw. */
export const getRecordEventLabel = (event: string): string =>
  EVENT_LABEL[event] ?? 'Sự kiện hợp đồng'
