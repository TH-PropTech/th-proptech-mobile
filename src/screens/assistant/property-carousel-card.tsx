import { Image, Pressable, Text, View } from 'react-native'

export interface PropertyCardData {
  id: string
  title: string
  price: number
  image: string
  location: string
  landlordName?: string
  landlordPhone?: string
}

interface PropertyCarouselCardProps {
  card: PropertyCardData
  formattedPrice: string
  onPressDetails: () => void
  onPressBook: () => void
}

/**
 * Horizontal recommendation card inside the AI assistant chat.
 * Stacks price above the action row so long VND amounts never clip buttons.
 */
export function PropertyCarouselCard({
  card,
  formattedPrice,
  onPressDetails,
  onPressBook,
}: PropertyCarouselCardProps): React.ReactElement {
  return (
    <View className="bg-surface border border-border rounded-2xl overflow-hidden w-64 mr-3 shadow-sm">
      <Pressable onPress={onPressDetails}>
        <Image
          source={{ uri: card.image }}
          className="h-28 w-full"
          resizeMode="cover"
        />
      </Pressable>
      <View className="p-3 gap-1">
        <Text
          numberOfLines={1}
          className="font-display font-semibold text-xs text-fg"
        >
          {card.title}
        </Text>
        <Text numberOfLines={1} className="font-body text-[10px] text-muted">
          {card.location}
        </Text>
        {card.landlordName && (
          <Text numberOfLines={1} className="font-body text-[9px] text-primary">
            Chủ: {card.landlordName}
          </Text>
        )}
        <View className="mt-2 pt-2 border-t border-border/30 gap-2">
          <Text numberOfLines={1} className="font-bold text-xs text-primary">
            {formattedPrice}
          </Text>
          <View className="flex-row gap-2">
            <Pressable
              onPress={onPressDetails}
              className="flex-1 bg-primary py-1.5 px-2 rounded-lg items-center justify-center"
            >
              <Text className="text-[11px] text-white font-medium">
                Chi tiết
              </Text>
            </Pressable>
            <Pressable
              onPress={onPressBook}
              className="flex-1 border border-primary py-1.5 px-2 rounded-lg items-center justify-center"
            >
              <Text className="text-[11px] text-primary font-medium">
                Đặt lịch
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  )
}
