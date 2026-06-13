import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export function LandlordKpis(): React.ReactElement {
  return (
    <View className="flex-row flex-wrap gap-2 text-left">
      <View className="flex-1 min-w-[45%] bg-white border border-border rounded-xl p-3 flex-row items-center gap-3">
        <View className="h-8 w-8 rounded-full bg-primary-soft items-center justify-center text-primary shrink-0">
          <Ionicons name="business" size={16} color="#C65A3A" />
        </View>
        <View className="flex-1">
          <Text className="text-[9px] text-muted font-bold uppercase tracking-wider block">
            Căn hộ
          </Text>
          <Text className="text-sm font-bold text-fg block font-mono">3</Text>
        </View>
      </View>

      <View className="flex-1 min-w-[45%] bg-white border border-border rounded-xl p-3 flex-row items-center gap-3">
        <View className="h-8 w-8 rounded-full bg-success-soft items-center justify-center text-success shrink-0">
          <Ionicons name="trending-up" size={16} color="#6B8E4E" />
        </View>
        <View className="flex-1">
          <Text className="text-[9px] text-muted font-bold uppercase tracking-wider block">
            Lấp đầy
          </Text>
          <Text className="text-sm font-bold text-fg block font-mono">
            66.7%
          </Text>
        </View>
      </View>

      <View className="flex-1 min-w-[45%] bg-white border border-border rounded-xl p-3 flex-row items-center gap-3">
        <View className="h-8 w-8 rounded-full bg-secondary-soft items-center justify-center text-secondary shrink-0">
          <Ionicons name="cash" size={16} color="#3E6B89" />
        </View>
        <View className="flex-1">
          <Text className="text-[9px] text-muted font-bold uppercase tracking-wider block">
            Doanh thu
          </Text>
          <Text className="text-sm font-bold text-fg block font-mono">
            36M VND
          </Text>
        </View>
      </View>

      <View className="flex-1 min-w-[45%] bg-white border border-border rounded-xl p-3 flex-row items-center gap-3">
        <View className="h-8 w-8 rounded-full bg-warning-soft items-center justify-center text-warning shrink-0">
          <Ionicons name="alert-circle" size={16} color="#D08770" />
        </View>
        <View className="flex-1">
          <Text className="text-[9px] text-muted font-bold uppercase tracking-wider block">
            Sự cố chờ
          </Text>
          <Text className="text-sm font-bold text-warning block font-mono font-bold">
            1
          </Text>
        </View>
      </View>
    </View>
  )
}
