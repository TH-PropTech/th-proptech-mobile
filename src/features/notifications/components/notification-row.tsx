import { Pressable, Text, View } from 'react-native'
import { formatNotificationTime } from '../lib/notification-time'
import type { NotificationItem } from '../api/notifications-api'

interface NotificationRowProps {
  item: NotificationItem
  onPress: (item: NotificationItem) => void
}

export function NotificationRow({
  item,
  onPress,
}: NotificationRowProps): React.ReactElement {
  const time = formatNotificationTime(item.createdAt)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.isRead ? '' : 'Chưa đọc. '}${item.title}`}
      onPress={() => onPress(item)}
      className={`min-h-11 flex-row gap-3 rounded-2xl border border-border p-4 active:bg-surface-muted ${
        item.isRead ? 'bg-surface' : 'bg-primary/5'
      }`}
    >
      <View
        className={`mt-1.5 h-2.5 w-2.5 rounded-full ${
          item.isRead ? 'bg-transparent' : 'bg-primary'
        }`}
      />
      <View className="flex-1">
        <Text
          className={`font-body text-sm text-fg ${
            item.isRead ? '' : 'font-bold'
          }`}
        >
          {item.title}
        </Text>
        <Text className="mt-1 font-body text-xs text-muted">{item.body}</Text>
        {time ? (
          <Text className="mt-2 font-body text-[11px] text-muted">{time}</Text>
        ) : null}
      </View>
    </Pressable>
  )
}
