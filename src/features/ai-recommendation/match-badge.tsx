import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

/** Đánh dấu căn hộ nằm trong danh sách gợi ý theo nhu cầu đã lưu. */
export function MatchBadge(): React.ReactElement {
  return (
    <View className="flex-row items-center gap-1 self-start rounded-full bg-[#6B8E4E] px-2.5 py-1">
      <Ionicons name="heart" size={10} color="#FFF" />
      <Text className="font-bold text-[10px] text-white">Phù hợp với bạn</Text>
    </View>
  )
}
