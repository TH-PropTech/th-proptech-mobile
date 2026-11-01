import { useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { signMobileSmartCaV2 } from '../api/contracts-api'

export interface SmartCaV2FormProps {
  contractId: string
  disabled?: boolean
  onSigned?: () => void
}

/**
 * Ký SmartCA v2: mật khẩu + OTP của VNPT SmartCA (không phải Smart OTP nội bộ).
 * Hai giá trị chỉ nằm trong state của form và bị xóa sau mỗi lần gửi.
 */
export function SmartCaV2Form({
  contractId,
  disabled = false,
  onSigned,
}: SmartCaV2FormProps): React.ReactElement {
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (): Promise<void> => {
    setSubmitting(true)
    setError(null)
    try {
      await signMobileSmartCaV2(contractId, {
        smartCaPassword: password,
        smartCaOtp: otp,
      })
      onSigned?.()
    } catch {
      setError(
        'Không ký được bằng SmartCA. Kiểm tra mật khẩu, OTP còn hiệu lực rồi thử lại.'
      )
    } finally {
      setPassword('')
      setOtp('')
      setSubmitting(false)
    }
  }

  return (
    <View className="gap-3">
      <Text className="text-xs text-muted">
        Nhập mật khẩu và OTP của tài khoản VNPT SmartCA TH để ký ngay.
      </Text>
      <TextInput
        accessibilityLabel="Mật khẩu SmartCA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        value={password}
        onChangeText={setPassword}
        placeholder="Mật khẩu SmartCA"
        className="rounded-xl border border-border p-3 text-sm text-fg"
      />
      <TextInput
        accessibilityLabel="OTP SmartCA"
        keyboardType="number-pad"
        autoCorrect={false}
        value={otp}
        onChangeText={setOtp}
        placeholder="OTP SmartCA"
        className="rounded-xl border border-border p-3 text-sm text-fg"
      />
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      <Pressable
        accessibilityLabel="Ký bằng SmartCA (mật khẩu + OTP)"
        disabled={disabled || submitting || !password || !otp}
        onPress={() => void submit()}
        className="rounded-xl bg-primary p-3 disabled:opacity-50"
      >
        {submitting ? (
          <ActivityIndicator />
        ) : (
          <Text className="text-center text-xs font-bold text-primary-foreground">
            Ký bằng SmartCA (mật khẩu + OTP)
          </Text>
        )}
      </Pressable>
    </View>
  )
}
