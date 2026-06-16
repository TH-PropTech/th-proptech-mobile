import { useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { TextField } from '@/shared/ui/text-field'
import { validateRegistration } from '@/domain/validation'
import { apiClient } from '@/shared/api/api-client'

const initialForm = {
  fullName: '',
  phone: '',
  email: '',
  citizenId: '',
  password: '',
  confirmPassword: '',
  acceptedTerms: false,
  role: 'tenant' as 'tenant' | 'landlord',
}

export function RegisterScreen(): React.ReactElement {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [isOtpSent, setIsOtpSent] = useState(false)
  const [otp, setOtp] = useState('')

  const update = (field: keyof typeof form, value: string | boolean): void => {
    setForm(current => ({ ...current, [field]: value }))
  }

  const submit = async (): Promise<void> => {
    setErrorMsg('')
    setSuccess(false)

    const nextErrors = validateRegistration(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    try {
      await apiClient.post('/auth/signup/request-otp', {
        email: form.email,
        phone: form.phone,
      })
      setIsOtpSent(true)
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Yêu cầu gửi OTP đăng ký thất bại.'
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyAndRegister = async (): Promise<void> => {
    setErrorMsg('')
    setSuccess(false)

    if (!otp || otp.length < 6) {
      setErrorMsg('Vui lòng nhập đầy đủ mã OTP 6 chữ số.')
      return
    }

    setLoading(true)
    try {
      await apiClient.post('/auth/signup', {
        email: form.email,
        phone: form.phone,
        password: form.password,
        fullName: form.fullName,
        role: form.role,
        otp,
      })

      setSuccess(true)
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(global as any).showWelcomeModal = true
      } catch {
        // Ignored
      }
      setTimeout(() => {
        router.back()
      }, 2000)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Xác thực OTP thất bại. Vui lòng kiểm tra lại.'
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async (): Promise<void> => {
    setErrorMsg('')
    setSuccess(false)
    setLoading(true)

    try {
      await apiClient.post('/auth/signup/request-otp', {
        email: form.email,
        phone: form.phone,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gửi lại OTP thất bại.'
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  if (isOtpSent) {
    return (
      <AuthShell
        eyebrow="Xác thực Email"
        title="Xác thực Đăng ký"
        description={`Mã OTP xác thực đã được gửi đến email ${form.email}. Vui lòng nhập mã để hoàn tất đăng ký.`}
      >
        <View className="gap-4">
          {success ? (
            <Notice
              title="Đăng ký thành công"
              message="Đang chuyển hướng về trang đăng nhập..."
              variant="success"
            />
          ) : null}
          {errorMsg ? (
            <Notice
              title="Xác thực thất bại"
              message={errorMsg}
              variant="danger"
            />
          ) : null}

          <TextField
            label="Mã xác thực OTP (6 chữ số)"
            value={otp}
            onChangeText={value => setOtp(value.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={6}
          />

          <Button size="lg" loading={loading} onPress={handleVerifyAndRegister}>
            Xác nhận & Hoàn tất
          </Button>

          <Pressable
            onPress={handleResendOtp}
            disabled={loading}
            className="min-h-11 items-center justify-center opacity-80"
          >
            <Text className="font-semibold text-sm text-primary">
              Gửi lại mã OTP
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setIsOtpSent(false)
              setOtp('')
              setErrorMsg('')
            }}
            className="min-h-11 items-center justify-center"
          >
            <Text className="font-semibold text-sm text-muted">
              Quay lại chỉnh sửa thông tin
            </Text>
          </Pressable>
        </View>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="Tạo hồ sơ khách thuê"
      title="Bắt đầu hành trình an tâm."
      description="Thông tin cá nhân được mã hóa và bảo mật tuyệt đối phục vụ xác minh danh tính."
    >
      <View className="gap-4">
        {success ? (
          <Notice
            title="Tạo tài khoản thành công"
            message="Thư chào mừng đã gửi về email. Đang chuyển hướng về trang đăng nhập..."
            variant="success"
          />
        ) : null}
        {errorMsg ? (
          <Notice
            title="Đăng ký thất bại"
            message={errorMsg}
            variant="danger"
          />
        ) : null}

        <TextField
          label="Họ và tên"
          value={form.fullName}
          onChangeText={value => update('fullName', value)}
          autoComplete="name"
          error={errors.fullName}
        />
        <TextField
          label="Số điện thoại"
          value={form.phone}
          onChangeText={value => update('phone', value)}
          keyboardType="phone-pad"
          autoComplete="tel"
          error={errors.phone}
        />
        <TextField
          label="Email"
          value={form.email}
          onChangeText={value => update('email', value)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <TextField
          label="CCCD / CMND"
          value={form.citizenId}
          onChangeText={value => update('citizenId', value)}
          keyboardType="number-pad"
          maxLength={12}
          error={errors.citizenId}
        />
        <TextField
          label="Mật khẩu"
          value={form.password}
          onChangeText={value => update('password', value)}
          secureTextEntry
          error={errors.password}
        />
        <TextField
          label="Xác nhận mật khẩu"
          value={form.confirmPassword}
          onChangeText={value => update('confirmPassword', value)}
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
            onValueChange={value => update('acceptedTerms', value)}
            trackColor={{ false: '#E3D8D0', true: '#F2B66D' }}
            thumbColor={form.acceptedTerms ? '#C65A3A' : '#FFFDF9'}
          />
        </View>
        {errors.acceptedTerms ? (
          <Text className="font-body text-xs text-danger">
            {errors.acceptedTerms}
          </Text>
        ) : null}
        <Button size="lg" loading={loading} onPress={submit}>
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
