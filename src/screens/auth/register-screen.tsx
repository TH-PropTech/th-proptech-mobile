import { useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { TextField } from '@/shared/ui/text-field'
import { validateRegistration } from '@/domain/validation'

const initialForm = {
  fullName: '',
  phone: '',
  email: '',
  citizenId: '',
  password: '',
  confirmPassword: '',
  acceptedTerms: false,
}

export function RegisterScreen(): React.ReactElement {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)

  const update = (field: keyof typeof form, value: string | boolean): void => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const submit = (): void => {
    const nextErrors = validateRegistration(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitted(true)
  }

  return (
    <AuthShell
      eyebrow="Tạo hồ sơ khách thuê"
      title="Bắt đầu hành trình an tâm."
      description="Thông tin CCCD chỉ phục vụ xác minh KYC và được bảo vệ theo nguyên tắc tối thiểu hóa dữ liệu."
    >
      <View className="gap-4">
        {submitted ? (
          <Notice
            title="Tạo tài khoản thành công"
            message="Bạn có thể đăng nhập và hoàn thiện KYC trong trang cá nhân."
            variant="success"
          />
        ) : null}
        <TextField
          label="Họ và tên"
          value={form.fullName}
          onChangeText={(value) => update('fullName', value)}
          autoComplete="name"
          error={errors.fullName}
        />
        <TextField
          label="Số điện thoại"
          value={form.phone}
          onChangeText={(value) => update('phone', value)}
          keyboardType="phone-pad"
          autoComplete="tel"
          error={errors.phone}
        />
        <TextField
          label="Email"
          value={form.email}
          onChangeText={(value) => update('email', value)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <TextField
          label="CCCD / CMND"
          value={form.citizenId}
          onChangeText={(value) => update('citizenId', value)}
          keyboardType="number-pad"
          maxLength={12}
          error={errors.citizenId}
        />
        <TextField
          label="Mật khẩu"
          value={form.password}
          onChangeText={(value) => update('password', value)}
          secureTextEntry
          error={errors.password}
        />
        <TextField
          label="Xác nhận mật khẩu"
          value={form.confirmPassword}
          onChangeText={(value) => update('confirmPassword', value)}
          secureTextEntry
          error={errors.confirmPassword}
        />
        <View className="flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
          <Text className="flex-1 font-body text-xs leading-5 text-muted">
            Tôi đồng ý Điều khoản sử dụng và Chính sách bảo mật.
          </Text>
          <Switch
            accessibilityLabel="Đồng ý điều khoản sử dụng"
            value={form.acceptedTerms}
            onValueChange={(value) => update('acceptedTerms', value)}
            trackColor={{ false: '#E3D8D0', true: '#F2B66D' }}
            thumbColor={form.acceptedTerms ? '#C65A3A' : '#FFFDF9'}
          />
        </View>
        {errors.acceptedTerms ? (
          <Text className="font-body text-xs text-danger">
            {errors.acceptedTerms}
          </Text>
        ) : null}
        <Button size="lg" onPress={submit}>
          Tạo tài khoản
        </Button>
        <Pressable
          onPress={() => router.back()}
          className="min-h-11 items-center justify-center"
        >
          <Text className="font-semibold text-sm text-primary">
            Quay lại đăng nhập
          </Text>
        </Pressable>
      </View>
    </AuthShell>
  )
}
