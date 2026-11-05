import React from 'react'
import { Image, Text, View, Pressable } from 'react-native'
import { Card } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Ionicons } from '@expo/vector-icons'
import type { PropertyDetail } from '@/domain/types'
import { formatVndDigits } from '@/shared/lib/format'

interface PostingStatusCardProps {
  item: PropertyDetail
  onRenew?: (id: string) => void
  onEdit?: (item: PropertyDetail) => void
  onPressDetails?: (id: string) => void
  renewingId?: string | undefined
}

export function PostingStatusCard({
  item,
  onRenew,
  onEdit,
  onPressDetails,
  renewingId,
}: PostingStatusCardProps): React.ReactElement {
  // Format price
  // API trả giá thuê bằng VND.
  const priceText = `${formatVndDigits(String(Math.round(item.priceMonthly)))} ₫/tháng`
  const areaText = `${item.area} m²`

  const getStatusConfig = (
    status: string
  ): {
    text: string
    variant: 'success' | 'warning' | 'danger' | 'muted' | 'primary'
  } => {
    switch (status) {
      case 'available':
        return { text: 'Hoạt động', variant: 'success' as const }
      case 'pending':
        return { text: 'Chờ duyệt', variant: 'warning' as const }
      case 'rejected':
        return { text: 'Bị từ chối', variant: 'danger' as const }
      case 'expired':
        return { text: 'Hết hạn', variant: 'muted' as const }
      default:
        return { text: status, variant: 'primary' as const }
    }
  }

  const { text: statusText, variant: statusVariant } = getStatusConfig(
    item.status
  )
  const isRenewing = renewingId === item.id

  // Calculate days remaining if active
  let daysRemaining: number | null = null
  if (item.status === 'available' && item.expiresAt) {
    const expires = new Date(item.expiresAt)
    const now = new Date()
    const diffTime = expires.getTime() - now.getTime()
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  return (
    <Card className="p-4 bg-white border border-border gap-3 mb-4">
      {/* Upper Section: Image & Basic Info */}
      <Pressable
        onPress={() => onPressDetails?.(item.id)}
        className="flex-row gap-3 active:opacity-90"
      >
        <Image
          source={{
            uri:
              item.image ||
              'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=300&q=80',
          }}
          className="w-20 h-20 rounded-xl bg-surface-muted object-cover"
        />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center justify-between">
            <Badge variant={statusVariant}>{statusText}</Badge>
            {daysRemaining !== null && daysRemaining > 0 && (
              <Text className="font-semibold text-[10px] text-success">
                Còn {daysRemaining} ngày
              </Text>
            )}
          </View>
          <Text
            className="font-display font-bold text-xs text-fg leading-snug"
            numberOfLines={2}
          >
            {item.title}
          </Text>
          <Text className="font-body text-[10px] text-muted" numberOfLines={1}>
            {item.projectName || item.location}
          </Text>
          <View className="flex-row gap-3 items-center mt-0.5">
            <Text className="font-bold text-xs text-primary">{priceText}</Text>
            <View className="w-1 h-1 rounded-full bg-muted" />
            <Text className="font-body text-[11px] text-muted">{areaText}</Text>
          </View>
        </View>
      </Pressable>

      {/* Middle Section: Reason for rejection */}
      {item.status === 'rejected' && item.rejectedReason && (
        <View className="bg-danger/5 border border-danger/10 p-3 rounded-xl gap-1">
          <View className="flex-row items-center gap-1">
            <Ionicons name="alert-circle" size={14} color="#D9534F" />
            <Text className="font-bold text-[10px] text-danger uppercase tracking-wider">
              Lý do từ chối
            </Text>
          </View>
          <Text className="font-body text-xs text-fg leading-relaxed">
            {item.rejectedReason}
          </Text>
        </View>
      )}

      {/* Action Buttons Section */}
      <View className="flex-row gap-3 border-t border-border pt-3 justify-end">
        {item.status === 'rejected' && onEdit && (
          <Button
            variant="secondary"
            onPress={() => onEdit(item)}
            className="px-4 min-h-9 rounded-lg"
            icon={<Ionicons name="create-outline" size={14} color="#2B211E" />}
          >
            Sửa & Nộp lại
          </Button>
        )}

        {(item.status === 'expired' || item.status === 'available') &&
          onRenew && (
            <Button
              variant="primary"
              onPress={() => onRenew(item.id)}
              loading={isRenewing}
              disabled={isRenewing}
              className="px-4 min-h-9 rounded-lg"
              icon={<Ionicons name="refresh-outline" size={14} color="white" />}
            >
              {item.status === 'expired' ? 'Gia hạn (30 ngày)' : 'Gia hạn sớm'}
            </Button>
          )}

        <Button
          variant="ghost"
          onPress={() => onPressDetails?.(item.id)}
          className="px-4 min-h-9 rounded-lg"
        >
          Xem chi tiết
        </Button>
      </View>
    </Card>
  )
}
