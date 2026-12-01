import {
  CANCEL_VS_TERMINATE_BASIS,
  CANCEL_VS_TERMINATE_CANCEL,
  CANCEL_VS_TERMINATE_TERMINATE,
} from './cancel-vs-terminate-copy'

export interface ContractGuideSection {
  id: string
  title: string
  /** Một câu nói khi nào dùng. */
  summary: string
  points: readonly string[]
}

/**
 * Hướng dẫn các trường hợp trong vòng đời hợp đồng. Mọi con số và quy tắc lấy từ
 * backend (rental, contracts, payments); đổi luật ở đó thì phải sửa ở đây.
 */
export const CONTRACT_GUIDE_SECTIONS: readonly ContractGuideSection[] = [
  {
    id: 'draft',
    title: 'Sửa hợp đồng khi còn nháp',
    summary: 'Hai bên thương lượng nội dung trước khi khóa hợp đồng để ký.',
    points: [
      'Chỉ dùng được khi hợp đồng chưa khóa nội dung. Khóa rồi thì chuyển sang "Phụ lục".',
      'Chủ nhà hoặc người thuê đều gửi được "Yêu cầu chỉnh sửa". Bên còn lại là người quyết định, không ai tự duyệt yêu cầu của mình.',
      'Đổi được: tiền thuê, tiền cọc, thời hạn, ngày thanh toán, lãi chậm trả, số ngày báo trước chấm dứt, điều khoản riêng.',
      'Bên kia đồng ý: nội dung mới được ghi vào bản nháp và lưu lịch sử. Từ chối: hợp đồng giữ nguyên. Người gửi có thể hủy.',
      'Mỗi lần chỉ có một yêu cầu đang chờ. Yêu cầu hết hạn sau 7 ngày nếu không ai phản hồi.',
      'Giá trị mới không được vi phạm quy định pháp luật về thuê nhà (lãi chậm trả, số ngày báo trước, tiền cọc).',
    ],
  },
  {
    id: 'cancel-vs-terminate',
    title: 'Hủy hay chấm dứt hợp đồng?',
    summary: 'Mốc phân biệt là chữ ký của hai bên, không phải tiền cọc.',
    points: [
      CANCEL_VS_TERMINATE_CANCEL,
      CANCEL_VS_TERMINATE_TERMINATE,
      CANCEL_VS_TERMINATE_BASIS,
    ],
  },
  {
    id: 'amendment',
    title: 'Muốn thay đổi sau khi đã khóa hoặc đã ký',
    summary: 'Hợp đồng đã khóa nội dung thì không sửa được nữa.',
    points: [
      'Chỉ sửa được bằng "Yêu cầu chỉnh sửa" khi hợp đồng còn là bản nháp, trước khi khóa nội dung.',
      'Muốn đổi điều khoản khi chưa ký đủ: hai bên hủy hợp đồng này, tạo lại hợp đồng mới rồi gửi yêu cầu chỉnh sửa trước khi khóa.',
      'Đã ký đủ thì không hủy được nữa: bên nào muốn rút thì chấm dứt hợp đồng.',
    ],
  },
  {
    id: 'move-in',
    title: 'Nhận nhà (bàn giao vào)',
    summary:
      'Ghi lại tình trạng căn hộ lúc giao chìa khóa, làm căn cứ khi trả nhà.',
    points: [
      'Chủ nhà lập biên bản bàn giao ngay khi cọc đã được xác nhận, không cần chờ khách trả tiền thuê kỳ đầu.',
      'Biên bản ghi chỉ số công tơ và tình trạng đồ đạc. Đây là mốc để so sánh khi trả nhà.',
      'Khách thuê xác nhận, hoặc báo sai lệch. Báo sai lệch không làm biên bản hoàn tất: chủ nhà sửa biên bản (thành bản mới) để khách xác nhận lại.',
      'Chủ nhà đã xác nhận mà khách không xác nhận cũng không báo sai lệch trong 3 ngày thì biên bản tự hoàn tất.',
      'Khoản thanh toán kỳ đầu quá hạn sẽ được đánh dấu quá hạn và báo cho cả hai bên.',
    ],
  },
  {
    id: 'late-rent',
    title: 'Trả tiền thuê chậm và lãi phạt',
    summary: 'Cách hệ thống tính khi hóa đơn tiền thuê trả trễ.',
    points: [
      'Khi hóa đơn tiền thuê được trả trễ, hệ thống tạo một hóa đơn lãi chậm trả riêng.',
      'Công thức: tiền thuê × tỷ lệ %/năm × số ngày trễ ÷ 365. Tỷ lệ lấy từ hợp đồng đã ký; bằng 0 thì không phát sinh lãi.',
      'Tỷ lệ tối đa 20%/năm. Hợp đồng ghi cao hơn thì hệ thống không tính lãi.',
      'Hạn trả khoản lãi là 7 ngày sau ngày trả khoản gốc.',
      'Khách trả trực tiếp cho chủ nhà. Nền tảng không thu hộ, không giữ tiền và không tự trừ.',
      'Chủ nhà có thể miễn khoản lãi, kèm lý do.',
    ],
  },
  {
    id: 'termination',
    title: 'Chấm dứt hợp đồng',
    summary:
      'Chỉ dùng khi hợp đồng đang hiệu lực và bạn là một bên của hợp đồng.',
    points: [
      'Thỏa thuận: hai bên cùng đồng ý. Bên kia đồng ý thì có hiệu lực vào ngày đã chọn; từ chối thì yêu cầu đóng lại.',
      'Đơn phương: gửi thông báo kèm căn cứ pháp lý. Ngày hiệu lực sớm nhất là hôm nay cộng 30 ngày, hoặc số ngày báo trước ghi trong hợp đồng nếu dài hơn.',
      'Văn bản được tạo thành PDF, gắn mã xác thực và lưu vết chống sửa đổi. Bên kia nhận thông báo ngay.',
      'Đến ngày hiệu lực, hệ thống tự chuyển hợp đồng sang "Đã chấm dứt" (chạy mỗi ngày lúc 1 giờ sáng) và miễn các kỳ tiền thuê chưa trả có hạn sau ngày đó.',
      'Người gửi có thể hủy yêu cầu khi chưa có hiệu lực.',
      'Chấm dứt chưa phải là trả nhà: việc bàn giao lại căn hộ và hoàn cọc đi theo các bước bên dưới.',
    ],
  },
  {
    id: 'move-out',
    title: 'Trả nhà (bàn giao ra)',
    summary: 'Chủ nhà kiểm tra căn hộ khi khách trả lại và ghi biên bản.',
    points: [
      'Chủ nhà lập biên bản khi hợp đồng đang hiệu lực hoặc đã chấm dứt, và biên bản nhận nhà đã hoàn tất.',
      'Biên bản ghi từng món đồ là tốt, hư hỏng hay mất (so với lúc nhận nhà) và chỉ số công tơ cuối.',
      'Khách có số ngày phản hồi ghi trong gói thuê để xác nhận hoặc báo sai lệch. Còn sai lệch chưa giải quyết thì khách chưa xác nhận được.',
      'Khách không phản hồi và không báo sai lệch trong hạn thì biên bản tự hoàn tất.',
      'Biên bản đã hoàn tất thì không sửa được nữa.',
    ],
  },
  {
    id: 'deposit',
    title: 'Khấu trừ và hoàn tiền cọc',
    summary:
      'Sau khi biên bản trả nhà hoàn tất, chủ nhà lập bảng khấu trừ rồi hoàn cọc.',
    points: [
      'Chủ nhà lập bảng khấu trừ: mỗi dòng có lý do, số tiền và ảnh chứng từ. Có thể lấy gợi ý điện, nước từ chỉ số công tơ. Bảng không có dòng nào nghĩa là hoàn đủ cọc.',
      'Bảng được gửi cho khách. Khách chấp nhận hoặc phản đối từng dòng; phản đối phải ghi lý do.',
      'Khách không phản hồi trong hạn thì bảng được coi là đã chấp nhận (khách vẫn có thể yêu cầu tranh chấp).',
      'Có dòng bị phản đối thì bảng chuyển sang tranh chấp. Số hoàn tính bằng tiền cọc trừ các khoản chưa bị phản đối.',
      'Khi bảng được chấp nhận, chủ nhà có 7 ngày để hoàn cọc và ghi nhận trên hệ thống. Nền tảng không chuyển tiền và không kiểm chứng giao dịch này.',
      'Hệ thống nhắc trước hạn 1 ngày. Quá hạn mà chưa hoàn, chủ nhà phải trả lãi chậm hoàn 10%/năm trên số còn phải hoàn. Hệ thống chỉ tính và thông báo, hai bên tự thanh toán cho nhau.',
      'Khách xác nhận đã nhận tiền. Không xác nhận trong hạn thì bảng tự đóng.',
    ],
  },
  {
    id: 'dispute',
    title: 'Tranh chấp',
    summary: 'Điều cần nhớ khi hai bên không đồng ý với nhau.',
    points: [
      'Biên bản trả nhà và bảng khấu trừ đều có nút tranh chấp, kèm ghi chú của người gửi. Bên kia được báo ngay.',
      'Nền tảng chỉ lưu chứng cứ (biên bản, ảnh, mã xác thực, lịch sử thao tác chống sửa đổi). Nền tảng không phân xử, không giữ tiền, không tự phạt và không tự đổi số tiền.',
      'Hai bên tự thương lượng với nhau. Hồ sơ bằng chứng của hợp đồng có thể xuất ra để hai bên dùng khi cần.',
    ],
  },
]
