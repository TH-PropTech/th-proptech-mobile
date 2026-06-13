import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'

interface LandlordTenantInfoProps {
  propertyId: string
}

export function LandlordTenantInfo({
  propertyId,
}: LandlordTenantInfoProps): React.ReactElement {
  if (propertyId === 'prop-2') {
    return (
      <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3">
        <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
          <View className="flex-row items-center gap-2">
            <Ionicons name="eye" size={16} color="#C65A3A" />
            <Text className="font-display text-xs font-bold text-fg">
              Thống kê tin đăng quảng cáo
            </Text>
          </View>
          <Badge variant="warning">Đang chờ cọc</Badge>
        </View>

        <View className="flex-row justify-between text-xs py-1">
          <View className="items-center flex-1 border-r border-border/60">
            <Text className="text-[10px] text-muted font-bold uppercase">
              Lượt xem
            </Text>
            <Text className="text-sm font-bold text-fg mt-0.5 font-mono">
              342
            </Text>
          </View>
          <View className="items-center flex-1 border-r border-border/60">
            <Text className="text-[10px] text-muted font-bold uppercase">
              Lượt lưu
            </Text>
            <Text className="text-sm font-bold text-fg mt-0.5 font-mono">
              18
            </Text>
          </View>
          <View className="items-center flex-1">
            <Text className="text-[10px] text-muted font-bold uppercase">
              Lịch hẹn
            </Text>
            <Text className="text-sm font-bold text-fg mt-0.5 font-mono">
              5
            </Text>
          </View>
        </View>
      </View>
    )
  }

  if (propertyId === 'prop-3') {
    return (
      <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3">
        <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
          <View className="flex-row items-center gap-2">
            <Ionicons name="business" size={16} color="#C65A3A" />
            <Text className="font-display text-xs font-bold text-fg">
              Trạng thái căn hộ trống
            </Text>
          </View>
          <Badge variant="muted" className="bg-surface-muted text-muted">
            Trống
          </Badge>
        </View>
        <Text className="text-xs text-muted leading-relaxed">
          Căn hộ hiện đang để trống, chưa có khách thuê hay hợp đồng được thiết
          lập. Hãy đăng tin quảng cáo tìm khách thuê mới.
        </Text>
      </View>
    )
  }

  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3">
      <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="person" size={16} color="#C65A3A" />
          <Text className="font-display text-xs font-bold text-fg">
            Thông tin khách thuê hiện tại
          </Text>
        </View>
        <Badge variant="success">Đang thuê</Badge>
      </View>

      <View className="gap-2 text-xs">
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Khách thuê</Text>
          <Text className="font-bold text-fg">Nguyễn Văn A</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Số điện thoại</Text>
          <Text className="font-bold text-fg font-mono">0901 234 567</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Thời hạn hợp đồng</Text>
          <Text className="font-bold text-fg">
            10/06/2026 - 10/06/2027 (12 tháng)
          </Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Độ uy tín (Credit)</Text>
          <Text className="font-bold text-success font-mono">
            780 / 850 (Vàng)
          </Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium font-bold text-fg">
            Lịch sử thanh toán
          </Text>
          <Text className="font-bold text-success font-mono font-bold">
            Đúng hạn 100%
          </Text>
        </View>
      </View>
    </View>
  )
}
