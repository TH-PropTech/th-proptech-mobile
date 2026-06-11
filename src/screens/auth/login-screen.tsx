import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { Notice } from '@/shared/ui/notice'
import { validateLogin } from '@/domain/validation'
import { useApp } from '@/hooks/use-app'

type LoginMode = 'password' | 'otp'

export function LoginScreen(): React.ReactElement {
  const { signIn } = useApp()
  const [mode, setMode] = useState<LoginMode>('password')
  const [email, setEmail] = useState('minhanh@example.com')
  const [password, setPassword] = useState('password123')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleLogin = (): void => {
    if (mode === 'otp') {
      if (otp !== '123456') {
        setErrors({ otp: 'Mã thử nghiệm là 123456.' })
        return
      }
      signIn()
      router.replace('/(tabs)')
      return
    }

    const nextErrors = validateLogin({ email, password })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      signIn()
      router.replace('/(tabs)')
    }, 500)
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
              hint="Nhập 123456 để dùng bản demo."
              error={errors.otp}
            />
          </>
        )}
        <Button size="lg" loading={loading} onPress={handleLogin}>
          {mode === 'password' ? 'Đăng nhập' : 'Xác thực OTP'}
        </Button>
        <Button
          variant="secondary"
          onPress={() => {
            setMode((current) => (current === 'password' ? 'otp' : 'password'))
            setErrors({})
            setMessage(
              mode === 'password'
                ? 'Đã gửi yêu cầu OTP thử nghiệm.'
                : '',
            )
          }}
        >
          {mode === 'password'
            ? 'Đăng nhập không mật khẩu'
            : 'Dùng mật khẩu'}
        </Button>
        <View className="flex-row items-center justify-center gap-1">
          <Text className="font-body text-sm text-muted">Chưa có tài khoản?</Text>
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
