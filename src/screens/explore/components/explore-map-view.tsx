import React from 'react'
import { View, Text } from 'react-native'
import MapView, { Marker } from 'react-native-maps'
import { getPropertyCoords, getProjectCoords } from '../lib/coords'
import { formatMonthlyRent } from '@/shared/lib/format'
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
  activeTab: 'single' | 'project'
  filteredProperties: PropertyDetail[]
  filteredProjects: { id: string; title: string }[]
  setSelectedMapProp: (item: PropertyDetail | null) => void
  setSelectedMapProj: (item: { id: string; title: string } | null) => void
}

export function ExploreMapView({
  mapRegion,
  setMapRegion,
  activeTab,
  filteredProperties,
  filteredProjects,
  setSelectedMapProp,
  setSelectedMapProj,
}: ExploreMapViewProps): React.ReactElement {
  return (
    <MapView
      style={{ flex: 1 }}
      region={mapRegion}
      onRegionChangeComplete={setMapRegion}
    >
      {activeTab === 'single'
        ? filteredProperties.map(item => (
            <Marker
              key={item.id}
              coordinate={getPropertyCoords(item.id)}
              onPress={() => {
                setSelectedMapProp(item)
                setSelectedMapProj(null)
              }}
            >
              <View className="bg-primary px-2.5 py-1 rounded-full shadow-lg border border-white items-center">
                <Text className="text-[9px] font-bold text-white">
                  {formatMonthlyRent(item.priceMonthly)}
                </Text>
              </View>
            </Marker>
          ))
        : filteredProjects.map(item => (
            <Marker
              key={item.id}
              coordinate={getProjectCoords(item.id)}
              onPress={() => {
                setSelectedMapProj(item)
                setSelectedMapProp(null)
              }}
            >
              <View className="bg-accent px-2.5 py-1 rounded-full shadow-lg border border-white items-center">
                <Text
                  className="text-[9px] font-bold text-fg"
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
              </View>
            </Marker>
          ))}
    </MapView>
  )
}
