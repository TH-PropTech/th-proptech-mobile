import React from 'react'
import { View, Text } from 'react-native'
import type { PropertyDetail } from '@/domain/types'
import {
  displayOrNotUpdated,
  NOT_UPDATED_LABEL,
} from '@/features/contracts/lib/contract-labels'

interface PropertySpecificationsProps {
  property: PropertyDetail
}

export interface SpecRow {
  label: string
  value: string
  missing: boolean
}

/** Trường trống hiện "Chưa cập nhật" thay vì dòng rỗng. */
export function buildSpecRows(property: PropertyDetail): SpecRow[] {
  return [
    { label: 'Hướng nhà', value: property.direction },
    { label: 'Hướng ban công', value: property.balconyDirection },
    { label: 'Tình trạng bàn giao', value: property.furniture },
    { label: 'Thời gian dọn vào', value: property.moveInTime },
    { label: 'Điện', value: property.electricity },
    { label: 'Nước', value: property.water },
  ].map(spec => {
    const value = displayOrNotUpdated(spec.value)
    return { label: spec.label, value, missing: value === NOT_UPDATED_LABEL }
  })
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
        {buildSpecRows(property).map((spec, index) => (
          <View
            key={spec.label}
            className={`flex-row justify-between py-1.5 ${
              index > 0 ? 'border-t border-border/40' : ''
            }`}
          >
            <Text className="font-body text-sm text-muted">{spec.label}</Text>
            <Text
              className={
                spec.missing
                  ? 'text-sm italic text-muted'
                  : 'font-semibold text-sm text-fg'
              }
            >
              {spec.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}
