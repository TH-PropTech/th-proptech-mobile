import { Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { useApp } from '@/hooks/use-app'
import { resolveIndexRoute } from '@/shared/lib/resolve-index-route'

export default function IndexRoute(): React.ReactElement {
  const { authenticated, initializing } = useApp()
  const target = resolveIndexRoute({ initializing, authenticated })
  if (!target) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator color="#C65A3A" />
      </View>
    )
  }
  return <Redirect href={target} />
}
