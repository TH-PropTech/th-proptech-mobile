import React, { useState } from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  TextInput,
  Modal,
  TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'

interface HandbookArticle {
  id: string
  title: string
  content: string[]
}

interface HandbookCategory {
  id: string
  title: string
  desc: string
  icon: keyof typeof Ionicons.glyphMap
  articles: HandbookArticle[]
}

const HANDBOOK_DATA: HandbookCategory[] = [
  {
    id: 'services',
    title: 'Sản phẩm & Dịch vụ',
    desc: 'Giải pháp thuê nhà và quản lý căn hộ thông minh tích hợp Blockchain.',
    icon: 'cube-outline',
    articles: [
      {
        id: 'smart-contract',
        title: 'Hợp đồng thông minh Smart Contract',
        content: [
          'Hợp đồng số thông minh (Smart Contract / Chaincode) là cốt lõi trong hệ thống giao dịch của TH-PropTech, chạy trực tiếp trên nền tảng mạng Hyperledger Fabric, giúp tự động hóa và tối ưu toàn bộ tiến trình thuê nhà từ lúc đặt cọc cho đến khi kết thúc thời hạn thuê.',
          '• Không thể chỉnh sửa đơn phương: Mọi điều khoản sau khi được ký số bằng chứng chỉ Fabric CA X.509 đều được mã hóa, tạo mã băm (hash) và lưu trực tiếp lên hệ thống hợp đồng Hyperledger Fabric (proptech-channel), ngăn chặn hoàn toàn việc sửa đổi đơn phương hoặc gian lận từ cả hai phía.',
          '• Thực thi tự động: Tự động giám sát luồng tiền đặt cọc ký quỹ tại Techcombank, tự động đối chiếu lịch sử đóng tiền phòng định kỳ và ghi nhận trạng thái hóa đơn ngay lập tức khi phát hiện dòng tiền chuyển khoản hợp lệ từ hệ thống ngân hàng liên kết.',
          '• Giải quyết tranh chấp minh bạch: Do toàn bộ dữ liệu lịch sử đóng tiền, nhật ký tương tác và các điều kiện phạt hợp đồng được lưu vết vĩnh viễn trên hệ thống Fabric, cơ quan pháp lý dễ dàng đối chiếu và xử lý tranh chấp nhanh chóng nếu có.',
          'Lưu ý quan trọng: Vui lòng bảo mật tuyệt đối thông tin đăng nhập và mã PIN xác thực chữ ký số Fabric CA X.509 cá nhân của bạn. Đây là danh tính chữ ký số mật mã duy nhất của bạn trên hệ thống và không thể thay thế tùy tiện nếu bị lộ.',
        ],
      },
      {
        id: 'ai-recommender',
        title: 'Hệ thống gợi ý AI gợi ý căn hộ',
        content: [
          'Hệ thống AI đề xuất căn hộ thông minh của TH-PropTech giúp khách thuê nhanh chóng tìm được nơi ở lý tưởng dựa trên nhu cầu thực tế và thói quen sinh hoạt.',
          '• Cơ chế hoạt động của thuật toán: Hệ thống AI của chúng tôi kết hợp hai phương pháp học máy phổ biến là Collaborative Filtering (gợi ý dựa trên hành vi của người dùng có chung sở thích) và Content-Based Filtering (gợi ý dựa trên thuộc tính cụ thể của căn hộ).',
          '• Các thông số phân tích: Hệ thống sẽ phân tích dữ liệu lịch sử tìm kiếm, tầm giá mong muốn, vị trí làm việc, diện tích sử dụng, hướng ban công và các tiện ích ưu tiên của bạn để đưa ra điểm số tương thích (Match Score) cao nhất.',
        ],
      },
    ],
  },
  {
    id: 'payments',
    title: 'Thanh toán & Giao dịch',
    desc: 'Hướng dẫn thanh toán tiền đặt cọc ký quỹ và tiền thuê căn hộ qua ngân hàng.',
    icon: 'card-outline',
    articles: [
      {
        id: 'payment-guide',
        title: 'Hướng dẫn thanh toán và ký quỹ bảo chứng',
        content: [
          'TH-PropTech hoạt động theo mô hình sàn giao dịch và quản lý bất động sản thông minh. Hệ thống không lưu giữ hay quản lý tiền trực tiếp của bạn dưới dạng ví điện tử nội bộ. Thay vào đó, toàn bộ dòng tiền thanh toán và ký quỹ đặt cọc đều được liên kết trực tiếp qua ngân hàng đối tác (Techcombank) và được giám sát tự động bằng hệ thống Fabric.',
          '• Bước 1: Nhận mã thanh toán Techcombank: Khi có yêu cầu đóng tiền nhà hoặc đóng tiền đặt cọc ký quỹ, hệ thống sẽ tự động khởi tạo mã QR chuyển khoản chính xác của Techcombank.',
          '• Bước 2: Thực hiện chuyển khoản ngân hàng: Bạn sử dụng ứng dụng Mobile Banking của bất kỳ ngân hàng nào quét mã QR hoặc chuyển khoản đúng số tiền đến số tài khoản được cung cấp.',
          '• Bước 3: Tự động ghi nhận giao dịch: Cổng thanh toán Techcombank sẽ phản hồi trạng thái giao dịch tức thì về hệ thống. Fabric Transaction Manager sẽ tự động bắt sự kiện và ghi nhận lịch sử thanh toán này vào hệ thống Hyperledger Fabric.',
          '• Bước 4: Trạng thái ký quỹ bảo chứng: Đối với tiền đặt cọc ký quỹ, số tiền này sẽ được khóa bảo chứng tại tài khoản phong tỏa của ngân hàng Techcombank dưới sự giám sát của hệ thống Fabric để đảm bảo không bên nào có thể rút ra cho đến khi hợp đồng kết thúc.',
        ],
      },
      {
        id: 'blockchain-invoice',
        title: 'Cách kiểm tra giao dịch trên hệ thống Fabric',
        content: [
          'Mỗi giao dịch thanh toán thành công thông qua ngân hàng liên kết sẽ sinh ra một mã giao dịch Hyperledger Fabric duy nhất (TxID) trên hệ thống hợp đồng Hyperledger Fabric của TH-PropTech.',
          '• Hướng dẫn tra cứu chi tiết giao dịch:\n1. Truy cập mục Lịch sử hóa đơn trong giao diện cá nhân hoặc giao diện quản lý hợp đồng.\n2. Mỗi hóa đơn đã thanh toán thành công sẽ đi kèm một mã giao dịch TxID có dạng chuỗi băm mật mã.\n3. Bạn có thể nhấp trực tiếp vào TxID để xem thông tin chi tiết được xuất trực tiếp từ hệ thống Fabric, bao gồm: Ngày giờ chính xác, Họ tên danh tính người gửi (Tenant Fabric CA), người nhận (Landlord Fabric CA) và số tiền VND được Techcombank xác nhận.',
          '• Giá trị bảo chứng của hệ thống Hyperledger Fabric: Hệ thống sử dụng mô hình đồng thuận giữa các thành viên mạng lưới (bao gồm ngân hàng Techcombank và các tổ chức vận hành). Điều này đảm bảo lịch sử thanh toán tiền nhà và tiền đặt cọc của bạn là bất biến, không thể bị tẩy xóa hay sửa đổi bởi bất kỳ cá nhân nào, đóng vai trò là bằng chứng pháp lý đanh thép nhất để bảo vệ quyền lợi của hai bên.',
        ],
      },
    ],
  },
  {
    id: 'posting',
    title: 'Đăng tin & Quy định',
    desc: 'Cách đăng tin cho thuê căn hộ, định giá tài sản và quy trình kiểm duyệt.',
    icon: 'create-outline',
    articles: [
      {
        id: 'post-mobile',
        title: 'Hướng dẫn đăng tin trên điện thoại',
        content: [
          'Đăng tin cho thuê căn hộ trực tiếp trên ứng dụng TH-PropTech giúp bạn tối ưu hóa thao tác chụp ảnh và kiểm soát thông tin mọi lúc mọi nơi:',
          '• Bước 1: Đăng nhập tài khoản chủ nhà và xác thực danh tính KYC (bắt buộc) để tin đăng có huy hiệu "Chính chủ", giúp tăng độ tin cậy.',
          '• Bước 2: Nhấn chọn biểu tượng Đăng bài mới hoặc quản lý tin đăng trên thiết bị di động.',
          '• Bước 3: Điền đầy đủ thông tin về căn hộ (địa chỉ, giá thuê, số tiền đặt cọc), tải ảnh chụp thực tế hoặc nhập liên kết VR Tour 360°.',
          '• Bước 4: Nhấn gửi kiểm duyệt. Đội ngũ kỹ thuật viên TH-PropTech sẽ đối soát dữ liệu thực tế và phê duyệt hiển thị tin đăng trong vòng 2 giờ làm việc.',
        ],
      },
    ],
  },
  {
    id: 'vrtour',
    title: 'Tham quan VR Tour 360°',
    desc: 'Cách sử dụng tính năng xem phòng từ xa qua hình ảnh 360° chân thực.',
    icon: 'aperture-outline',
    articles: [
      {
        id: 'vrtour-guide',
        title: 'Xem phòng qua VR Tour 360°',
        content: [
          'Công nghệ VR Tour của TH-PropTech mang lại trải nghiệm xem phòng từ xa chân thực lên đến 98% so với thực tế, tiết kiệm tối đa thời gian di chuyển của khách thuê và chủ nhà.',
          '• Cách xem VR Tour 360°: Trên tin đăng căn hộ, nhấn nút "Xem VR Tour 360°". Bạn có thể xoay điện thoại hoặc vuốt màn hình để di chuyển qua các góc phòng khác nhau của căn hộ để xem toàn diện kết cấu phòng.',
        ],
      },
    ],
  },
  {
    id: 'policies',
    title: 'Chính sách & Điều khoản',
    desc: 'Điều khoản dịch vụ, cơ chế xử lý tranh chấp và chính sách bảo mật dữ liệu.',
    icon: 'shield-checkmark-outline',
    articles: [
      {
        id: 'terms-of-service',
        title: 'Điều khoản dịch vụ TH-PropTech',
        content: [
          'Chào mừng bạn đến với TH-PropTech. Khi sử dụng ứng dụng, bạn đồng ý với các điều khoản giao dịch số và bảo chứng ký quỹ ngân hàng của chúng tôi:',
          '• Trách nhiệm thanh toán: Khách thuê có nghĩa vụ thanh toán tiền nhà đúng hạn quy định trên hợp đồng điện tử thông qua ngân hàng liên kết Techcombank.',
          '• Ràng buộc ký quỹ: Khoản tiền cọc ký quỹ được giữ tại Techcombank là khoản cam kết thực thi hợp đồng. Tiền chỉ được giải tỏa hoàn trả hoặc bồi thường khi có chữ ký đồng thuận từ cả hai bên hoặc theo phán quyết của bên thứ ba giám sát mạng lưới.',
        ],
      },
    ],
  },
]

export function TabHandbook(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedArticle, setSelectedArticle] =
    useState<HandbookArticle | null>(null)
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null)

  const handleCategoryPress = (catId: string): void => {
    setExpandedCatId(prev => (prev === catId ? null : catId))
  }

  // Filter handbook categories & articles based on search query
  const filteredHandbook = HANDBOOK_DATA.map(cat => {
    const matchedArticles = cat.articles.filter(art =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    return { ...cat, articles: matchedArticles }
  }).filter(cat => cat.articles.length > 0)

  return (
    <View className="flex-1 gap-4">
      {/* Search Bar */}
      <View className="relative">
        <View className="absolute top-3.5 left-3 z-10">
          <Ionicons name="search" size={16} color="#A49389" />
        </View>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Tìm kiếm cẩm nang, quy định..."
          placeholderTextColor="#A49389"
          className="w-full bg-white border border-border rounded-xl py-2.5 pl-10 pr-4 font-body text-xs text-fg shadow-sm"
        />
        {searchQuery ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            className="absolute right-3.5 top-3.5"
          >
            <Ionicons name="close-circle" size={16} color="#A49389" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Guide Lists */}
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="gap-3">
          {filteredHandbook.map(cat => {
            const isExpanded =
              expandedCatId === cat.id || searchQuery.trim().length > 0
            return (
              <View
                key={cat.id}
                className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm"
              >
                {/* Category Header */}
                <Pressable
                  onPress={() => handleCategoryPress(cat.id)}
                  className="flex-row items-center gap-3 p-4 active:bg-surface-muted"
                >
                  <View className="h-10 w-10 rounded-xl bg-primary-soft items-center justify-center">
                    <Ionicons name={cat.icon} size={20} color="#C65A3A" />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="font-display font-bold text-sm text-fg">
                      {cat.title}
                    </Text>
                    <Text
                      className="font-body text-[10px] text-muted leading-relaxed"
                      numberOfLines={1}
                    >
                      {cat.desc}
                    </Text>
                  </View>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#7A6A61"
                  />
                </Pressable>

                {/* Sub Articles */}
                {isExpanded && (
                  <View className="border-t border-border/60 bg-surface px-4 py-2">
                    {cat.articles.map((art, idx) => (
                      <Pressable
                        key={art.id}
                        onPress={() => setSelectedArticle(art)}
                        className={`flex-row items-center justify-between py-3 ${
                          idx < cat.articles.length - 1
                            ? 'border-b border-border/40'
                            : ''
                        } active:opacity-75`}
                      >
                        <View className="flex-row items-center gap-2 flex-1 pr-4">
                          <Ionicons
                            name="document-text-outline"
                            size={14}
                            color="#7A6A61"
                          />
                          <Text
                            className="font-body text-xs text-fg font-semibold"
                            numberOfLines={1}
                          >
                            {art.title}
                          </Text>
                        </View>
                        <Ionicons
                          name="arrow-forward"
                          size={12}
                          color="#A49389"
                        />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>

      {/* Article Detail Modal */}
      <Modal
        visible={!!selectedArticle}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedArticle(null)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-3xl max-h-[80%] p-6 gap-4 shadow-lg">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between border-b border-border/60 pb-3">
              <Text
                className="font-display font-bold text-sm text-fg flex-1 mr-4"
                numberOfLines={1}
              >
                {selectedArticle?.title}
              </Text>
              <TouchableOpacity onPress={() => setSelectedArticle(null)}>
                <Ionicons name="close" size={22} color="#7A6A61" />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              className="flex-1 mt-1"
            >
              <View className="gap-4 pb-6">
                {selectedArticle?.content.map((paragraph, index) => {
                  const isNote = paragraph.startsWith('Lưu ý quan trọng:')
                  if (isNote) {
                    return (
                      <View
                        key={index}
                        className="bg-primary-soft/40 border border-primary/20 p-4 rounded-xl mt-2"
                      >
                        <Text className="font-body text-xs text-primary leading-5 font-bold mb-1">
                          Lưu ý quan trọng:
                        </Text>
                        <Text className="font-body text-xs text-primary leading-5">
                          {paragraph.replace('Lưu ý quan trọng:', '').trim()}
                        </Text>
                      </View>
                    )
                  }
                  return (
                    <Text
                      key={index}
                      className="font-body text-xs text-fg leading-6"
                    >
                      {paragraph}
                    </Text>
                  )
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}
