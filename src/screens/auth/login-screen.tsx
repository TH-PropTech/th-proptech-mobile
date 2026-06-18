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

type LoginMode = 'password' | 'otp' | 'two-factor'

interface LoginSuccessResponse {
  accessToken: string
  refreshToken: string
  user: {
    _id: string
    name?: string
    email: string
    phone?: string
    kycStatus?: 'not-started' | 'pending' | 'verified'
    roles?: string[]
  }
}

interface Login2faResponse {
  is2faRequired: true
  twoFactorTempToken: string
  user: {
    _id: string
    email: string
  }
}

type LoginResult = LoginSuccessResponse | Login2faResponse

export function LoginScreen(): React.ReactElement {
  const { signIn } = useApp()
  const [mode, setMode] = useState<LoginMode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [twoFactorTempToken, setTwoFactorTempToken] = useState('')
  const [twoFactorCode, setTwoFactorCode] = useState('')

  const handleLogin = async (): Promise<void> => {
    setErrors({})
    setMessage('')

    if (mode === 'password') {
      const nextErrors = validateLogin({ email, password })
      setErrors(nextErrors)
      if (Object.keys(nextErrors).length > 0) return

      setLoading(true)
      try {
        const response = await apiClient.post<LoginResult>('/auth/login', {
          emailOrPhone: email,
          password,
        })

        if ('is2faRequired' in response && response.is2faRequired) {
          setTwoFactorTempToken(response.twoFactorTempToken)
          setMode('two-factor')
          setTwoFactorCode('')
          setLoading(false)
          return
        }

        const successResp = response as LoginSuccessResponse

        // Chỉ cho phép đăng nhập vai trò khách thuê hoặc chủ nhà trên thiết bị di động
        const isUserRole =
          successResp.user.roles?.includes('tenant') ||
          successResp.user.roles?.includes('landlord')
        if (successResp.user.roles && !isUserRole) {
          setErrors({
            email:
              'Tài khoản nhân viên/admin không được phép đăng nhập trên di động.',
          })
          return
        }

        setAuthToken(successResp.accessToken)
        setRefreshToken(successResp.refreshToken)
        signIn({
          id: successResp.user._id,
          fullName: successResp.user.name || 'Thành viên TH',
          email: successResp.user.email,
          phone: successResp.user.phone || '',
          kycStatus: successResp.user.kycStatus || 'not-started',
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Đăng nhập thất bại.'
        setErrors({ email: msg })
      } finally {
        setLoading(false)
      }
    } else if (mode === 'otp') {
      if (!email) {
        setErrors({ email: 'Vui lòng nhập email.' })
        return
      }

      setLoading(true)
      try {
        const response = await apiClient.post<LoginResult>(
          '/auth/login-otp/request',
          {
            email,
          }
        )

        if ('is2faRequired' in response && response.is2faRequired) {
          setTwoFactorTempToken(response.twoFactorTempToken)
          setMode('two-factor')
          setTwoFactorCode('')
          setLoading(false)
          return
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Yêu cầu đăng nhập thất bại.'
        setErrors({ email: msg })
      } finally {
        setLoading(false)
      }
    } else if (mode === 'two-factor') {
      if (!twoFactorCode) {
        setErrors({
          twoFactorCode: 'Vui lòng nhập mã OTP 2FA hoặc mã dự phòng.',
        })
        return
      }

      setLoading(true)
      try {
        const response = await apiClient.post<LoginSuccessResponse>(
          '/auth/2fa/authenticate',
          {
            twoFactorTempToken,
            code: twoFactorCode,
          }
        )

        const isUserRole =
          response.user.roles?.includes('tenant') ||
          response.user.roles?.includes('landlord')
        if (response.user.roles && !isUserRole) {
          setErrors({
            twoFactorCode:
              'Tài khoản nhân viên/admin không được phép đăng nhập trên di động.',
          })
          return
        }

        setAuthToken(response.accessToken)
        setRefreshToken(response.refreshToken)
        signIn({
          id: response.user._id,
          fullName: response.user.name || 'Thành viên TH',
          email: response.user.email,
          phone: response.user.phone || '',
          kycStatus: response.user.kycStatus || 'not-started',
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Xác thực 2FA thất bại.'
        setErrors({ twoFactorCode: msg })
      } finally {
        setLoading(false)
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
        ) : mode === 'two-factor' ? (
          <>
            <Text className="font-semibold text-xs text-muted mb-2 text-center leading-5">
              Tài khoản của bạn đã được bật 2FA. Vui lòng nhập mã 6 số từ Google
              Authenticator hoặc mã dự phòng để tiếp tục.
            </Text>
            <TextField
              label="Mã OTP 2FA hoặc Mã dự phòng"
              value={twoFactorCode}
              onChangeText={setTwoFactorCode}
              keyboardType="default"
              autoCapitalize="none"
              maxLength={9}
              error={errors.twoFactorCode}
              hint="Nhập mã OTP 6 số hoặc mã dự phòng 8 số dạng xxxx-xxxx"
            />
          </>
        ) : (
          <>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
              hint="Nhập email của tài khoản đã bật 2FA để tiến hành đăng nhập trực tiếp"
            />
          </>
        )}
        <Button size="lg" loading={loading} onPress={handleLogin}>
          {mode === 'password'
            ? 'Đăng nhập'
            : mode === 'two-factor'
              ? 'Xác thực 2FA'
              : 'Tiếp tục'}
        </Button>
        {mode !== 'two-factor' ? (
          <Button
            variant="secondary"
            onPress={() => {
              setMode(current => (current === 'password' ? 'otp' : 'password'))
              setErrors({})
              setMessage('')
            }}
          >
            {mode === 'password' ? 'Đăng nhập không mật khẩu' : 'Dùng mật khẩu'}
          </Button>
        ) : (
          <Button
            variant="secondary"
            onPress={() => {
              setMode('password')
              setErrors({})
              setMessage('')
              setTwoFactorCode('')
            }}
          >
            Quay lại nhập mật khẩu
          </Button>
        )}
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
