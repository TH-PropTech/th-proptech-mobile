import React, { useState, useEffect } from 'react'
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Property } from './types'
import { getAuthToken } from '@/shared/api/api-client'
import Constants from 'expo-constants'

const getDevHostIp = (): string | null => {
  if (!__DEV__) return null
  const hostUri = Constants.expoConfig?.hostUri
  return hostUri ? (hostUri.split(':')[0] ?? null) : null
}

const devIp = getDevHostIp()

const API_HOST =
  (devIp ? `http://${devIp}:3001/api/v1` : null) ||
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:3001/api/v1'
    : 'http://localhost:3001/api/v1')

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
  const [signerStep, setSignerStep] = useState<
    'document' | 'webcam' | 'success'
  >('document')
  const [isVerifying, setIsVerifying] = useState(false)
  const [selfiePreview, setSelfiePreview] = useState('')

  useEffect(() => {
    if (visible) {
      setSignerStep('document')
      setSelfiePreview('')
      setIsVerifying(false)
    }
  }, [visible])

  const handleDownloadPdf = (): void => {
    Alert.alert('Thành công', 'Đã tải file hợp đồng PDF về máy điện thoại.')
  }

  const simulateSelfie = (): void => {
    setSelfiePreview(
      'https://viscomsolution.com/wp-content/uploads/2020/07/facemon2.jpg'
    )
  }

  const handleVerifySigner = async (): Promise<void> => {
    if (!selfiePreview) {
      Alert.alert(
        'Lỗi',
        'Vui lòng chụp ảnh chân dung selfie để xác thực người ký!'
      )
      return
    }

    setIsVerifying(true)
    try {
      const contractId =
        activeProperty.id && activeProperty.id.length === 24
          ? activeProperty.id
          : '658c149d5a892b112c3d4e5f'

      const token = getAuthToken()
      const formData = new FormData()
      formData.append('portraitImages', {
        uri: selfiePreview,
        name: 'signer.jpg',
        type: 'image/jpeg',
      } as unknown as Blob)
      formData.append('role', role)

      const response = await fetch(
        `${API_HOST}/contracts/${contractId}/verify-signer`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData?.message || 'Xác thực khuôn mặt thất bại')
      }

      const data = await response.json()
      if (data.verified) {
        setSignerStep('success')
        setTimeout(() => {
          onClose()
          handleSignContract()
        }, 2000)
      } else {
        Alert.alert(
          'Thất bại',
          'Khuôn mặt người ký không khớp với CCCD trong hồ sơ KYC!'
        )
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Lỗi kết nối máy chủ xác thực'
      Alert.alert('Thất bại', errMsg)
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[80%]">
          <View className="flex-row justify-between items-center border-b border-border pb-3">
            <View className="flex-1 pr-2">
              <Text className="font-display font-bold text-sm text-fg">
                {contractViewOnly
                  ? 'Hợp đồng đã ký'
                  : signerStep === 'webcam'
                    ? 'Xác thực người ký hợp đồng'
                    : 'Hợp đồng điện tử'}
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

          {signerStep === 'document' && (
            <>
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
                  Số CCCD: 012093005678 - Nơi cấp: Cục Cảnh sát Quản lý Hành
                  chính về Trật tự Xã hội
                </Text>
                <Text className="text-[10px] text-muted">
                  Địa chỉ thường trú: 100 Nguyễn Hữu Cảnh, Phường 22, Bình
                  Thạnh, TP.HCM
                </Text>

                <Text className="font-bold text-[10px] mt-2 uppercase">
                  BÊN THUÊ (BÊN B): NGUYỄN VĂN A
                </Text>
                <Text className="text-[10px] text-muted">
                  Số CCCD: 038096001234 - Nơi cấp: Cục Cảnh sát Quản lý Hành
                  chính về Trật tự Xã hội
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
                  . Diện tích sử dụng: 75 m² bao gồm 2 phòng ngủ đầy đủ nội thất
                  cơ bản.
                </Text>

                <Text className="font-bold text-[10px] mt-2">
                  ĐIỀU 2: THỜI HẠN VÀ GIÁ THUÊ
                </Text>
                <Text className="text-[10px] text-muted leading-4">
                  2.1 Thời hạn thuê là 12 tháng, bắt đầu từ ngày 15/06/2026 đến
                  ngày 15/06/2027.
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
                  3.1 Bên A có trách nhiệm bàn giao căn hộ và trang thiết bị
                  đúng hiện trạng thỏa thuận, hỗ trợ khai báo tạm trú và sửa
                  chữa các sự cố lỗi khách quan lớn.
                </Text>
                <Text className="text-[10px] text-muted leading-4">
                  3.2 Bên B phải thanh toán tiền nhà đúng hạn (trước ngày 5 hàng
                  tháng), giữ gìn tài sản chung, không được tự ý sửa đổi kiến
                  trúc khi chưa có sự đồng ý bằng văn bản của Bên A.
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
                        <Text className="text-[10px] font-bold text-[#9F3F2A] text-center italic">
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
                        <Text className="text-[10px] font-bold text-[#9F3F2A] text-center italic">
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
                    <Ionicons
                      name="download-outline"
                      size={14}
                      color="#2B211E"
                    />
                    <Text className="font-bold text-xs text-fg">
                      Tải xuống PDF
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={onClose}
                    className="bg-[#9F3F2A] rounded-xl py-2.5 flex-1 items-center"
                  >
                    <Text className="font-bold text-xs text-white">
                      Đóng lại
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <View className="bg-orange-50 border border-orange-200 p-2.5 rounded-xl gap-1">
                    <Text className="font-bold text-[9px] text-[#9F3F2A] uppercase">
                      Yêu cầu xác minh danh tính
                    </Text>
                    <Text className="text-[9px] text-slate-500 leading-3">
                      Để thực hiện ký số bằng Fabric CA, bạn cần đối khớp khuôn
                      mặt qua webcam để xác nhận danh tính.
                    </Text>
                  </View>

                  <View className="flex-row gap-3">
                    <Pressable
                      onPress={onClose}
                      className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
                    >
                      <Text className="font-bold text-xs text-fg">
                        Đóng lại
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setSignerStep('webcam')}
                      className="bg-[#9F3F2A] rounded-xl py-2.5 flex-1 items-center"
                    >
                      <Text className="font-bold text-xs text-white">
                        Ký số Fabric
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </>
          )}

          {signerStep === 'webcam' && (
            <View className="flex-1 items-center justify-center gap-5">
              <Text className="text-xs text-slate-500 text-center font-sans px-6">
                Vui lòng chụp ảnh selfie chân dung để so khớp với hồ sơ KYC đã
                lưu trữ.
              </Text>

              <View className="h-40 w-40 rounded-full overflow-hidden border-4 border-[#9F3F2A]/30 bg-slate-50 items-center justify-center shadow-inner relative">
                {selfiePreview ? (
                  <Image
                    source={{ uri: selfiePreview }}
                    style={{
                      width: '100%',
                      height: '100%',
                      resizeMode: 'cover',
                    }}
                  />
                ) : (
                  <Ionicons name="camera-outline" size={36} color="#A49389" />
                )}
                {!selfiePreview && (
                  <View className="absolute inset-2 border-2 border-dashed border-[#9F3F2A]/50 rounded-full" />
                )}
              </View>

              <Pressable
                onPress={simulateSelfie}
                className="flex-row items-center justify-center gap-1 py-1.5 px-4 rounded-lg border border-border bg-white active:bg-slate-50"
              >
                <Ionicons name="camera" size={13} color="#9F3F2A" />
                <Text className="text-[11px] font-bold text-fg">
                  Chụp ảnh selfie
                </Text>
              </Pressable>

              {isVerifying ? (
                <View className="items-center justify-center gap-1.5">
                  <ActivityIndicator size="small" color="#9F3F2A" />
                  <Text className="text-[10px] font-bold text-slate-500">
                    Đang đối khớp sinh trắc học...
                  </Text>
                </View>
              ) : (
                <View className="flex-row gap-3 w-full pt-4 border-t border-slate-100">
                  <Pressable
                    onPress={() => setSignerStep('document')}
                    className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
                  >
                    <Text className="font-bold text-xs text-fg">Quay lại</Text>
                  </Pressable>
                  <Pressable
                    disabled={!selfiePreview}
                    onPress={handleVerifySigner}
                    className="rounded-xl py-2.5 flex-1 items-center"
                    style={{
                      backgroundColor: selfiePreview ? '#9F3F2A' : '#cbd5e1',
                    }}
                  >
                    <Text className="font-bold text-xs text-white">
                      Xác thực người ký
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}

          {signerStep === 'success' && (
            <View className="flex-1 items-center justify-center gap-4 py-8">
              <View className="h-14 w-14 rounded-full bg-emerald-50 border-2 border-emerald-200 items-center justify-center">
                <Ionicons name="checkmark" size={32} color="#6B8E4E" />
              </View>
              <Text className="font-display font-bold text-sm text-emerald-800">
                XÁC THỰC KHUÔN MẶT TRÙNG KHỚP!
              </Text>
              <Text className="text-xs text-slate-500 text-center font-sans px-8 leading-4">
                Đang kích hoạt chữ ký số X.509 và đẩy dữ liệu hợp đồng lên
                Hyperledger Fabric Ledger...
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  )
}
