import { useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'

export function KYCScreen(): React.ReactElement {
  const [cccdUploaded, setCccdUploaded] = useState(false)
  const [isOcrLoading, setIsOcrLoading] = useState(false)
  const [kycDone, setKycDone] = useState(false)
  const [txHash, setTxHash] = useState('')

  const [form, setForm] = useState({
    fullName: '',
    cccdNumber: '',
    dob: '',
    address: '',
  })

  const handleUploadCccd = (): void => {
    setIsOcrLoading(true)
    setTimeout(() => {
      setIsOcrLoading(false)
      setCccdUploaded(true)
      setForm({
        fullName: 'NGUYỄN VĂN A',
        cccdNumber: '038096001234',
        dob: '15/08/1996',
        address: '720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
      })
    }, 1500)
  }

  const handleConfirmKyc = (): void => {
    setKycDone(true)
    setTxHash('0x7b8a109a27e3d09a25b18920138d89f2c1e8aa2206b7d912da9')
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header */}
      <View className="flex-row items-center px-5 py-4 border-b border-border bg-surface">
        <Pressable
          onPress={() => router.back()}
          className="h-8 w-8 items-center justify-center rounded-full border border-border bg-white mr-3"
        >
          <Ionicons name="arrow-back" size={18} color="#C65A3A" />
        </Pressable>
        <Text className="font-display font-bold text-lg text-fg">
          Xác minh danh tính KYC
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        className="flex-1"
      >
        {kycDone ? (
          <View className="bg-success-soft border border-success/20 rounded-3xl p-6 items-center gap-4">
            <View className="h-16 w-16 bg-success-soft rounded-full items-center justify-center">
              <Ionicons name="checkmark-circle" size={36} color="#6B8E4E" />
            </View>
            <Text className="font-display font-bold text-lg text-success text-center">
              Xác minh KYC thành công
            </Text>
            <Text className="font-body text-xs text-muted text-center leading-5">
              Hồ sơ định danh của bạn đã được mã hóa và tạo mã băm trên chuỗi
              khối Blockchain.
            </Text>

            <View className="w-full border-t border-border pt-4 gap-2.5">
              <View className="flex-row justify-between items-center">
                <Text className="font-body text-xs text-muted">Họ và tên:</Text>
                <Text className="font-semibold text-xs text-fg">
                  {form.fullName}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="font-body text-xs text-muted">Số CCCD:</Text>
                <Text className="font-semibold text-xs text-fg">
                  {form.cccdNumber}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="font-body text-xs text-muted">Ngày sinh:</Text>
                <Text className="font-semibold text-xs text-fg">
                  {form.dob}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="font-body text-xs text-muted">Địa chỉ:</Text>
                <Text
                  className="font-semibold text-xs text-fg text-right flex-1 ml-4"
                  numberOfLines={2}
                >
                  {form.address}
                </Text>
              </View>
              <View className="flex-row justify-between items-center border-t border-border pt-2.5">
                <Text className="font-body text-xs text-muted">
                  Mã xác thực:
                </Text>
                <Text className="font-mono text-[10px] text-primary truncate max-w-[180px]">
                  {txHash}
                </Text>
              </View>
            </View>

            <Button className="w-full mt-4" onPress={() => router.back()}>
              Quay lại trang cá nhân
            </Button>
          </View>
        ) : (
          <View className="gap-6">
            <View className="gap-1.5">
              <Text className="font-display font-bold text-sm text-fg">
                Xác thực bằng CCCD gắn chip
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                Chụp ảnh hai mặt CCCD bản gốc để hệ thống OCR (Python Server) tự
                động trích xuất dữ liệu của bạn một cách nhanh chóng.
              </Text>
            </View>

            {!cccdUploaded ? (
              <View className="gap-4">
                {isOcrLoading ? (
                  <View className="border-2 border-dashed border-border rounded-3xl p-12 items-center justify-center gap-3 bg-surface-muted/30">
                    <ActivityIndicator size="large" color="#C65A3A" />
                    <Text className="font-body text-xs text-muted">
                      Đang phân tích OCR từ ảnh chụp...
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={handleUploadCccd}
                    className="border-2 border-dashed border-border rounded-3xl p-12 items-center justify-center gap-3 bg-surface-muted/10 active:bg-surface-muted/20"
                  >
                    <Ionicons name="camera" size={32} color="#A49389" />
                    <Text className="font-semibold text-xs text-fg">
                      Chụp hoặc tải ảnh CCCD lên
                    </Text>
                    <Text className="font-body text-[10px] text-muted">
                      Hỗ trợ định dạng PNG, JPG
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View className="gap-4">
                <Text className="font-display font-bold text-xs text-primary uppercase tracking-wider">
                  Thông tin trích xuất tự động
                </Text>

                <View className="gap-3.5">
                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Họ và tên
                    </Text>
                    <TextInput
                      value={form.fullName}
                      onChangeText={text =>
                        setForm({ ...form, fullName: text })
                      }
                      className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
                    />
                  </View>

                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Số CCCD
                    </Text>
                    <TextInput
                      value={form.cccdNumber}
                      onChangeText={text =>
                        setForm({ ...form, cccdNumber: text })
                      }
                      className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
                      keyboardType="numeric"
                    />
                  </View>

                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Ngày sinh
                    </Text>
                    <TextInput
                      value={form.dob}
                      onChangeText={text => setForm({ ...form, dob: text })}
                      className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
                    />
                  </View>

                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Địa chỉ thường trú
                    </Text>
                    <TextInput
                      value={form.address}
                      onChangeText={text => setForm({ ...form, address: text })}
                      className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
                      multiline
                      numberOfLines={2}
                    />
                  </View>
                </View>

                <View className="bg-primary-soft/30 border border-primary/10 rounded-xl p-3">
                  <Text className="font-body text-[10px] text-muted leading-4">
                    Thông tin sau khi xác nhận sẽ được tạo mã băm SHA-256 mã hóa
                    lưu trữ trên hệ thống bảo mật của TH-PropTech. Dữ liệu gốc
                    ảnh sẽ được bảo vệ tuyệt đối.
                  </Text>
                </View>

                <View className="flex-row gap-3 mt-2">
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onPress={() => setCccdUploaded(false)}
                  >
                    Chụp lại
                  </Button>
                  <Button className="flex-1" onPress={handleConfirmKyc}>
                    Xác nhận & Ký
                  </Button>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
