import * as React from 'react'
import { View, Text, Pressable, TextInput } from 'react-native'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/cn'

interface KycStep2Props {
  form: {
    fullName: string
    cccdNumber: string
    dob: string
    address: string
    gender: string
    nationality: string
    placeOfOrigin: string
    issueDate: string
    placeOfIssue: string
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
      issueDate: string
      placeOfIssue: string
    }>
  >
  preferredDistrict: string
  setPreferredDistrict: (val: string) => void
  income: string
  setIncome: (val: string) => void
  formatCurrency: (val: string) => string
  setCurrentStep: (step: 1 | 2 | 3) => void
  handleConfirmKycAndSubmit: () => void
}

export function KycStep2({
  form,
  setForm,
  preferredDistrict,
  setPreferredDistrict,
  income,
  setIncome,
  formatCurrency,
  setCurrentStep,
  handleConfirmKycAndSubmit,
}: KycStep2Props): React.ReactElement {
  return (
    <View className="gap-5">
      <View className="gap-1.5">
        <Text className="font-display font-bold text-sm text-fg">
          Bước 3: Xác nhận thông tin eKYC
        </Text>
        <Text className="font-body text-xs text-muted leading-5">
          Vui lòng xác nhận các thông tin trích xuất OCR trùng khớp trước khi
          gửi hồ sơ chờ nhân viên phê duyệt.
        </Text>
      </View>

      {/* OCR Form Fields */}
      <View className="gap-3 bg-white p-4 border border-border rounded-2xl shadow-sm">
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Họ và tên</Text>
          <TextInput
            value={form.fullName}
            onChangeText={t => setForm(prev => ({ ...prev, fullName: t }))}
            className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
          />
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Số CCCD</Text>
          <TextInput
            value={form.cccdNumber}
            onChangeText={t => setForm(prev => ({ ...prev, cccdNumber: t }))}
            className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
          />
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Ngày sinh</Text>
            <TextInput
              value={form.dob}
              onChangeText={t => setForm(prev => ({ ...prev, dob: t }))}
              className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Giới tính</Text>
            <TextInput
              value={form.gender}
              onChangeText={t => setForm(prev => ({ ...prev, gender: t }))}
              className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
            />
          </View>
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Quốc tịch</Text>
          <TextInput
            value={form.nationality}
            onChangeText={t => setForm(prev => ({ ...prev, nationality: t }))}
            className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
          />
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Quê quán</Text>
          <TextInput
            value={form.placeOfOrigin}
            onChangeText={t => setForm(prev => ({ ...prev, placeOfOrigin: t }))}
            className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
          />
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">
            Nơi thường trú
          </Text>
          <TextInput
            value={form.address}
            onChangeText={t => setForm(prev => ({ ...prev, address: t }))}
            className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
            multiline
          />
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Ngày cấp</Text>
            <TextInput
              value={form.issueDate}
              onChangeText={t => setForm(prev => ({ ...prev, issueDate: t }))}
              className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-body text-[10px] text-muted">Nơi cấp</Text>
            <TextInput
              value={form.placeOfIssue}
              onChangeText={t =>
                setForm(prev => ({ ...prev, placeOfIssue: t }))
              }
              className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold"
            />
          </View>
        </View>
      </View>

      {/* AI Preferences */}
      <View className="gap-3 bg-white p-4 border border-border rounded-2xl shadow-sm">
        <Text className="font-display font-bold text-xs text-[#9F3F2A] uppercase">
          Cấu hình nhu cầu (AI Preferences)
        </Text>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">
            Khu vực thuê ưu tiên
          </Text>
          <View className="flex-row gap-1.5 flex-wrap">
            {['Bình Thạnh', 'Quận 1', 'Quận 2', 'Quận 7'].map(d => (
              <Pressable
                key={d}
                onPress={() => setPreferredDistrict(d)}
                className={cn(
                  'px-3 py-1 rounded-full border',
                  preferredDistrict === d
                    ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                    : 'border-border bg-white'
                )}
              >
                <Text
                  className={cn(
                    'text-[9px] font-bold',
                    preferredDistrict === d ? 'text-white' : 'text-fg'
                  )}
                >
                  {d}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">
            Thu nhập:{' '}
            <Text className="text-[#9F3F2A] font-bold">
              {formatCurrency(income)}
            </Text>
          </Text>
          <TextInput
            value={income}
            onChangeText={setIncome}
            keyboardType="numeric"
            className="border border-border rounded-xl px-3 py-1.5 text-xs text-fg bg-slate-50/50 font-semibold"
          />
        </View>
      </View>

      <View className="flex-row gap-3 pt-2">
        <Button
          variant="secondary"
          className="flex-1 py-2.5 rounded-xl"
          onPress={() => setCurrentStep(2)}
        >
          Quay lại
        </Button>
        <Button
          className="flex-1 py-2.5 rounded-xl bg-[#9F3F2A]"
          onPress={handleConfirmKycAndSubmit}
        >
          Xác nhận & Nộp
        </Button>
      </View>
    </View>
  )
}
