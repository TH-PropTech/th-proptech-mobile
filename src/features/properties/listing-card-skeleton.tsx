import { View } from 'react-native'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/cn'

interface ListingCardSkeletonProps {
  /** `property` khớp kích thước PropertyCard, `project` khớp ProjectCard. */
  variant?: 'property' | 'project'
}

/** Thẻ giữ chỗ cùng khung với PropertyCard/ProjectCard, tránh giật bố cục khi dữ liệu về. */
export function ListingCardSkeleton({
  variant = 'property',
}: ListingCardSkeletonProps): React.ReactElement {
  const isProject = variant === 'project'
  return (
    <View
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-surface',
        isProject ? 'h-[290px]' : 'h-[340px]'
      )}
    >
      <Skeleton
        className={cn('w-full rounded-none', isProject ? 'h-36' : 'h-44')}
      />
      <View className="flex-1 justify-between p-4">
        <View className="gap-2">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </View>
        <View className="flex-row items-end justify-between">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/5" />
        </View>
      </View>
    </View>
  )
}

export function ListingCardSkeletonList({
  variant = 'property',
  count = 3,
}: ListingCardSkeletonProps & { count?: number }): React.ReactElement {
  return (
    <View
      className="gap-4"
      accessible
      accessibilityLabel="Đang tải danh sách"
      accessibilityState={{ busy: true }}
    >
      {Array.from({ length: count }, (_, index) => (
        <ListingCardSkeleton key={index} variant={variant} />
      ))}
    </View>
  )
}
