import { Text, View } from 'react-native'
import { cn } from '@/shared/lib/cn'

interface InfoRowProps {
  label: string
  value: string
  valueClassName?: string
}

/**
 * Một dòng "nhãn: giá trị". Nhãn giữ nguyên, giá trị co giãn và xuống dòng
 * khi dài thay vì tràn khỏi thẻ (RN không kế thừa cỡ chữ từ View cha).
 */
export function InfoRow({
  label,
  value,
  valueClassName,
}: InfoRowProps): React.ReactElement {
  return (
    <View className="flex-row items-start justify-between gap-3">
      <Text className="shrink-0 font-body text-xs font-medium text-muted">
        {label}
      </Text>
      <Text
        className={cn(
          'flex-1 text-right font-body text-xs font-bold text-fg',
          valueClassName
        )}
      >
        {value}
      </Text>
    </View>
  )
}
