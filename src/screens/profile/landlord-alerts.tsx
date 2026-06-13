import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export function LandlordAlerts(): React.ReactElement {
  return (
    <View className="gap-2.5">
      <View className="flex-row items-center gap-3 bg-warning-soft border border-warning/15 p-3.5 rounded-xl text-left">
        <Ionicons name="time" size={16} color="#D08770" className="shrink-0" />
        <View className="flex-1">
          <Text className="text-xs font-bold text-fg">
            Studio #204: Chờ khách nộp cọc đã 3 ngày
          </Text>
          <Text className="text-[10px] text-muted mt-0.5">
            Giao dịch chuyển cọc sẽ hết hạn tự động trong 24h tới.
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-3 bg-danger-soft border border-danger/15 p-3.5 rounded-xl text-left">
        <Ionicons
          name="alert-circle"
          size={16}
          color="#C65A3A"
          className="shrink-0"
        />
        <View className="flex-1">
          <Text className="text-xs font-bold text-fg">
            Căn hộ #102: 1 yêu cầu bảo trì đang chờ phê duyệt
          </Text>
          <Text className="text-[10px] text-muted mt-0.5">
            Khách báo hỏng vòi nước nhà tắm. Vui lòng phản hồi sớm.
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-3 bg-primary-soft border border-primary/15 p-3.5 rounded-xl text-left">
        <Ionicons
          name="calendar"
          size={16}
          color="#C65A3A"
          className="shrink-0"
        />
        <View className="flex-1">
          <Text className="text-xs font-bold text-fg">
            2 lịch hẹn xem nhà mới chờ xác nhận
          </Text>
          <Text className="text-[10px] text-muted mt-0.5">
            Xem Studio #204 và Căn hộ #403 vào cuối tuần này.
          </Text>
        </View>
      </View>
    </View>
  )
}
