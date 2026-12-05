import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { TextField } from '@/shared/ui/text-field'
import {
  RATING_KEYS,
  RATING_LABELS,
  createContractReview,
  getContractReview,
  type ApartmentReview,
  type ReviewRatings,
} from '../api/review-api'

const EMPTY: ReviewRatings = {
  responsiveness: 0,
  quality: 0,
  maintenance: 0,
  commitment: 0,
}

/** Đánh giá căn hộ sau khi hợp đồng kết thúc: gửi một lần, sau đó hiện bản đã gửi. */
export function ContractReviewCard({
  contractId,
}: {
  contractId: string
}): React.ReactElement | null {
  const [review, setReview] = useState<ApartmentReview | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [ratings, setRatings] = useState<ReviewRatings>(EMPTY)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getContractReview(contractId)
      .then(result => {
        if (active) setReview(result)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [contractId])

  if (!loaded) return null

  const complete =
    RATING_KEYS.every(key => ratings[key] >= 1) && comment.trim().length >= 10

  const handleSubmit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      setReview(
        await createContractReview(contractId, {
          ratings,
          comment: comment.trim(),
        })
      )
    } catch {
      setError('Không gửi được đánh giá. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="star-outline" size={18} color={themeColors.fg} />
        <Text className="text-base font-bold text-fg">Đánh giá căn hộ</Text>
      </View>
      {review ? (
        <View className="gap-1">
          <Text className="text-sm font-bold text-fg">
            {review.overall.toFixed(1)}/5
          </Text>
          <Text className="text-sm text-fg">{review.comment}</Text>
        </View>
      ) : (
        <View className="gap-3">
          {RATING_KEYS.map(key => (
            <View key={key} className="gap-1">
              <Text className="text-xs text-muted">{RATING_LABELS[key]}</Text>
              <View className="flex-row gap-2">
                {[1, 2, 3, 4, 5].map(score => (
                  <Pressable
                    key={score}
                    accessibilityRole="button"
                    accessibilityLabel={`${RATING_LABELS[key]} ${score} sao`}
                    accessibilityState={{ selected: ratings[key] === score }}
                    onPress={() =>
                      setRatings(current => ({ ...current, [key]: score }))
                    }
                    className="h-10 w-10 items-center justify-center"
                  >
                    <Ionicons
                      name={ratings[key] >= score ? 'star' : 'star-outline'}
                      size={24}
                      color={
                        ratings[key] >= score ? '#F59E0B' : themeColors.muted
                      }
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <TextField
            label="Nhận xét"
            value={comment}
            onChangeText={setComment}
            maxLength={1000}
            multiline
          />
          {error ? (
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {error}
            </Text>
          ) : null}
          <Button
            loading={busy}
            disabled={!complete}
            onPress={() => void handleSubmit()}
          >
            Gửi đánh giá
          </Button>
        </View>
      )}
    </Card>
  )
}
