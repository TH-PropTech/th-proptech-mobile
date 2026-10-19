import { Pressable, Text, View, ActivityIndicator } from 'react-native'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView, WebViewMessageEvent } from 'react-native-webview'
import { DEFAULT_360_IMAGES } from './vr-tour-utils'
import { BUILDING_3D_HTML } from './html-assets/building-3d-html'

export function Building3dScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams()

  const title = (params.title as string) || 'Sa bàn 3D Tòa nhà'

  // Handle messages posted from WebGL 3D Master Plan
  const handleMessage = (event: WebViewMessageEvent): void => {
    try {
      const data = JSON.parse(event.nativeEvent.data)
      if (data.action === 'openVRTour') {
        const floor = data.floor || 1
        const building = data.building || 'M7'

        // No per-floor panorama data exists; reuse sample images and label them as such
        const images360 = DEFAULT_360_IMAGES

        // Route directly to native 360 VR Tour
        router.push({
          pathname: '/properties/vr-tour',
          params: {
            images360: JSON.stringify(images360),
            title: `Tòa ${building} - Tầng ${floor} (ảnh 360° mẫu)`,
          },
        } as Href)
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('Failed to handle WebView message:', error)
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header Overlay */}
      <View
        style={{ top: Math.max(insets.top + 8, 20) }}
        className="absolute left-5 right-5 z-20 flex-row items-center gap-3"
      >
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <View className="bg-black/45 px-3.5 py-2 rounded-full border border-white/10 flex-1 flex-row items-center">
          <Text
            numberOfLines={1}
            className="font-display font-bold text-xs text-white"
          >
            {title}
          </Text>
        </View>
      </View>

      {/* 3D Overview WebView */}
      <View className="flex-1 bg-black">
        <WebView
          originWhitelist={['about:blank']}
          source={{ html: BUILDING_3D_HTML }}
          onMessage={handleMessage}
          className="flex-1"
          style={{ backgroundColor: '#000000' }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsLinkPreview={false}
          scrollEnabled={true}
          bounces={false}
          overScrollMode="never"
          startInLoadingState={true}
          renderLoading={() => (
            <View className="absolute inset-0 items-center justify-center bg-black">
              <ActivityIndicator size="large" color="#C65A3A" />
              <Text className="font-display text-xs text-white/60 mt-3.5">
                Đang khởi tạo sa bàn 3D...
              </Text>
            </View>
          )}
        />
      </View>
    </Screen>
  )
}
