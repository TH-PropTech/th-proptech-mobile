import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { Notice } from '@/shared/ui/notice'
import { apiClient } from '@/shared/api/api-client'

export function ForgotPasswordScreen(): React.ReactElement {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSendOtp = async (): Promise<void> => {
    if (!email) {
      setErrorMessage('Vui lòng nhập email.')
      return
    }
    setErrorMessage('')
    setMessage('')
    setLoading(true)

    try {
      await apiClient.post('/auth/forgot-password/request', { email })
      setMessage('Mã OTP khôi phục mật khẩu đã được gửi tới email của bạn.')
      setSent(true)
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Yêu cầu gửi OTP thất bại.'
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (): Promise<void> => {
    if (!otp) {
      setErrorMessage('Vui lòng nhập mã OTP.')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.')
      return
    }
    setErrorMessage('')
    setMessage('')
    setLoading(true)

    try {
      await apiClient.post('/auth/forgot-password/reset', {
        email,
        otp,
        newPassword,
      })
      setMessage(
        'Đặt lại mật khẩu thành công! Đang chuyển hướng về trang đăng nhập...'
      )
      setTimeout(() => {
        router.replace('/(auth)/login')
      }, 2000)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Đặt lại mật khẩu thất bại. Vui lòng kiểm tra lại OTP.'
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Khôi phục mật khẩu"
      title="Đặt lại mật khẩu của bạn."
      description="Nhập email đã đăng ký tài khoản để nhận mã OTP và tạo mật khẩu mới."
    >
      <View className="gap-4">
        {message ? <Notice title={message} variant="success" /> : null}
        {errorMessage ? <Notice title={errorMessage} variant="danger" /> : null}

        {sent ? (
          <>
            <TextField
              label="Mã OTP (6 chữ số)"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              hint="Nhập mã OTP gồm 6 chữ số gửi về email."
            />
            <TextField
              label="Mật khẩu mới"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            <TextField
              label="Xác nhận mật khẩu mới"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            <Button size="lg" loading={loading} onPress={handleResetPassword}>
              Đặt lại mật khẩu
            </Button>
            <Pressable
              onPress={() => {
                setSent(false)
                setOtp('')
                setMessage('')
                setErrorMessage('')
              }}
              className="min-h-11 items-center justify-center"
            >
              <Text className="font-semibold text-xs text-muted">
                Quay lại nhập email
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <TextField
              label="Email đã đăng ký"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Button size="lg" loading={loading} onPress={handleSendOtp}>
              Gửi mã OTP khôi phục
            </Button>
          </>
        )}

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
