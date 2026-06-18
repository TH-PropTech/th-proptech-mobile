import '../global.css'
import { useEffect } from 'react'
import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  useFonts as useVietnameseFonts,
} from '@expo-google-fonts/be-vietnam-pro'
import {
  SpaceGrotesk_700Bold,
  useFonts as useDisplayFonts,
} from '@expo-google-fonts/space-grotesk'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { AppProvider } from '@/providers/app-provider'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Toast } from '@/shared/ui/toast'

void SplashScreen.preventAutoHideAsync()

export default function RootLayout(): React.ReactElement | null {
  const [vietnameseLoaded] = useVietnameseFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  })
  const [displayLoaded] = useDisplayFonts({ SpaceGrotesk_700Bold })
  const fontsLoaded = vietnameseLoaded && displayLoaded

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync()
  }, [fontsLoaded])

  if (!fontsLoaded) return null

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Toast />
        <Stack
          screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        />
      </AppProvider>
    </SafeAreaProvider>
  )
}
