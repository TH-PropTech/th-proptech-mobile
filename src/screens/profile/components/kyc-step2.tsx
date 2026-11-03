import * as React from 'react'
import { View, Text, Pressable, TextInput } from 'react-native'
import { Button } from '@/shared/ui/button'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { validateKycForm } from '../lib/kyc-form-validation'
import { KycAddressField } from './kyc-address-field'
import { KycDateField } from './kyc-date-field'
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
  // Errors appear only after the first submit attempt, then stay live while the user fixes them.
  const [attempted, setAttempted] = React.useState(false)
  const currentYear = React.useMemo(() => new Date().getFullYear(), [])
  const errors = attempted ? validateKycForm(form) : {}
  const hasErrors = Object.keys(errors).length > 0

  const handleSubmit = (): void => {
    if (Object.keys(validateKycForm(form)).length > 0) {
      setAttempted(true)
      return
    }
    handleConfirmKycAndSubmit()
  }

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
            accessibilityLabel="Họ và tên"
            className={`border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold${errors.fullName ? ' border-danger' : ''}`}
          />
          {errors.fullName ? (
            <Text
              accessibilityRole="alert"
              className="text-[11px] font-semibold text-danger"
            >
              {errors.fullName}
            </Text>
          ) : null}
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Số CCCD</Text>
          <TextInput
            value={form.cccdNumber}
            onChangeText={t => setForm(prev => ({ ...prev, cccdNumber: t }))}
            accessibilityLabel="Số CCCD"
            className={`border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold${errors.cccdNumber ? ' border-danger' : ''}`}
            keyboardType="number-pad"
          />
          {errors.cccdNumber ? (
            <Text
              accessibilityRole="alert"
              className="text-[11px] font-semibold text-danger"
            >
              {errors.cccdNumber}
            </Text>
          ) : null}
        </View>
        <KycDateField
          label="Ngày sinh"
          value={form.dob}
          onChange={dob => setForm(prev => ({ ...prev, dob }))}
          minYear={1900}
          maxYear={currentYear}
          error={errors.dob}
        />
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Giới tính</Text>
          <View className="flex-row gap-2">
            {['Nam', 'Nữ'].map(option => (
              <ChoiceChip
                key={option}
                label={option}
                selected={form.gender === option}
                onPress={() => setForm(prev => ({ ...prev, gender: option }))}
              />
            ))}
          </View>
          {errors.gender ? (
            <Text
              accessibilityRole="alert"
              className="text-[11px] font-semibold text-danger"
            >
              {errors.gender}
            </Text>
          ) : null}
        </View>
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Quốc tịch</Text>
          <TextInput
            value={form.nationality}
            onChangeText={t => setForm(prev => ({ ...prev, nationality: t }))}
            accessibilityLabel="Quốc tịch"
            className={`border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold${errors.nationality ? ' border-danger' : ''}`}
          />
          {errors.nationality ? (
            <Text
              accessibilityRole="alert"
              className="text-[11px] font-semibold text-danger"
            >
              {errors.nationality}
            </Text>
          ) : null}
        </View>
        <KycAddressField
          label="Quê quán"
          value={form.placeOfOrigin}
          onChange={placeOfOrigin =>
            setForm(prev => ({ ...prev, placeOfOrigin }))
          }
        />
        <KycAddressField
          label="Nơi thường trú"
          withWard
          value={form.address}
          onChange={address => setForm(prev => ({ ...prev, address }))}
          error={errors.address}
        />
        <KycDateField
          label="Ngày cấp"
          value={form.issueDate}
          onChange={issueDate => setForm(prev => ({ ...prev, issueDate }))}
          minYear={1990}
          maxYear={currentYear}
          error={errors.issueDate}
        />
        <View className="gap-1">
          <Text className="font-body text-[10px] text-muted">Nơi cấp</Text>
          <TextInput
            value={form.placeOfIssue}
            onChangeText={t => setForm(prev => ({ ...prev, placeOfIssue: t }))}
            accessibilityLabel="Nơi cấp"
            className={`border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold${errors.placeOfIssue ? ' border-danger' : ''}`}
          />
          {errors.placeOfIssue ? (
            <Text
              accessibilityRole="alert"
              className="text-[11px] font-semibold text-danger"
            >
              {errors.placeOfIssue}
            </Text>
          ) : null}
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

      {attempted && hasErrors ? (
        <Text
          accessibilityRole="alert"
          className="text-[11px] font-semibold text-danger"
        >
          Vui lòng kiểm tra lại các trường được đánh dấu đỏ.
        </Text>
      ) : null}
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
          onPress={handleSubmit}
        >
          Xác nhận & Nộp
        </Button>
      </View>
    </View>
  )
}
