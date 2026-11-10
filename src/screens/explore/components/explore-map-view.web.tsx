import React from 'react'
import { View, Text } from 'react-native'
import type { PropertyDetail } from '@/domain/types'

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

export function ExploreMapView({
  filteredProperties,
  setSelectedMapProp,
}: ExploreMapViewProps): React.ReactElement {
  return (
    <View className="flex-1 bg-slate-100 items-center justify-center p-6">
      <Text className="font-display text-lg font-bold text-fg mb-2">
        Bản đồ Khám phá (Web version)
      </Text>
      <Text className="font-body text-xs text-muted text-center max-w-sm mb-6">
        Bản đồ tương tác chỉ được hỗ trợ trên thiết bị di động. Dưới đây là danh
        sách căn hộ để bạn thao tác nhanh trên Web:
      </Text>
      <View className="w-full max-w-md bg-white border border-border rounded-xl p-4 shadow-sm max-h-[300px] overflow-y-auto">
        {filteredProperties.length > 0 ? (
          filteredProperties.map(item => (
            <View
              key={item.id}
              className="py-2 border-b border-border/50 flex-row justify-between items-center"
            >
              <Text
                className="font-body text-xs font-bold text-fg flex-1 mr-2"
                numberOfLines={1}
              >
                {item.projectName}
              </Text>
              <Text
                className="font-display text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full font-bold cursor-pointer active:opacity-60"
                onPress={() => setSelectedMapProp(item)}
              >
                Xem chi tiết
              </Text>
            </View>
          ))
        ) : (
          <Text className="text-center text-xs text-muted py-4">
            Không có căn hộ nào khớp bộ lọc
          </Text>
        )}
      </View>
    </View>
  )
}
