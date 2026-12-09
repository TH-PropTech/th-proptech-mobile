import { View } from 'react-native'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'

interface KeyboardSafeViewProps {
  children: ReactNode
  className?: string
}

// className goes on an inner View: NativeWind does not map it onto the
// library component, and a stray `flex-1` there would cancel its padding.
export function KeyboardSafeView({
  children,
  className,
}: KeyboardSafeViewProps): React.ReactElement {
  return (
    <KeyboardAvoidingView behavior={'padding'} style={{ flex: 1 }}>
      <View className={className ?? 'flex-1'}>{children}</View>
    </KeyboardAvoidingView>
  )
}
