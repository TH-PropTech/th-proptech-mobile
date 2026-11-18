import type { HelpTipEntry } from '@/shared/ui/help-tip'

/** Ghi chú "khi nào được làm gì" cho hợp đồng; cùng nội dung với bản web. */
export const CONTRACT_HELP = {
  changeRequest: {
    title: 'Yêu cầu chỉnh sửa hợp đồng nháp',
    body: 'Dùng để hai bên thương lượng nội dung khi hợp đồng còn là bản nháp.',
    points: [
      'Khi nào: chỉ khi hợp đồng chưa khóa nội dung. Đã khóa, đang chờ ký hoặc đang hiệu lực thì dùng "Phụ lục".',
      'Ai gửi: chủ nhà hoặc người thuê. Bên còn lại là người quyết định.',
      'Đổi được: tiền thuê, tiền cọc, thời hạn, ngày thanh toán, lãi chậm trả, số ngày báo trước chấm dứt, điều khoản riêng.',
      'Bên kia đồng ý: nội dung mới được ghi vào bản nháp và lưu lại lịch sử thay đổi. Từ chối: hợp đồng giữ nguyên.',
      'Mỗi lần chỉ có một yêu cầu đang chờ. Người gửi có thể rút yêu cầu; không ai tự duyệt yêu cầu của mình.',
      'Yêu cầu hết hạn sau 7 ngày nếu không có phản hồi, và không được vi phạm quy định pháp luật về thuê nhà.',
    ],
  },
  amendment: {
    title: 'Phụ lục và phiên bản thương mại',
    body: 'Dùng để đổi giá thuê hoặc điều khoản riêng sau khi hợp đồng đã khóa nội dung.',
    points: [
      'Khi nào: hợp đồng đã khóa, đã ký hoặc đang hiệu lực. Hợp đồng còn nháp thì dùng "Yêu cầu chỉnh sửa".',
      'Hợp đồng gốc không bị sửa. Phụ lục là văn bản riêng, đi kèm hợp đồng.',
      'Phụ lục chỉ có hiệu lực khi đủ chữ ký hai bên và tới ngày áp dụng.',
      'Bên còn lại có thể từ chối; phụ lục chưa ký có thể hủy.',
    ],
  },
  termination: {
    title: 'Chấm dứt hợp đồng',
    body: 'Chỉ dùng được khi hợp đồng đang hiệu lực và bạn là một bên của hợp đồng.',
    points: [
      'Thỏa thuận: hai bên cùng đồng ý chấm dứt. Bên kia đồng ý thì có hiệu lực vào ngày đã chọn; từ chối thì yêu cầu đóng lại.',
      'Đơn phương: gửi thông báo kèm căn cứ pháp lý. Ngày hiệu lực sớm nhất là hôm nay cộng 30 ngày, hoặc số ngày báo trước ghi trong hợp đồng nếu dài hơn.',
      'Văn bản được tạo thành PDF, gắn mã xác thực và lưu vết chống sửa đổi. Bên kia nhận thông báo ngay.',
      'Đến ngày hiệu lực, hệ thống tự chuyển hợp đồng sang "Đã chấm dứt" (chạy mỗi ngày lúc 1 giờ sáng) và miễn các kỳ tiền thuê chưa trả có hạn sau ngày đó.',
      'Việc trả nhà, quyết toán và hoàn cọc vẫn thực hiện ở bước "Trả nhà & hoàn cọc".',
      'Người gửi có thể hủy yêu cầu khi chưa có hiệu lực.',
    ],
  },
} as const satisfies Record<string, HelpTipEntry>
