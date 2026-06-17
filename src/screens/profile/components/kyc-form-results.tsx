import React from 'react'
import { View, Text, TextInput, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'

interface KYCFormResultsProps {
  form: {
    fullName: string
    cccdNumber: string
    dob: string
    address: string
    gender: string
    nationality: string
    placeOfOrigin: string
  }
  setForm: React.Dispatch<
    React.SetStateAction<{
      fullName: string
      cccdNumber: string
      dob: string
      address: string
      gender: string
      nationality: string
      placeOfOrigin: string
    }>
  >
  cccdUploaded: boolean
  preferredDistrict: string
  setPreferredDistrict: (val: string) => void
  income: string
  setIncome: (val: string) => void
  rooms: number
  setRooms: (val: number) => void
  hasGym: boolean
  setHasGym: (val: boolean) => void
  hasParking: boolean
  setHasParking: (val: boolean) => void
  formatCurrency: (valStr: string) => string
  onClearCccd: () => void
  onSubmit: () => void
}

export function KYCFormResults({
  form,
  setForm,
  cccdUploaded,
  preferredDistrict,
  setPreferredDistrict,
  income,
  setIncome,
  rooms,
  setRooms,
  hasGym,
  setHasGym,
  hasParking,
  setHasParking,
  formatCurrency,
  onClearCccd,
  onSubmit,
}: KYCFormResultsProps): React.ReactElement {
  return (
    <View className="border-t border-border pt-4 gap-4">
      <Text className="font-display font-bold text-xs text-primary uppercase tracking-wider font-semibold">
        Thông tin trích xuất tự động
      </Text>
      <View className="gap-3.5">
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Số CCCD</Text>
          <TextInput
            placeholder="Nhận dạng tự động..."
            value={form.cccdNumber}
            onChangeText={t => setForm({ ...form, cccdNumber: t })}
            className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            keyboardType="numeric"
          />
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Họ và tên</Text>
          <TextInput
            placeholder="Nhận dạng tự động..."
            value={form.fullName}
            onChangeText={t => setForm({ ...form, fullName: t })}
            className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
          />
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Ngày sinh</Text>
            <TextInput
              placeholder="Tự động..."
              value={form.dob}
              onChangeText={t => setForm({ ...form, dob: t })}
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Giới tính</Text>
            <TextInput
              placeholder="Tự động..."
              value={form.gender}
              onChangeText={t => setForm({ ...form, gender: t })}
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            />
          </View>
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Quốc tịch</Text>
            <TextInput
              placeholder="Tự động..."
              value={form.nationality}
              onChangeText={t => setForm({ ...form, nationality: t })}
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Quê quán</Text>
            <TextInput
              placeholder="Tự động..."
              value={form.placeOfOrigin}
              onChangeText={t => setForm({ ...form, placeOfOrigin: t })}
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            />
          </View>
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">
            Địa chỉ thường trú
          </Text>
          <TextInput
            placeholder="Nhận dạng tự động..."
            value={form.address}
            onChangeText={t => setForm({ ...form, address: t })}
            className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
            multiline
            numberOfLines={2}
          />
        </View>
      </View>

      {cccdUploaded ? (
        <View className="gap-4 pt-2 border-t border-border mt-2">
          <Text className="font-display font-bold text-xs text-primary uppercase tracking-wider font-semibold">
            Cấu hình nhu cầu tìm nhà (AI Preferences)
          </Text>
          <View className="gap-1">
            <Text className="font-body text-[10px] text-muted">
              Khu vực ưu tiên
            </Text>
            <View className="flex-row gap-2">
              {['Bình Thạnh', 'Quận 1', 'Quận 2', 'Quận 7'].map(d => (
                <Pressable
                  key={d}
                  onPress={() => setPreferredDistrict(d)}
                  className={`px-3 py-1.5 rounded-xl border ${
                    preferredDistrict === d
                      ? 'bg-primary border-primary'
                      : 'border-border bg-white'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      preferredDistrict === d ? 'text-white' : 'text-fg'
                    }`}
                  >
                    {d}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View className="gap-1">
            <Text className="font-body text-[10px] text-muted">
              Thu nhập tháng:{' '}
              <Text className="text-primary font-bold">
                {formatCurrency(income)}
              </Text>
            </Text>
            <TextInput
              value={income}
              onChangeText={setIncome}
              keyboardType="numeric"
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
              placeholder="Nhập số thu nhập (VND)"
            />
          </View>
          <View className="gap-1">
            <Text className="font-body text-[10px] text-muted">
              Số phòng ngủ
            </Text>
            <View className="flex-row gap-2">
              {[1, 2, 3].map(r => (
                <Pressable
                  key={r}
                  onPress={() => setRooms(r)}
                  className={`flex-1 py-2 rounded-xl border items-center ${
                    rooms === r
                      ? 'bg-primary border-primary'
                      : 'border-border bg-white'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${rooms === r ? 'text-white' : 'text-fg'}`}
                  >
                    {r} PN
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View className="gap-1">
            <Text className="font-body text-[10px] text-muted">
              Tiện ích ưu tiên
            </Text>
            <View className="flex-row gap-4 pt-1.5">
              <Pressable
                onPress={() => setHasGym(!hasGym)}
                className="flex-row items-center gap-1.5"
              >
                <Ionicons
                  name={hasGym ? 'checkbox' : 'square-outline'}
                  size={18}
                  color="#C65A3A"
                />
                <Text className="text-xs font-semibold text-fg">Gym</Text>
              </Pressable>
              <Pressable
                onPress={() => setHasParking(!hasParking)}
                className="flex-row items-center gap-1.5"
              >
                <Ionicons
                  name={hasParking ? 'checkbox' : 'square-outline'}
                  size={18}
                  color="#C65A3A"
                />
                <Text className="text-xs font-semibold text-fg">Bãi đỗ xe</Text>
              </Pressable>
            </View>
          </View>

          <View className="bg-primary-soft/30 border border-primary/10 rounded-xl p-3 mt-2">
            <Text className="font-body text-[10px] text-muted leading-4">
              Thông tin sau khi xác nhận sẽ được tạo mã băm SHA-256 mã hóa lưu
              trữ trên hệ thống bảo mật của TH-PropTech.
            </Text>
          </View>
          <View className="flex-row gap-3 mt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onPress={onClearCccd}
            >
              Chụp lại
            </Button>
            <Button className="flex-1" onPress={onSubmit}>
              Xác nhận & Ký
            </Button>
          </View>
        </View>
      ) : (
        <View className="border border-dashed border-border rounded-xl p-6 items-center justify-center gap-2 bg-surface/5 mt-2">
          <Ionicons name="cloud-upload-outline" size={24} color="#A49389" />
          <Text className="text-[10px] font-bold text-muted">
            Chưa có kết quả OCR
          </Text>
          <Text className="text-[9px] text-muted/80 text-center">
            Hoàn tất tải ảnh CCCD ở trên và nhấn nút Trích xuất.
          </Text>
        </View>
      )}
    </View>
  )
}
