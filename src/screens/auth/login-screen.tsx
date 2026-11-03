import { useState } from 'react'
import { Pressable, Text, View, Modal, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { Notice } from '@/shared/ui/notice'
import { validateLogin } from '@/domain/validation'
import { useApp } from '@/hooks/use-app'
import { useRateLimitCountdown } from '@/hooks/use-rate-limit-countdown'
import {
  buildRateLimitMessage,
  readRateLimit,
  type RateLimitInfo,
} from '@/shared/api/rate-limit'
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
  const [showFeeModal, setShowFeeModal] = useState(false)
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null)
  const countdown = useRateLimitCountdown()
  const isRateLimited = rateLimit !== null && countdown.remaining > 0

  /**
   * Lỗi 429 có thời gian chờ thì chỉ hiện một thông báo có đếm ngược ở đầu form và khoá nút gửi
   * đến khi hết giờ. Trả true khi đã xử lý; lỗi khác để nơi gọi báo như cũ.
   */
  const handleRateLimit = (err: unknown): boolean => {
    const limit = readRateLimit(err)
    if (limit === null || limit.retryAfterSeconds === null) return false
    setRateLimit(limit)
    countdown.start(limit.retryAfterSeconds)
    return true
  }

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
          roles: successResp.user.roles ?? [],
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        if (handleRateLimit(err)) return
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
        if (handleRateLimit(err)) return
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
          roles: response.user.roles ?? [],
        })
        router.replace('/(tabs)')
      } catch (err: unknown) {
        if (handleRateLimit(err)) return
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
        {isRateLimited && rateLimit ? (
          <Notice
            title={buildRateLimitMessage(rateLimit.scope, countdown.remaining)}
            variant="warning"
          />
        ) : null}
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
        <Button
          size="lg"
          loading={loading}
          disabled={isRateLimited}
          onPress={handleLogin}
        >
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

        {/* Separator & Fee Policy Trigger */}
        <View className="border-t border-border pt-4 mt-2 items-center">
          <Pressable
            onPress={() => setShowFeeModal(true)}
            className="flex-row items-center gap-1.5 min-h-11 justify-center"
          >
            <Ionicons
              name="information-circle-outline"
              size={16}
              color="#C65A3A"
            />
            <Text className="font-semibold text-xs text-primary">
              Tìm hiểu chính sách biểu phí & quy định
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={showFeeModal} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl h-[70%] flex-col">
            {/* Header */}
            <View className="px-5 py-4 border-b border-border flex-row justify-between items-center bg-surface rounded-t-3xl">
              <Text className="font-display font-bold text-base text-fg">
                Quy định thu phí dịch vụ
              </Text>
              <Pressable
                onPress={() => setShowFeeModal(false)}
                className="h-8 w-8 items-center justify-center rounded-full bg-surface-muted border border-border"
              >
                <Ionicons name="close" size={18} color="#2B211E" />
              </Pressable>
            </View>

            {/* Content */}
            <ScrollView className="flex-1 p-5">
              <View className="py-5 bg-primary/5 rounded-2xl border border-primary/10 items-center justify-center mb-5">
                <Ionicons name="cash-outline" size={32} color="#C65A3A" />
                <Text className="font-display font-bold text-sm text-primary mt-2 text-center">
                  Biểu phí giao dịch minh bạch
                </Text>
                <Text className="font-body text-[10px] text-muted text-center mt-1 px-4 leading-4">
                  TH-PropTech cam kết cung cấp giải pháp đăng tin và giao dịch
                  cho thuê chung cư với chi phí tối ưu nhất.
                </Text>
              </View>

              <View className="gap-4">
                <View className="flex-row gap-3 p-4 rounded-xl border border-border bg-card">
                  <View className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/10">
                    <Ionicons name="checkmark" size={16} color="#4CAF50" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-display font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      Đăng tin cho thuê — Miễn phí 100%
                    </Text>
                    <Text className="font-body text-[10px] text-muted mt-1 leading-4">
                      Chủ nhà được phép đăng tin cho thuê căn hộ, block căn hộ,
                      hình ảnh 360° VR và mô tả chi tiết hoàn toàn miễn phí.
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-3 p-4 rounded-xl border border-border bg-card">
                  <View className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                    <Ionicons name="flash" size={16} color="#C65A3A" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-display font-bold text-xs text-primary">
                      Thu phí dựa trên hợp đồng thuê
                    </Text>
                    <Text className="font-body text-[10px] text-muted mt-1 leading-4">
                      Chúng tôi chỉ thực hiện thu phí dịch vụ khi có giao dịch
                      thuê nhà thành công. Phí được tính toán trên hợp đồng thuê
                      được ký kết chính thức.
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-3 p-4 rounded-xl border border-border bg-card">
                  <View className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-blue-500/10">
                    <Ionicons name="link" size={16} color="#2196F3" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-display font-bold text-xs text-blue-600 dark:text-blue-400">
                      Thanh toán qua Smart Contract
                    </Text>
                    <Text className="font-body text-[10px] text-muted mt-1 leading-4">
                      Hệ thống thu phí tự động hoặc cấn trừ qua giao dịch cọc/ký
                      kết hợp đồng thông minh Blockchain, đảm bảo an toàn, bảo
                      mật.
                    </Text>
                  </View>
                </View>
              </View>

              <View className="h-6" />
            </ScrollView>

            {/* Footer Button */}
            <View className="p-4 border-t border-border bg-surface">
              <Pressable
                onPress={() => setShowFeeModal(false)}
                className="w-full bg-primary h-12 rounded-full items-center justify-center active:opacity-90"
              >
                <Text className="font-display font-bold text-sm text-white">
                  Đã hiểu quy định
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </AuthShell>
  )
}
