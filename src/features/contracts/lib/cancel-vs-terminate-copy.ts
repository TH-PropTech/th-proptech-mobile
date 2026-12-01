/**
 * Phân biệt "hủy" và "chấm dứt" hợp đồng. Mốc là chữ ký (Điều 400, 401 BLDS 2015):
 * chưa ký đủ thì chưa giao kết nên hủy; ký đủ thì đã giao kết nên chỉ chấm dứt, kể cả
 * khi chưa có tiền cọc. Khớp khoản 9 Điều 12 và khoản 8 Điều 11 của mẫu hợp đồng.
 * Bản web: frontend/src/features/contracts/lib/cancel-vs-terminate-copy.ts.
 */
export const CANCEL_VS_TERMINATE_CANCEL =
  'Hủy hợp đồng: khi hai bên chưa ký đủ (chưa ai ký hoặc mới một bên ký). Hợp đồng chưa giao kết nên không ai mất hay đền cọc, căn hộ được mở lại cho người khác thuê.'

export const CANCEL_VS_TERMINATE_TERMINATE =
  'Chấm dứt hợp đồng: từ khi hai bên đã ký đủ, dù tiền cọc đã nộp hay chưa. Hợp đồng đã giao kết nên không hủy được nữa, chỉ chấm dứt theo Điều 11. Đã có tiền cọc thì xử lý cọc theo Điều 5 và Điều 11 hợp đồng thuê; đơn phương chấm dứt không có căn cứ luật định có thể phải bồi thường thiệt hại.'

export const CANCEL_VS_TERMINATE_BASIS =
  'Căn cứ: Điều 400 và Điều 401 (hợp đồng giao kết khi bên cuối cùng ký và có hiệu lực ràng buộc), Điều 422 (chấm dứt hợp đồng), Điều 428 (đơn phương chấm dứt thực hiện hợp đồng) Bộ luật Dân sự 2015; khoản 2 Điều 328 (mất hoặc đền cọc chỉ khi đã có cọc); khoản 9 Điều 12 và Điều 11 hợp đồng thuê.'

export const CANCEL_CONFIRM_WARNING =
  'Cảnh báo: hủy hợp đồng không thể hoàn tác. Bên kia được thông báo kèm lý do và căn hộ được mở lại cho người khác thuê. Nếu hai bên đã ký đủ, hệ thống sẽ từ chối việc hủy và bạn chỉ chấm dứt được hợp đồng.'

export const TERMINATE_NOT_CANCEL_WARNING =
  'Lưu ý: đây là chấm dứt hợp đồng đã giao kết, không phải hủy. Hợp đồng chưa ký đủ thì dùng "Hủy hợp đồng" (không ai mất cọc). Chấm dứt không có căn cứ luật định có thể phải bồi thường.'
