import React from 'react'
import { Modal, View, Text, Pressable, Image, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

interface GalleryLightboxModalProps {
  visible: boolean
  onClose: () => void
  gallery: string[]
  lightboxIndex: number
  setLightboxIndex: React.Dispatch<React.SetStateAction<number>>
  labels: string[]
}

export function GalleryLightboxModal({
  visible,
  onClose,
  gallery,
  lightboxIndex,
  setLightboxIndex,
  labels,
}: GalleryLightboxModalProps): React.ReactElement {
  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <View className="flex-1 bg-black justify-between py-12">
        <View className="px-5 flex-row justify-between items-center mt-4">
          <Text className="text-white font-semibold text-xs bg-white/10 px-3 py-1.5 rounded-full">
            {labels[lightboxIndex] || 'Hình ảnh'} ({lightboxIndex + 1} /{' '}
            {gallery.length})
          </Text>
          <Pressable
            onPress={onClose}
            className="h-9 w-9 items-center justify-center rounded-full bg-white/20 active:scale-95"
          >
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Main Image View */}
        <View className="flex-1 justify-center items-center relative">
          <Image
            source={{ uri: gallery[lightboxIndex] }}
            className="w-screen h-[450px]"
            resizeMode="contain"
          />
          {/* Prev/Next arrows overlay */}
          <View className="absolute left-4 right-4 flex-row justify-between w-[92%] z-30">
            <Pressable
              onPress={() =>
                setLightboxIndex(
                  prev => (prev - 1 + gallery.length) % gallery.length
                )
              }
              className="h-12 w-12 items-center justify-center rounded-full bg-black/45 active:scale-90"
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() =>
                setLightboxIndex(prev => (prev + 1) % gallery.length)
              }
              className="h-12 w-12 items-center justify-center rounded-full bg-black/45 active:scale-90"
            >
              <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Thumbnails */}
        <View className="h-16 justify-center items-center">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
          >
            {gallery.map((url, idx) => (
              <Pressable
                key={idx}
                onPress={() => setLightboxIndex(idx)}
                className={`w-14 h-10 rounded-lg overflow-hidden border-2 ${
                  lightboxIndex === idx
                    ? 'border-primary'
                    : 'border-transparent opacity-60'
                }`}
              >
                <Image
                  source={{ uri: url }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
