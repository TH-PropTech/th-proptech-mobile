import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { router } from 'expo-router'
import * as ScreenOrientation from 'expo-screen-orientation'
import { StatusBar } from 'expo-status-bar'
import { Ionicons } from '@expo/vector-icons'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { mobileRepository } from '@/data/repository'
import type { PropertyDetail } from '@/domain/types'
import { Screen } from '@/shared/ui/screen'
import { themeColors } from '@/shared/config/theme'
import { APARTMENT_FLOORPLAN_HTML } from './html-assets/apartment-floorplan-html'
import {
  createMobileFloorplanInit,
  parseMobileFloorplanMessage,
} from '@/features/apartment-floorplan/floorplan-messages'
import { toMobileFloorplanConfig } from '@/features/apartment-floorplan/floorplan-config'
import type { FloorplanDesign } from '@/features/apartment-floorplan/floorplan-design'

interface ApartmentFloorplanScreenProps {
  id: string
}

type ViewerStatus = 'loading' | 'ready' | 'error'

export function ApartmentFloorplanScreen({
  id,
}: ApartmentFloorplanScreenProps): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const landscape = width > height
  const webViewRef = useRef<WebView>(null)
  const appStateRef = useRef(AppState.currentState)
  const [property, setProperty] = useState<PropertyDetail>()
  const [designs, setDesigns] = useState<FloorplanDesign[]>([])
  const [status, setStatus] = useState<ViewerStatus>('loading')
  const [errorCode, setErrorCode] = useState<string>()
  // Toàn màn hình: ẩn thanh tiêu đề + status bar; tự bật khi xoay ngang, người dùng vẫn bật/tắt tay được.
  const [immersive, setImmersive] = useState(landscape)
  const [seenLandscape, setSeenLandscape] = useState(landscape)
  if (seenLandscape !== landscape) {
    setSeenLandscape(landscape)
    setImmersive(landscape)
  }

  useEffect(() => {
    let active = true
    if (!id) {
      setStatus('error')
      setErrorCode('MISSING_PROPERTY_ID')
      return () => {
        active = false
      }
    }
    void Promise.all([
      mobileRepository.getProperty(id),
      mobileRepository.getApartmentDesigns(id),
    ])
      .then(([result, loadedDesigns]) => {
        if (!active) return
        if (!result) {
          setStatus('error')
          setErrorCode('PROPERTY_NOT_FOUND')
          return
        }
        if (!toMobileFloorplanConfig(result)) {
          setStatus('error')
          setErrorCode('INVALID_PROPERTY_DATA')
          return
        }
        setDesigns(loadedDesigns)
        setProperty(result)
      })
      .catch(() => {
        if (!active) return
        setStatus('error')
        setErrorCode('PROPERTY_LOAD_FAILED')
      })
    return () => {
      active = false
    }
  }, [id])

  // Màn 3D cho phép xoay ngang theo cảm biến; rời màn thì trả app về dọc.
  useEffect(() => {
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.ALL
    ).catch(() => undefined)
    return () => {
      void ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      ).catch(() => undefined)
    }
  }, [])

  // Nút xoay: ép sang hướng còn lại rồi trả quyền xoay cho cảm biến (không giữ khóa mãi).
  const toggleOrientation = useCallback((): void => {
    void ScreenOrientation.lockAsync(
      landscape
        ? ScreenOrientation.OrientationLock.PORTRAIT_UP
        : ScreenOrientation.OrientationLock.LANDSCAPE
    )
      .then(() => new Promise(resolve => setTimeout(resolve, 800)))
      .then(() =>
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL)
      )
      .catch(() => undefined)
  }, [landscape])

  const postToViewer = useCallback((message: unknown): void => {
    webViewRef.current?.postMessage(JSON.stringify(message))
  }, [])

  const handleViewerMessage = (event: WebViewMessageEvent): void => {
    const message = parseMobileFloorplanMessage(event.nativeEvent.data)
    if (!message) {
      if (status === 'ready') return
      setStatus('error')
      setErrorCode('INVALID_VIEWER_MESSAGE')
      return
    }
    if (message.type === 'FLOORPLAN_READY') {
      const config = property
        ? toMobileFloorplanConfig(property, designs)
        : null
      if (!config) {
        setStatus('error')
        setErrorCode('INVALID_PROPERTY_DATA')
        return
      }
      postToViewer(createMobileFloorplanInit(config))
      if (appStateRef.current !== 'active') {
        postToViewer({ version: 1, type: 'FLOORPLAN_PAUSE' })
      }
      setStatus('ready')
      return
    }
    if (message.type === 'FLOORPLAN_ERROR') {
      setStatus('error')
      setErrorCode(message.payload.code)
    }
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      appStateRef.current = nextState
      postToViewer({
        version: 1,
        type: nextState === 'active' ? 'FLOORPLAN_RESUME' : 'FLOORPLAN_PAUSE',
      })
    })
    return () => subscription.remove()
  }, [postToViewer])

  const handleViewerError = (): void => {
    setStatus('error')
    setErrorCode('WEBVIEW_LOAD_FAILED')
  }

  if (status === 'error') {
    return (
      <Screen scroll={false} padded>
        <View className="flex-1 items-center justify-center gap-3">
          <Text className="text-center text-base font-bold text-fg">
            Không thể tải sơ đồ 3D minh hoạ.
          </Text>
          <Text className="text-center text-xs text-muted">
            Mã lỗi: {errorCode ?? 'UNKNOWN'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            className="rounded-xl bg-primary px-4 py-3"
          >
            <Text className="text-xs font-bold text-white">
              Quay lại căn hộ
            </Text>
          </Pressable>
        </View>
      </Screen>
    )
  }

  if (!property) {
    return (
      <Screen scroll={false} padded>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator size="large" color={themeColors.primary} />
          <Text className="text-sm font-semibold text-muted">
            Đang tải thông tin căn hộ...
          </Text>
        </View>
      </Screen>
    )
  }

  return (
    <View className="flex-1 bg-black">
      <StatusBar hidden={immersive} />
      {immersive ? (
        <View
          style={{
            top: Math.max(insets.top, 8),
            left: Math.max(insets.left, 8),
          }}
          className="absolute z-20 gap-2"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại chi tiết căn hộ"
            onPress={() => router.back()}
            className="h-9 w-9 items-center justify-center rounded-full bg-black/50"
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={themeColors.onPrimary}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thoát toàn màn hình"
            onPress={() => setImmersive(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-black/50"
          >
            <Ionicons
              name="contract-outline"
              size={18}
              color={themeColors.onPrimary}
            />
          </Pressable>
        </View>
      ) : (
        <View
          style={{
            paddingTop: Math.max(insets.top + 6, 14),
            paddingBottom: 6,
            paddingLeft: Math.max(insets.left, 12),
            paddingRight: Math.max(insets.right, 12),
          }}
          className="z-20 flex-row items-center gap-3 bg-black"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại chi tiết căn hộ"
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={themeColors.onPrimary}
            />
          </Pressable>
          <View className="flex-1 rounded-full border border-white/10 bg-white/10 px-4 py-2">
            <Text numberOfLines={1} className="text-xs font-bold text-white">
              Sơ đồ 3D minh hoạ
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toàn màn hình"
            onPress={() => setImmersive(true)}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
          >
            <Ionicons
              name="expand-outline"
              size={20}
              color={themeColors.onPrimary}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              landscape ? 'Xoay về chiều dọc' : 'Xoay sang chiều ngang'
            }
            onPress={toggleOrientation}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
          >
            <Ionicons
              name="phone-landscape-outline"
              size={20}
              color={themeColors.onPrimary}
            />
          </Pressable>
        </View>
      )}
      <View
        style={{
          paddingLeft: landscape ? insets.left : 0,
          paddingRight: landscape ? insets.right : 0,
          paddingBottom: landscape ? insets.bottom : 0,
        }}
        className="flex-1 bg-black"
      >
        <WebView
          ref={webViewRef}
          source={{ html: APARTMENT_FLOORPLAN_HTML }}
          originWhitelist={['about:blank']}
          onMessage={handleViewerMessage}
          onError={handleViewerError}
          accessibilityLabel="Sơ đồ 3D minh hoạ căn hộ"
          javaScriptEnabled
          domStorageEnabled={false}
          allowsLinkPreview={false}
          scrollEnabled={false}
          bounces={false}
          startInLoadingState
          renderLoading={() => (
            <View className="absolute inset-0 items-center justify-center bg-black">
              <ActivityIndicator size="large" color={themeColors.primary} />
              <Text className="mt-3 text-xs text-white/60">
                Đang chuẩn bị sơ đồ 3D...
              </Text>
            </View>
          )}
        />
      </View>
      {status === 'loading' ? (
        <View className="absolute bottom-8 left-5 right-5 rounded-xl bg-black/70 p-3">
          <Text className="text-center text-[11px] text-white/80">
            Bố cục chỉ mang tính minh hoạ và có thể khác hiện trạng thực tế.
          </Text>
        </View>
      ) : null}
    </View>
  )
}
