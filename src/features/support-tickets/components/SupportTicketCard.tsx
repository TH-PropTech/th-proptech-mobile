import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { themeColors } from '@/shared/config/theme'

interface SupportTicketCardProps {
  item: {
    _id: string
    subject: string
    category: string
    priority: string
    status: string
    createdAt: string
    slaDeadline: string
  }
  onPress?: () => void
}

export const SupportTicketCard: React.FC<SupportTicketCardProps> = ({
  item,
  onPress,
}) => {
  const getBadgeVariant = (
    status: string
  ): 'primary' | 'warning' | 'success' | 'muted' | 'danger' => {
    switch (status) {
      case 'open':
        return 'primary'
      case 'in_progress':
        return 'warning'
      case 'resolved':
        return 'success'
      case 'closed':
        return 'muted'
      default:
        return 'danger'
    }
  }

  return (
    <Pressable
      className="bg-surface rounded-2xl p-4 mb-3 border border-border active:opacity-90"
      onPress={onPress}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text
          className="font-bold text-sm text-fg flex-1 mr-2"
          numberOfLines={1}
        >
          {item.subject}
        </Text>
        <Badge variant={getBadgeVariant(item.status)}>{item.status}</Badge>
      </View>

      <View className="flex-row items-center justify-between pt-2 border-t border-border/50">
        <Text className="text-xs text-muted font-medium">{item.category}</Text>
        <View className="flex-row items-center gap-1">
          <Ionicons name="time-outline" size={13} color={themeColors.muted} />
          <Text className="text-[11px] text-muted">
            SLA:{' '}
            {new Date(item.slaDeadline).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}
