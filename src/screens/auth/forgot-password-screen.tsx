import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthShell } from '@/features/auth/auth-shell'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { TextField } from '@/shared/ui/text-field'

export function ForgotPasswordScreen(): React.ReactElement {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  return (
    <AuthShell
      eyebrow="Khôi phục tài khoản"
      title="Đặt lại mật khẩu an toàn."
      description="Liên kết khôi phục chỉ có hiệu lực trong 15 phút và không bao giờ yêu cầu bạn cung cấp mã OTP cho nhân viên."
    >
      <View className="gap-4">
        {sent ? (
          <Notice
            title="Đã gửi email khôi phục"
            message={`Kiểm tra hộp thư ${email} và làm theo hướng dẫn.`}
            variant="success"
          />
        ) : (
          <TextField
            label="Email đã đăng ký"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        )}
        <Button
          size="lg"
          disabled={!valid}
          onPress={() => setSent(true)}
        >
          {sent ? 'Gửi lại email' : 'Gửi liên kết đặt lại'}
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
