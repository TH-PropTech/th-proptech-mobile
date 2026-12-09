import { KeyboardAvoidingView, Platform, View } from 'react-native'
import type { ReactNode } from 'react'

interface KeyboardSafeViewProps {
  children: ReactNode
  className?: string
}

/**
 * Đẩy nội dung lên khỏi bàn phím. Modal của RN chạy trong cửa sổ riêng nên
 * Android không tự resize như màn hình thường, cần bọc lại cho form nhập liệu.
 *
 * className đặt ở View con, không đặt trên KeyboardAvoidingView: NativeWind
 * truyền className xuống View bên trong KAV nên `flex-1` đè `flex: 0` mà KAV
 * dùng để co chiều cao (behavior 'height'), làm KAV không co lại trên Android.
 */
export function KeyboardSafeView({
  children,
  className,
}: KeyboardSafeViewProps): React.ReactElement {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <View className={className ?? 'flex-1'}>{children}</View>
    </KeyboardAvoidingView>
  )
}
