import React from 'react'
import { View, Text } from 'react-native'
import type { PropertyDetail } from '@/domain/types'

interface PropertySpecificationsProps {
  property: PropertyDetail
}

export function PropertySpecifications({
  property,
}: PropertySpecificationsProps): React.ReactElement {
  return (
    <View className="gap-3">
      <Text className="font-display font-bold text-base text-fg">
        Thông số căn hộ
      </Text>
      <View className="bg-surface border border-border rounded-2xl p-4 gap-3">
        {[
          { label: 'Hướng nhà', value: property.direction },
          { label: 'Hướng ban công', value: property.balconyDirection },
          { label: 'Tình trạng bàn giao', value: property.furniture },
          { label: 'Thời gian dọn vào', value: property.moveInTime },
          { label: 'Điện', value: property.electricity },
          { label: 'Nước', value: property.water },
        ].map((spec, index) => (
          <View
            key={index}
            className={`flex-row justify-between py-1.5 ${
              index > 0 ? 'border-t border-border/40' : ''
            }`}
          >
            <Text className="font-body text-sm text-muted">{spec.label}</Text>
            <Text className="font-semibold text-sm text-fg">{spec.value}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
