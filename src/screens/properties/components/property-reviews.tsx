import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import {
  RATING_KEYS,
  RATING_LABELS,
  getApartmentReviews,
  type ApartmentReviewList,
} from '@/features/contracts/api/review-api'

/** Đánh giá thật của căn hộ: điểm trung bình theo tiêu chí và danh sách mới nhất trước. */
export function PropertyReviews({
  apartmentId,
}: {
  apartmentId: string
}): React.ReactElement {
  const [data, setData] = useState<ApartmentReviewList | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    getApartmentReviews(apartmentId)
      .then(result => {
        if (active) setData(result)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [apartmentId])

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-base font-bold text-fg">
          Đánh giá khách thuê
        </Text>
        {data?.averages ? (
          <Text className="text-xs font-bold text-warning">
            {data.averages.overall.toFixed(1)}/5 · {data.count} đánh giá
          </Text>
        ) : null}
      </View>
      <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
        {failed ? (
          <Text className="text-xs text-danger">Không tải được đánh giá.</Text>
        ) : !data ? (
          <Text className="text-xs text-muted">Đang tải đánh giá...</Text>
        ) : data.count === 0 ? (
          <Text className="text-xs text-muted">
            Chưa có đánh giá. Khách thuê đánh giá được sau khi kết thúc hợp
            đồng.
          </Text>
        ) : (
          <>
            {data.averages ? (
              <View className="flex-row flex-wrap gap-2">
                {RATING_KEYS.map(key => (
                  <Text
                    key={key}
                    className="rounded-full bg-surface-muted px-2 py-1 text-[11px] text-fg"
                  >
                    {RATING_LABELS[key]}: {data.averages?.[key].toFixed(1)}
                  </Text>
                ))}
              </View>
            ) : null}
            {data.items.map(review => (
              <View key={review.id} className="gap-1">
                <View className="flex-row justify-between">
                  <Text className="font-bold text-fg">{review.authorName}</Text>
                  <Text className="text-xs text-muted">
                    {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                  </Text>
                </View>
                <Text className="text-xs font-bold text-warning">
                  {review.overall.toFixed(1)} sao
                </Text>
                <Text className="text-sm text-fg">{review.comment}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  )
}
