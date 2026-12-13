import { Redirect, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { useApp } from '@/hooks/use-app'
import { RentalNeedsForm } from '@/features/ai-recommendation'

/** Màn "Nhu cầu thuê nhà": khai một lần, lưu lần mới ghi đè bản cũ [uc_search_apartment]. */
export function RentalNeedsScreen(): React.ReactElement {
  const { authenticated, initializing } = useApp()

  if (!initializing && !authenticated) {
    return <Redirect href={'/(auth)/login' as Href} />
  }

  return (
    <Screen keyboardToolbar>
      <AppHeader title="Nhu cầu thuê nhà" showBack />
      <View className="gap-6 pb-10">
        <Text className="font-body text-sm text-muted leading-relaxed">
          Cho chúng tôi biết ngân sách và khu vực bạn muốn ở. Căn hộ phù hợp sẽ
          hiện ở trang chủ và được đánh dấu khi bạn tìm căn hộ.
        </Text>
        <RentalNeedsForm />
      </View>
    </Screen>
  )
}
