import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export function LandlordReviews(): React.ReactElement {
  const ratings = {
    responsiveness: 4.8,
    quality: 4.5,
    maintenance: 4.7,
    commitment: 5.0,
    overall: 4.8,
  }

  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3.5">
      <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
        <Ionicons name="chatbox-ellipses" size={16} color="#C65A3A" />
        <Text className="font-display text-xs font-bold text-fg">
          Đánh giá & Phản hồi từ khách thuê
        </Text>
      </View>

      <View className="flex-row gap-4 items-center justify-between">
        <View className="items-center justify-center bg-surface-muted/30 rounded-xl p-3 w-24 gap-0.5">
          <Text className="text-xl font-extrabold text-fg font-mono leading-none">
            {ratings.overall.toFixed(1)}
          </Text>
          <Text className="text-[9px] text-muted font-bold uppercase text-center">
            Trung bình
          </Text>
          <View className="flex-row gap-0.5 mt-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Ionicons
                key={star}
                name={
                  star <= Math.round(ratings.overall) ? 'star' : 'star-outline'
                }
                size={10}
                color="#D08770"
              />
            ))}
          </View>
        </View>

        <View className="flex-1 gap-2 text-[10px]">
          <View className="flex-row justify-between items-center bg-surface/40 border border-border/50 rounded-lg p-2">
            <Text className="text-muted font-medium">Phản hồi (Tốc độ)</Text>
            <Text className="font-bold text-fg font-mono">
              {ratings.responsiveness.toFixed(1)}
            </Text>
          </View>
          <View className="flex-row justify-between items-center bg-surface/40 border border-border/50 rounded-lg p-2">
            <Text className="text-muted font-medium">Chất lượng phòng</Text>
            <Text className="font-bold text-fg font-mono">
              {ratings.quality.toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      <View className="bg-surface/50 border border-border/60 rounded-xl p-3 gap-1 text-[10px]">
        <View className="flex-row justify-between items-center text-[9px] pb-1">
          <Text className="font-bold text-fg">Nguyễn Văn A</Text>
          <Text className="text-muted">08/06/2026</Text>
        </View>
        <Text className="text-muted font-body leading-relaxed italic">
          {
            '“Chủ nhà thân thiện, phản hồi tin nhắn rất nhanh. Căn hộ bàn giao sạch sẽ, đúng hiện trạng quảng cáo.”'
          }
        </Text>
      </View>
    </View>
  )
}
