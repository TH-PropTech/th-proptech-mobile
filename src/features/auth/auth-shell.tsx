import { Image, Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'

interface AuthShellProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps): React.ReactElement {
  return (
    <Screen contentClassName="pt-10 px-5 pb-10">
      {/* Brand Logo Header */}
      <View className="items-center gap-2 mb-8">
        <Image
          source={require('../../../public/logo.png')}
          className="h-14 w-14"
          resizeMode="contain"
        />
        <Text className="font-display font-bold text-2xl text-fg tracking-tight mt-1">
          TH-<Text className="text-primary">PropTech</Text>
        </Text>
        <View className="bg-primary/10 px-3 py-1 rounded-full mt-1">
          <Text className="font-bold text-[8px] uppercase tracking-[1.5px] text-primary">
            {eyebrow}
          </Text>
        </View>
      </View>

      {/* Headline & Subtitle */}
      <View className="gap-2.5 mb-8 px-2">
        <Text className="font-display text-xl font-bold text-fg text-center leading-7">
          {title}
        </Text>
        <Text className="font-body text-xs leading-5 text-muted text-center">
          {description}
        </Text>
      </View>

      {/* Form Content Wrapper Card */}
      <View className="bg-surface border border-border rounded-[24px] p-5 shadow-sm">
        {children}
      </View>

      <Text className="mt-8 text-center font-body text-[11px] leading-5 text-subtle px-4">
        TH PropTech bảo vệ dữ liệu cá nhân theo nguyên tắc tối thiểu hóa và chỉ
        ghi mã băm giao dịch lên blockchain.
      </Text>
    </Screen>
  )
}
