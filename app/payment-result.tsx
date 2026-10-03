import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { router } from 'expo-router'
import { themeColors } from '@/shared/config/theme'

/**
 * Landing route for `thproptech://payment-result` (gateway return). It only
 * hands control back to the screen that started the payment; that screen
 * refetches canonical state on focus, so the query string is never trusted.
 */
export default function PaymentResultRoute(): React.ReactElement {
  useEffect(() => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [])

  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator color={themeColors.primary} />
    </View>
  )
}
