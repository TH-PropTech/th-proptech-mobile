import React, { useRef, useEffect } from 'react'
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
  const mapRef = useRef<MapView>(null)
  const lastCoords = useRef({
    lat: mapRegion.latitude,
    lng: mapRegion.longitude,
  })

  useEffect(() => {
    // Only animate to the new region programmatically if it changed significantly
    // (e.g. when changing the selected city from HCM to HN)
    const latDiff = Math.abs(mapRegion.latitude - lastCoords.current.lat)
    const lngDiff = Math.abs(mapRegion.longitude - lastCoords.current.lng)
    if (latDiff > 0.01 || lngDiff > 0.01) {
      lastCoords.current = { lat: mapRegion.latitude, lng: mapRegion.longitude }
      mapRef.current?.animateToRegion(mapRegion, 800)
    }
  }, [mapRegion])

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialRegion={mapRegion}
      onRegionChangeComplete={region => {
        // Prevent continuous updates from tiny rounding fluctuations
        const latDiff = Math.abs(region.latitude - mapRegion.latitude)
        const lngDiff = Math.abs(region.longitude - mapRegion.longitude)
        if (latDiff > 0.001 || lngDiff > 0.001) {
          lastCoords.current = { lat: region.latitude, lng: region.longitude }
          setMapRegion(region)
        }
      }}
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
