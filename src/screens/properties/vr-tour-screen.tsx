import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { vrRooms } from '@/data/content'
import type { VrRoom } from '@/data/content'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export function VrTourScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const [currentRoom, setCurrentRoom] = useState<VrRoom>(vrRooms[0]!)
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null)

  const handleRoomChange = (room: VrRoom): void => {
    setCurrentRoom(room)
    setSelectedHotspot(null)
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header Overlay */}
      <View className="absolute left-5 top-14 z-20 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <View className="bg-black/45 px-3 py-1.5 rounded-full">
          <Text className="font-display font-semibold text-xs text-white">
            VR 360° Tour - {currentRoom.label}
          </Text>
        </View>
      </View>

      {/* Main Simulator Window */}
      <View className="flex-1 bg-black justify-center relative">
        <Image
          source={{ uri: currentRoom.image }}
          className="w-full h-80 bg-surface-muted"
          resizeMode="cover"
        />

        {/* Hotspots overlay */}
        {currentRoom.hotspots.map((spot, index) => {
          const isSelected = selectedHotspot === spot.label
          return (
            <View
              key={index}
              className="absolute z-10"
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            >
              <Pressable
                onPress={() =>
                  setSelectedHotspot(prev =>
                    prev === spot.label ? null : spot.label
                  )
                }
                className={`h-7 w-7 rounded-full items-center justify-center border-2 border-white ${
                  isSelected ? 'bg-primary' : 'bg-primary/70'
                }`}
              >
                <Ionicons name="sparkles" size={13} color="#FFFFFF" />
              </Pressable>

              {/* Tooltip Popup box */}
              {isSelected && (
                <View className="absolute bottom-9 left-[-60px] bg-black/80 rounded-lg px-2.5 py-1.5 w-32 border border-border/40">
                  <Text className="font-semibold text-[10px] text-white text-center leading-4">
                    {spot.label}
                  </Text>
                </View>
              )}
            </View>
          )
        })}

        {/* Interactive hint overlay */}
        <View className="absolute top-1/4 left-0 right-0 items-center pointer-events-none">
          <View className="bg-black/35 px-4 py-1.5 rounded-full">
            <Text className="font-semibold text-[10px] text-white uppercase tracking-widest">
              Gạt ngang để xoay · Chọn điểm sáng để xem
            </Text>
          </View>
        </View>
      </View>

      {/* Footer Controls */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        className="bg-surface border-t border-border px-5 pt-6 gap-4"
      >
        {/* Room Note */}
        <View className="bg-surface-muted/30 border border-border rounded-xl p-3.5 flex-row gap-3 items-center">
          <Ionicons
            name="information-circle-outline"
            size={20}
            color="#C65A3A"
          />
          <Text className="flex-1 font-body text-xs text-muted leading-5">
            {currentRoom.note}
          </Text>
        </View>

        {/* Selector Tabs */}
        <View className="flex-row justify-between gap-2">
          {vrRooms.map(room => {
            const isActive = currentRoom.id === room.id
            return (
              <Pressable
                key={room.id}
                onPress={() => handleRoomChange(room)}
                className={`flex-1 py-3 rounded-xl items-center border ${
                  isActive
                    ? 'bg-primary-soft border-primary'
                    : 'bg-surface border-border active:bg-surface-muted'
                }`}
              >
                <Text
                  className={`font-semibold text-[10px] uppercase ${
                    isActive ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {room.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
    </Screen>
  )
}
