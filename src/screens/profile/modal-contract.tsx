import React from 'react'
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Property } from './types'

export interface ModalContractProps {
  visible: boolean
  onClose: () => void
  role: 'tenant' | 'landlord'
  contractViewOnly: boolean
  activeProperty: Property
  handleSignContract: () => void
}

export function ModalContract({
  visible,
  onClose,
  role,
  contractViewOnly,
  activeProperty,
  handleSignContract,
}: ModalContractProps): React.ReactElement {
  const handleDownloadPdf = (): void => {
    Alert.alert('Thành công', 'Đã tải file hợp đồng PDF về máy điện thoại.')
  }

  const handleSign = (): void => {
    onClose()
    handleSignContract()
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[80%]">
          <View className="flex-row justify-between items-center border-b border-border pb-3">
            <View className="flex-1 pr-2">
              <Text className="font-display font-bold text-sm text-fg">
                {contractViewOnly ? 'Hợp đồng đã ký' : 'Hợp đồng điện tử'}
              </Text>
              <Text className="text-[9px] text-muted">
                Mã số:{' '}
                {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
              </Text>
            </View>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={20} color="#2B211E" />
            </Pressable>
          </View>

          {contractViewOnly && (
            <View className="bg-success-soft border border-success/20 rounded-xl p-2.5 flex-row items-center gap-2">
              <Ionicons name="checkmark-circle" size={16} color="#6B8E4E" />
              <View className="flex-1">
                <Text className="font-bold text-[9px] text-success">
                  Hợp đồng đã được ký số bởi cả hai bên
                </Text>
                <Text className="text-[8px] text-muted leading-3">
                  Chứng chỉ Fabric CA X.509 • Đã đồng thuận & ghi nhận vào hệ
                  thống hợp đồng
                </Text>
              </View>
            </View>
          )}

          <ScrollView
            className="flex-1 bg-surface-muted/30 border border-border rounded-xl p-3.5 gap-3"
            showsVerticalScrollIndicator
          >
            <Text className="font-bold text-center text-xs">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </Text>
            <Text className="font-bold text-center text-[10px] -mt-2.5">
              Độc lập - Tự do - Hạnh phúc
            </Text>
            <View className="h-px bg-border/60 my-1" />

            <Text className="font-bold text-center text-xs">
              HỢP ĐỒNG THUÊ CĂN HỘ CHUNG CƯ
            </Text>

            <Text className="font-bold text-[10px] mt-2 uppercase">
              BÊN CHO THUÊ (BÊN A): LÊ HOÀNG MINH
            </Text>
            <Text className="text-[10px] text-muted">
              Số CCCD: 012093005678 - Nơi cấp: Cục Cảnh sát Quản lý Hành chính
              về Trật tự Xã hội
            </Text>
            <Text className="text-[10px] text-muted">
              Địa chỉ thường trú: 100 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh,
              TP.HCM
            </Text>

            <Text className="font-bold text-[10px] mt-2 uppercase">
              BÊN THUÊ (BÊN B): NGUYỄN VĂN A
            </Text>
            <Text className="text-[10px] text-muted">
              Số CCCD: 038096001234 - Nơi cấp: Cục Cảnh sát Quản lý Hành chính
              về Trật tự Xã hội
            </Text>
            <Text className="text-[10px] text-muted">
              Địa chỉ thường trú: 720A Điện Biên Phủ, Phường 22, Bình Thạnh,
              TP.HCM
            </Text>

            <Text className="font-bold text-[10px] mt-2">
              ĐIỀU 1: ĐỐI TƯỢNG HỢP ĐỒNG
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              Bên A đồng ý cho Bên B thuê căn hộ chung cư tọa lạc tại:{' '}
              {role === 'tenant'
                ? 'Vinhomes Central Park - Căn hộ #102'
                : activeProperty.name}
              . Diện tích sử dụng: 75 m² bao gồm 2 phòng ngủ đầy đủ nội thất cơ
              bản.
            </Text>

            <Text className="font-bold text-[10px] mt-2">
              ĐIỀU 2: THỜI HẠN VÀ GIÁ THUÊ
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              2.1 Thời hạn thuê là 12 tháng, bắt đầu từ ngày 15/06/2026 đến ngày
              15/06/2027.
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              2.2 Giá thuê căn hộ cố định trong suốt thời gian hợp đồng là:{' '}
              {role === 'tenant'
                ? '18.000.000đ'
                : activeProperty.price.toLocaleString() + 'đ'}
              /tháng.
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              2.3 Tiền đặt cọc bảo đảm là:{' '}
              {role === 'tenant'
                ? '18.000.000đ'
                : activeProperty.price.toLocaleString() + 'đ'}
              , khoản tiền này được khóa ký quỹ bảo chứng tại ngân hàng
              Techcombank dưới sự giám sát của hệ thống Fabric.
            </Text>

            <Text className="font-bold text-[10px] mt-2">
              ĐIỀU 3: QUYỀN VÀ NGHĨA VỤ CỦA CÁC BÊN
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              3.1 Bên A có trách nhiệm bàn giao căn hộ và trang thiết bị đúng
              hiện trạng thỏa thuận, hỗ trợ khai báo tạm trú và sửa chữa các sự
              cố lỗi khách quan lớn.
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              3.2 Bên B phải thanh toán tiền nhà đúng hạn (trước ngày 5 hàng
              tháng), giữ gìn tài sản chung, không được tự ý sửa đổi kiến trúc
              khi chưa có sự đồng ý bằng văn bản của Bên A.
            </Text>

            <Text className="font-bold text-[10px] mt-2">
              ĐIỀU 4: PHƯƠNG THỨC GIẢI QUYẾT TRANH CHẤP
            </Text>
            <Text className="text-[10px] text-muted leading-4">
              Mọi tranh chấp phát sinh sẽ được ưu tiên giải quyết thông qua
              thương lượng. Trong trường hợp không thể thỏa thuận, dữ liệu hành
              trình băm mã hóa trên hệ thống của TH-PropTech sẽ được sử dụng làm
              bằng chứng số đối chiếu pháp lý.
            </Text>

            {contractViewOnly && (
              <View className="border-t border-border/60 pt-3 mt-3 gap-2">
                <Text className="font-bold text-center text-[10px]">
                  CHỮ KÝ SỐ CÁC BÊN
                </Text>
                <View className="flex-row gap-2">
                  <View className="flex-1 border border-success/20 bg-success-soft/20 rounded-lg p-2 gap-1">
                    <Text className="font-bold text-[9px] text-center">
                      BÊN CHO THUÊ (A)
                    </Text>
                    <Text className="text-[10px] font-bold text-primary text-center italic">
                      Lê Hoàng Minh
                    </Text>
                    <Text className="text-[7px] text-muted text-center font-mono">
                      org1.landlord.le_hoang_minh
                    </Text>
                    <View className="flex-row items-center justify-center gap-0.5">
                      <Ionicons
                        name="checkmark-circle"
                        size={9}
                        color="#6B8E4E"
                      />
                      <Text className="text-[8px] text-success font-bold">
                        Đã ký X.509
                      </Text>
                    </View>
                  </View>
                  <View className="flex-1 border border-success/20 bg-success-soft/20 rounded-lg p-2 gap-1">
                    <Text className="font-bold text-[9px] text-center">
                      BÊN THUÊ (B)
                    </Text>
                    <Text className="text-[10px] font-bold text-primary text-center italic">
                      Nguyễn Văn A
                    </Text>
                    <Text className="text-[7px] text-muted text-center font-mono">
                      org1.tenant.nguyen_van_a
                    </Text>
                    <View className="flex-row items-center justify-center gap-0.5">
                      <Ionicons
                        name="checkmark-circle"
                        size={9}
                        color="#6B8E4E"
                      />
                      <Text className="text-[8px] text-success font-bold">
                        Đã ký X.509
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {contractViewOnly ? (
            <View className="flex-row gap-3">
              <Pressable
                onPress={handleDownloadPdf}
                className="bg-surface border border-border rounded-xl py-2.5 flex-1 items-center flex-row justify-center gap-1"
              >
                <Ionicons name="download-outline" size={14} color="#2B211E" />
                <Text className="font-bold text-xs text-fg">Tải xuống PDF</Text>
              </Pressable>
              <Pressable
                onPress={onClose}
                className="bg-primary rounded-xl py-2.5 flex-1 items-center"
              >
                <Text className="font-bold text-xs text-white">Đóng lại</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View className="bg-primary-soft/40 border border-primary/20 p-2.5 rounded-xl gap-1">
                <Text className="font-bold text-[9px] text-primary uppercase">
                  Xác thực mật mã Fabric CA
                </Text>
                <Text className="text-[9px] text-muted leading-3">
                  Ký số bằng chứng chỉ X.509 sẽ tiến hành mã hóa thông tin hợp
                  đồng neo lên hệ thống Hyperledger Fabric (proptech-channel).
                </Text>
              </View>

              <View className="flex-row gap-3">
                <Pressable
                  onPress={onClose}
                  className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
                >
                  <Text className="font-bold text-xs text-fg">Đóng lại</Text>
                </Pressable>
                <Pressable
                  onPress={handleSign}
                  className="bg-primary rounded-xl py-2.5 flex-1 items-center"
                >
                  <Text className="font-bold text-xs text-white">
                    Ký số Fabric
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}
