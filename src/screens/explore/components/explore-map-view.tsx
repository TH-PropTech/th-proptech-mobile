import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { formatMonthlyRent } from '@/shared/lib/format'
import type { PropertyDetail } from '@/domain/types'
import {
  buildLeafletMapHtml,
  parseLeafletMapMessage,
  toScriptJson,
  type LeafletMapData,
} from '../lib/leaflet-map-html'

interface ExploreMapViewProps {
  mapRegion: {
    latitude: number
    longitude: number
    latitudeDelta: number
    longitudeDelta: number
  }
  setMapRegion: (region: {
    latitude: number
    longitude: number
    latitudeDelta: number
    longitudeDelta: number
  }) => void
  filteredProperties: PropertyDetail[]
  setSelectedMapProp: (item: PropertyDetail | null) => void
}

/**
 * Bản đồ Khám phá dùng Leaflet + OpenStreetMap trong WebView: không cần Google Maps API
 * key (bản build Android không có key nên MapView của react-native-maps làm app crash).
 * Toạ độ từng căn lấy từ địa chỉ qua Nominatim, có cache trong WebView.
 */
export function ExploreMapView({
  mapRegion,
  filteredProperties,
  setSelectedMapProp,
}: ExploreMapViewProps): React.ReactElement {
  const webViewRef = useRef<WebView>(null)
  const data: LeafletMapData = useMemo(
    () => ({
      center: {
        latitude: mapRegion.latitude,
        longitude: mapRegion.longitude,
      },
      markers: filteredProperties.map(item => ({
        id: item.id,
        label: formatMonthlyRent(item.priceMonthly),
        query: item.location,
      })),
    }),
    [filteredProperties, mapRegion.latitude, mapRegion.longitude]
  )
  // Trang chỉ dựng một lần; lọc hoặc đổi thành phố thì vẽ lại bằng script, không tải lại.
  const [initialHtml] = useState(() => buildLeafletMapHtml(data))
  const [mapError, setMapError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const isReadyRef = useRef(false)
  const firstRender = useRef(true)

  useEffect(() => {
    isReadyRef.current = false
    const timer = setTimeout(() => {
      if (!isReadyRef.current) {
        setMapError(true)
      }
    }, 8000)
    return () => clearTimeout(timer)
  }, [reloadKey])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    webViewRef.current?.injectJavaScript(
      `window.__renderExploreMap && window.__renderExploreMap(${toScriptJson(data)}); true;`
    )
  }, [data])

  const handleMessage = (event: WebViewMessageEvent): void => {
    const message = parseLeafletMapMessage(event.nativeEvent.data)
    if (!message) return
    if (message.type === 'ready') {
      isReadyRef.current = true
      setMapError(false)
      return
    }
    if (message.type === 'error' || message.type === 'tile_error') {
      setMapError(true)
      return
    }
    setSelectedMapProp(
      filteredProperties.find(item => item.id === message.id) ?? null
    )
  }

  const handleRetry = (): void => {
    setMapError(false)
    setReloadKey(prev => prev + 1)
  }

  return (
    <View className="flex-1 relative">
      <WebView
        key={reloadKey}
        ref={webViewRef}
        style={{ flex: 1 }}
        originWhitelist={['*']}
        source={{ html: initialHtml, baseUrl: 'https://th-proptech.store/' }}
        onMessage={handleMessage}
        onError={() => setMapError(true)}
        onHttpError={() => setMapError(true)}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
      />
      {mapError ? (
        <View
          accessibilityRole="alert"
          className="absolute inset-x-4 top-4 rounded-2xl border border-border bg-surface/95 p-4 shadow-sm"
        >
          <Text className="font-display text-sm font-bold text-fg">
            Không thể tải bản đồ OpenStreetMap
          </Text>
          <Text className="mt-1 font-body text-xs text-muted">
            Vui lòng kiểm tra kết nối mạng hoặc thử tải lại bản đồ.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={handleRetry}
            className="mt-3 self-start rounded-xl bg-primary px-3.5 py-2 active:opacity-80"
          >
            <Text className="font-semibold text-xs text-white">Thử lại</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}
