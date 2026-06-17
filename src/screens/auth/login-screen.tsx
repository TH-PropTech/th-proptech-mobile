import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { Notice } from '@/shared/ui/notice'
import { validateLogin } from '@/domain/validation'
import { useApp } from '@/hooks/use-app'
import {
  apiClient,
  setAuthToken,
  setRefreshToken,
} from '@/shared/api/api-client'

type LoginMode = 'password' | 'otp'

interface LoginResponse {
  accessToken: string
  refreshToken: string
  user: {
    name?: string
    email: string
    phone?: string
    kycStatus?: 'not-started' | 'pending' | 'verified'
    roles?: string[]
  }
}

export function LoginScreen(): React.ReactElement {
  const { signIn } = useApp()
  const [mode, setMode] = useState<LoginMode>('password')
  const [email, setEmail] = useState('minhanh@example.com')
  const [password, setPassword] = useState('password123')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleLogin = async (): Promise<void> => {
    setErrors({})
    setMessage('')

    if (mode === 'password') {
      const nextErrors = validateLogin({ email, password })
      setErrors(nextErrors)
      if (Object.keys(nextErrors).length > 0) return

      setLoading(true)
      try {
        const response = await apiClient.post<LoginResponse>('/auth/login', {
          emailOrPhone: email,
          password,
        })

        // Chỉ cho phép đăng nhập vai trò khách thuê hoặc chủ nhà trên thiết bị di động
        const isUserRole =
          response.user.roles?.includes('tenant') ||
          response.user.roles?.includes('landlord')
        if (response.user.roles && !isUserRole) {
          setErrors({
            email:
              'Tài khoản nhân viên/admin không được phép đăng nhập trên di động.',
          })
          return
        }

        setAuthToken(response.accessToken)
        setRefreshToken(response.refreshToken)
        signIn({
          fullName: response.user.name || 'Thành viên TH',
          email: response.user.email,
          phone: response.user.phone || '',
          kycStatus: response.user.kycStatus || 'not-started',
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Đăng nhập thất bại.'
        setErrors({ email: msg })
      } finally {
        setLoading(false)
      }
    } else {
      if (!email) {
        setErrors({ email: 'Vui lòng nhập email.' })
        return
      }

      if (!otp) {
        // Step 1: Request OTP
        setLoading(true)
        try {
          await apiClient.post('/auth/login-otp/request', { email })
          setMessage('Mã OTP đăng nhập đã được gửi tới email của bạn.')
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Gửi OTP thất bại.'
          setErrors({ email: msg })
        } finally {
          setLoading(false)
        }
      } else {
        // Step 2: Verify OTP
        setLoading(true)
        try {
          const response = await apiClient.post<LoginResponse>(
            '/auth/login-otp/verify',
            {
              email,
              otp,
            }
          )

          // Chỉ cho phép đăng nhập vai trò khách thuê hoặc chủ nhà trên thiết bị di động
          const isUserRole =
            response.user.roles?.includes('tenant') ||
            response.user.roles?.includes('landlord')
          if (response.user.roles && !isUserRole) {
            setErrors({
              otp: 'Tài khoản nhân viên/admin không được phép đăng nhập trên di động.',
            })
            return
          }

          setAuthToken(response.accessToken)
          setRefreshToken(response.refreshToken)
          signIn({
            fullName: response.user.name || 'Thành viên TH',
            email: response.user.email,
            phone: response.user.phone || '',
            kycStatus: response.user.kycStatus || 'not-started',
          })
          router.replace('/(tabs)')
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : 'Mã OTP không chính xác.'
          setErrors({ otp: msg })
        } finally {
          setLoading(false)
        }
      }
    }
  }

  return (
    <AuthShell
      eyebrow="Hệ thống thuê căn hộ"
      title="Thuê nhà rõ ràng từ lần chạm đầu tiên."
      description="Tìm căn hộ, đặt lịch, ký hợp đồng và theo dõi thanh toán trong một hành trình duy nhất."
    >
      <View className="gap-4">
        {message ? <Notice title={message} variant="success" /> : null}
        {mode === 'password' ? (
          <>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
            />
            <TextField
              label="Mật khẩu"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              error={errors.password}
            />
            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              className="min-h-11 self-end justify-center"
            >
              <Text className="font-semibold text-xs text-primary">
                Quên mật khẩu?
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="Mã OTP"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              hint="Nhập mã OTP gồm 6 chữ số gửi về email."
              error={errors.otp}
            />
          </>
        )}
        <Button size="lg" loading={loading} onPress={handleLogin}>
          {mode === 'password'
            ? 'Đăng nhập'
            : otp
              ? 'Xác thực OTP'
              : 'Gửi mã OTP'}
        </Button>
        <Button
          variant="secondary"
          onPress={() => {
            setMode(current => (current === 'password' ? 'otp' : 'password'))
            setErrors({})
            setMessage('')
            setOtp('')
          }}
        >
          {mode === 'password' ? 'Đăng nhập không mật khẩu' : 'Dùng mật khẩu'}
        </Button>
        <View className="flex-row items-center justify-center gap-1">
          <Text className="font-body text-sm text-muted">
            Chưa có tài khoản?
          </Text>
          <Pressable
            onPress={() => router.push('/(auth)/register')}
            className="min-h-11 justify-center"
          >
            <Text className="font-semibold text-sm text-primary">Đăng ký</Text>
          </Pressable>
        </View>
      </View>
    </AuthShell>
  )
}
