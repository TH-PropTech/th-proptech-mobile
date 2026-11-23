import React, { useEffect, useMemo, useRef } from 'react'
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
  const [initialHtml] = React.useState(() => buildLeafletMapHtml(data))
  const firstRender = useRef(true)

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
    setSelectedMapProp(
      filteredProperties.find(item => item.id === message.id) ?? null
    )
  }

  return (
    <WebView
      ref={webViewRef}
      style={{ flex: 1 }}
      originWhitelist={['*']}
      source={{ html: initialHtml, baseUrl: 'https://th-proptech.store/' }}
      onMessage={handleMessage}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
    />
  )
}
