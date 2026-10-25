import { KeyboardAvoidingView, Platform } from 'react-native'
import type { ReactNode } from 'react'

interface KeyboardSafeViewProps {
  children: ReactNode
  className?: string
}

/**
 * Đẩy nội dung lên khỏi bàn phím. Modal của RN chạy trong cửa sổ riêng nên
 * Android không tự resize như màn hình thường, cần bọc lại cho form nhập liệu.
 */
export function KeyboardSafeView({
  children,
  className,
}: KeyboardSafeViewProps): React.ReactElement {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      {...(className ? { className } : {})}
    >
      {children}
    </KeyboardAvoidingView>
  )
}
