import { Ionicons } from '@expo/vector-icons'

export interface HandbookArticle {
  id: string
  title: string
  content: string[]
}

export interface HandbookCategory {
  id: string
  title: string
  desc: string
  icon: keyof typeof Ionicons.glyphMap
  articles: HandbookArticle[]
}

export const HANDBOOK_DATA: HandbookCategory[] = [
  {
    id: 'services',
    title: 'Sản phẩm và Dịch vụ',
    desc: 'Giải pháp thuê nhà thông minh, tham quan phòng 3D trực quan và gợi ý AI.',
    icon: 'cube-outline',
    articles: [
      {
        id: 'smart-contract',
        title: 'Hợp đồng thông minh Smart Contract',
        content: [
          'Hợp đồng số thông minh (Smart Contract) là bản cam kết điện tử giữa khách thuê và chủ nhà được quản lý tập trung và băm dữ liệu lưu trữ trực tiếp lên mạng lưới Blockchain Hyperledger Fabric.',
          '• Tính bất biến tuyệt đối: Khi hợp đồng được hai bên bấm xác nhận bằng chữ ký số thông qua mã PIN bảo mật, hệ thống sẽ tính toán mã băm SHA-256 (contractHash) và ghi nhận lên sổ cái Blockchain. Không ai có quyền sửa đổi hay tẩy xóa nội dung hợp đồng này.',
          '• Thực thi tự động: Hệ thống tự động theo dõi lịch đóng tiền phòng và đối soát hóa đơn mà không cần chủ nhà hoặc ban quản trị xác nhận thủ công, giảm thiểu sai sót đối chiếu.',
          'Lưu ý quan trọng: Hợp đồng đã ký số sẽ có hiệu lực pháp lý tức thì và được lưu vết bất biến. Người dùng cần kiểm tra kỹ các thông tin về giá thuê, tiền cọc trước khi nhập mã PIN xác nhận.',
        ],
      },
      {
        id: 'ai-recommender',
        title: 'Hệ thống gợi ý AI căn hộ',
        content: [
          'Hệ thống tích hợp thuật toán phân lớp Naïve Bayes để học hỏi từ hồ sơ người dùng, mức thu nhập khai báo và lịch sử tương tác để tự động đề xuất những căn phòng phù hợp nhất.',
          '• Đánh giá tương thích Match Score: Điểm số Match Score dưới dạng tỷ lệ phần trăm (%) thể hiện độ khớp của căn hộ với phong cách sống của bạn trên 3 phương diện chính là Vị trí di chuyển, Tài chính cá nhân và Tiện ích đính kèm.',
          '• Trực quan hóa dữ liệu: Biểu đồ phân tích cụ thể các thông số giúp người dùng dễ dàng đưa ra quyết định mà không cần duyệt thủ công hàng trăm tin đăng khác nhau.',
        ],
      },
      {
        id: 'vrtour-guide',
        title: 'Xem phòng qua VR Tour 360 độ và Walk Mode',
        content: [
          'Tính năng xem phòng 3D tích hợp WebGL cho phép người dùng tham quan toàn diện căn hộ thực tế ngay trên thiết bị di động mà không cần di chuyển trực tiếp.',
          '• Chế độ di chuyển Walk Mode: Người dùng sử dụng các phím di chuyển trên bàn phím ảo hoặc nhấn đúp để robot tự di chuyển. Tốc độ đi bộ mặc định của robot được giới hạn ở mức 0.032 để tránh gây chóng mặt, khi giữ phím Shift sẽ tăng tốc chạy lên 0.065.',
          '• Camera chống xuyên tường: Camera góc nhìn thứ ba (T3) được giới hạn khoảng cách bám sát robot ở mức 2.2 để ngăn hiện tượng camera đi xuyên qua vách kính, tường hành lang hẹp hoặc cửa sổ căn hộ.',
          '• Dịch chuyển nhanh Teleport: Người dùng có thể chọn các điểm teleport thiết lập sẵn trên HUD như Vườn mái Podium, Cầu đi bộ, Hồ bơi Tháp Trái, hoặc Sân thượng để quan sát nhanh không gian.',
          '• Thuyết minh giọng nói AI: Hệ thống tự động phát âm thanh thuyết minh giới thiệu chi tiết về thông số kỹ thuật căn hộ khi người dùng kích hoạt tham quan.',
        ],
      },
    ],
  },
  {
    id: 'security',
    title: 'Định danh và Bảo mật',
    desc: 'Xác thực tài khoản bằng căn cước công dân và chữ ký số VNPT SmartCA.',
    icon: 'shield-checkmark-outline',
    articles: [
      {
        id: 'kyc-info',
        title: 'Định danh tài khoản eKYC',
        content: [
          'Xác thực định danh eKYC giúp xác minh chính xác danh tính người dùng, loại bỏ tài khoản ảo, tin đăng lừa đảo và đáp ứng đầy đủ điều kiện pháp lý để ký kết hợp đồng số.',
          '• Đối chiếu OCR ảnh chụp CCCD: Hệ thống yêu cầu người dùng tải lên hình ảnh rõ nét 2 mặt thẻ CCCD để tự động trích xuất các trường thông tin cơ bản bao gồm Số CCCD, Họ tên, Ngày sinh lên biểu mẫu.',
          '• Xác thực sinh trắc học khuôn mặt: Người dùng thực hiện quét khuôn mặt qua camera trước bằng cách nháy mắt, mỉm cười và xoay đầu chậm để đối chiếu độ trùng khớp sinh trắc học với ảnh thẻ CCCD.',
          '• Lưu vết Blockchain: Mã hash của hồ sơ eKYC sau khi được phê duyệt thành công sẽ được ghi nhận lên Blockchain Hyperledger Fabric, cập nhật trạng thái tài khoản thành Verified.',
        ],
      },
      {
        id: 'fabric-ca-cert',
        title: 'Kích hoạt Chữ ký số VNPT SmartCA',
        content: [
          'Chữ ký số tích hợp qua nhà cung cấp VNPT SmartCA đại diện cho danh tính pháp lý của bạn khi ký kết các văn bản thỏa thuận trên môi trường điện tử.',
          '• Đăng ký chứng thư số: Tài khoản sau khi hoàn thành eKYC thành công sẽ liên kết trực tiếp với dịch vụ chứng thư số cá nhân VNPT SmartCA, hiển thị mã số seri và thời hạn hiệu lực chứng thư.',
          '• Xác thực mã PIN bảo mật: Người dùng tự tạo mã PIN bảo mật 6 số để bảo vệ chữ ký số. Khi ký kết hợp đồng thuê nhà, mã PIN này được dùng để xác nhận lệnh ký số hợp pháp.',
          'Lưu ý quan trọng: Tuyệt đối không chia sẻ mã PIN chữ ký số VNPT SmartCA hoặc mã xác thực Smart OTP cho bất kỳ ai để tránh rủi ro bị giả mạo chữ ký.',
        ],
      },
      {
        id: 'policy-privacy',
        title: 'Quyền riêng tư và Bảo mật dữ liệu',
        content: [
          'Quy chế bảo mật thông tin cá nhân của người dùng và các cam kết lưu trữ an toàn dữ liệu trên hệ thống TH-PropTech.',
          '• Mã hóa dữ liệu AES-256: Toàn bộ ảnh CCCD và sinh trắc học khuôn mặt đều được tự động mã hóa trước khi lưu trữ vào cơ sở dữ liệu MongoDB, ngăn chặn tuyệt đối các truy cập trái phép.',
          '• Quyền xóa tài khoản: Người dùng có toàn quyền yêu cầu xóa tài khoản vĩnh viễn, hệ thống sẽ thực hiện thu hồi chứng chỉ số và xóa sạch thông tin giấy tờ tùy thân khỏi hệ thống lưu trữ.',
        ],
      },
    ],
  },
  {
    id: 'payments',
    title: 'Thanh toán và Giao dịch',
    desc: 'Theo dõi hóa đơn tiền thuê nhà hàng tháng và kiểm tra sổ cái giao dịch.',
    icon: 'card-outline',
    articles: [
      {
        id: 'payment-guide',
        title: 'Hướng dẫn thanh toán hóa đơn tiền thuê',
        content: [
          'Các hóa đơn tiền thuê nhà định kỳ hàng tháng được quản lý tập trung và phân loại theo các trạng thái thanh toán rõ ràng.',
          '• Theo dõi trạng thái công nợ: Hóa đơn gồm 3 trạng thái là Chưa thanh toán (unpaid), Đã thanh toán (paid), và Quá hạn (overdue) tương ứng với thời hạn quy định trên hợp đồng.',
          '• Ghi nhận thanh toán: Khi người dùng thanh toán tiền nhà qua chuyển khoản, mã băm giao dịch (txHash) của giao dịch được cập nhật trực tiếp vào chi tiết hóa đơn để lưu vết kiểm toán.',
        ],
      },
      {
        id: 'blockchain-invoice',
        title: 'Tra cứu giao dịch trên sổ cái Hyperledger Fabric',
        content: [
          'Mỗi lần hóa đơn được cập nhật trạng thái đã thanh toán kèm txHash, hệ thống sẽ tự động đồng bộ ghi nhật ký BlockchainLog lên mạng lưới Hyperledger Fabric.',
          '• Cách tra cứu: Tại màn hình Lịch sử hóa đơn, chạm vào dòng mã băm giao dịch (txHash) để mở trang thông tin tra cứu chi tiết sổ cái Blockchain.',
          '• Thông tin hiển thị: Biên lai Blockchain hiển thị chính xác ngày giờ thực tế nộp tiền, số tiền, và chữ ký số xác nhận không thể tẩy xóa hay sửa đổi.',
        ],
      },
    ],
  },
  {
    id: 'posting',
    title: 'Đăng tin và Quy định',
    desc: 'Quy trình kiểm duyệt tin đăng căn hộ dành cho chủ nhà và quy định xử phạt.',
    icon: 'create-outline',
    articles: [
      {
        id: 'post-mobile',
        title: 'Hướng dẫn chủ nhà đăng tin trên điện thoại',
        content: [
          'Quy trình đăng bài viết cho thuê căn hộ đơn giản dành cho chủ nhà trực tiếp bằng máy ảnh điện thoại di động.',
          '• Khai báo thông số kỹ thuật: Chủ nhà phải nhập đầy đủ các thông số chi tiết của căn hộ bao gồm Hướng nhà, Hướng ban công, Tình trạng bàn giao nội thất, Thời gian dọn vào, Đơn giá điện và đơn giá nước.',
          '• Định vị GPS tự động: Bật định vị định vị GPS khi chụp ảnh các góc phòng thực tế để hệ thống tự động điền vị trí căn hộ lên bản đồ, tránh đăng sai địa chỉ.',
          '• Trạng thái kiểm duyệt: Tin đăng mới ở dạng Chờ duyệt (pending). Khi nhân viên kiểm duyệt (Staff) xác nhận thông tin thực tế khớp đúng, tin đăng chuyển sang Được duyệt (available) và tự động gắn cờ xác thực chính chủ isVerified thành true.',
        ],
      },
      {
        id: 'policy-blacklist',
        title: 'Quy định xử phạt tin ảo và Blacklist',
        content: [
          'Để bảo vệ khách thuê khỏi các chiêu trò lừa đảo cọc hoặc đăng thông tin giá ảo, hệ thống áp dụng cơ chế xử phạt nghiêm khắc.',
          '• Báo cáo vi phạm: Người dùng phát hiện tin đăng giá sai sự thật hoặc ảnh giả có thể nhấn nút Báo cáo vi phạm để yêu cầu ban quản trị xác minh.',
          '• Tước quyền đăng tin: Tài khoản chủ nhà vi phạm sẽ bị khóa quyền đăng bài trong vòng 30 ngày và chuyển trạng thái tin đăng sang Tạm ẩn (unavailable) hoặc Cần cập nhật (updating).',
          '• Đưa vào danh sách đen (Blacklist): Các hành vi gian lận cố tình chiếm đoạt tiền cọc sẽ bị lưu vết vĩnh viễn vào danh sách đen Blacklist trên Blockchain và tước quyền truy cập tài khoản vĩnh viễn.',
        ],
      },
      {
        id: 'policy-fees',
        title: 'Chính sách biểu phí dịch vụ',
        content: [
          'Chính sách biểu phí giao dịch minh bạch của TH-PropTech áp dụng cho các hoạt động đăng tin và thuê căn hộ chung cư.',
          '• Đăng tin cho thuê — Miễn phí 100%: Chủ nhà có thể tự do đăng tin cho thuê căn hộ, tải lên hình ảnh 360° VR, thông số tiện ích và giá cả hoàn toàn miễn phí.',
          '• Phí dịch vụ giao dịch: Hệ thống chỉ thu phí dịch vụ khi có giao dịch thuê nhà thành công. Chi phí giao dịch được tính toán trực tiếp dựa trên hợp đồng thuê được ký kết chính thức.',
          '• Thanh toán bảo mật: Hỗ trợ tự động khấu trừ hoặc thanh toán an toàn thông qua hợp đồng thông minh Blockchain Smart Contract cực kỳ nhanh chóng và an toàn.',
        ],
      },
    ],
  },
]
