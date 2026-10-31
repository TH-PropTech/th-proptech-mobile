import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { maskCitizenId } from '@/shared/lib/format'

interface RecommendationItem {
  id: number
  name: string
  district: string
  rent_price: number
  rooms: number
  has_gym: boolean
  has_parking: boolean
  match_score: number
  confidence: string
  contributions: {
    location: number
    finance: number
    amenities: number
    demographics: number
  }
  reasons: string[]
}

interface KYCSuccessViewProps {
  status: 'pending' | 'verified'
  form: {
    fullName: string
    cccdNumber: string
    dob: string
    address: string
    gender: string
    nationality: string
    placeOfOrigin: string
  }
  recommendations: RecommendationItem[]
  feedbackGiven: Record<number, 'like' | 'dislike'>
  handleFeedback: (itemId: number, type: 'like' | 'dislike') => void
  formatCurrency: (valStr: string) => string
  onBack: () => void
}

export function KYCSuccessView({
  status,
  form,
  recommendations,
  feedbackGiven,
  handleFeedback,
  formatCurrency,
  onBack,
}: KYCSuccessViewProps): React.ReactElement {
  return (
    <View className="gap-6">
      <View className="bg-success-soft border border-success/20 rounded-3xl p-6 items-center gap-4">
        <View className="h-16 w-16 bg-success-soft rounded-full items-center justify-center">
          <Ionicons name="checkmark-circle" size={36} color="#6B8E4E" />
        </View>
        <Text className="font-display font-bold text-lg text-success text-center">
          {status === 'verified'
            ? 'KYC đã được xác minh'
            : 'Hồ sơ KYC đã được gửi'}
        </Text>
        <View className="w-full border-t border-border pt-4 gap-2">
          <View className="flex-row justify-between">
            <Text className="font-body text-xs text-muted">Họ và tên:</Text>
            <Text className="font-semibold text-xs text-fg">
              {form.fullName}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="font-body text-xs text-muted">Số CCCD:</Text>
            <Text className="font-semibold text-xs text-fg">
              {maskCitizenId(form.cccdNumber)}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="font-body text-xs text-muted">Giới tính:</Text>
            <Text className="font-semibold text-xs text-fg">{form.gender}</Text>
          </View>
          <Text className="font-body text-xs text-muted text-center">
            {status === 'verified'
              ? 'Danh tính của bạn đã được nhân viên phê duyệt.'
              : 'Hồ sơ đang chờ nhân viên kiểm tra và phê duyệt.'}
          </Text>
        </View>
      </View>

      <View className="gap-4">
        <Text className="font-display font-bold text-base text-fg">
          Gợi ý Căn hộ từ AI (Naïve Bayes)
        </Text>
        {recommendations.map((b, idx) => {
          const isTop1 = idx === 0
          const isLiked = feedbackGiven[b.id] === 'like'
          const isDisliked = feedbackGiven[b.id] === 'dislike'

          return (
            <View
              key={b.id}
              className={`border rounded-2xl p-4 bg-white ${
                isTop1 ? 'border-primary/40 bg-primary-soft/5' : 'border-border'
              }`}
            >
              {isTop1 && (
                <Text className="text-[10px] font-bold text-primary mb-2">
                  TOP 1 GỢI Ý
                </Text>
              )}

              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="font-display font-bold text-sm text-fg">
                    {b.name}
                  </Text>
                  <Text className="font-body text-xs text-muted">
                    {b.district}, TP.HCM
                  </Text>
                </View>
                <View className="items-end gap-1.5">
                  <View className="bg-primary-soft px-2 py-0.5 rounded-full border border-primary/20">
                    <Text className="text-[10px] font-bold text-primary">
                      {b.match_score}% Hợp
                    </Text>
                  </View>
                  <View className="flex-row gap-1">
                    <Pressable
                      disabled={isLiked || isDisliked}
                      onPress={() => handleFeedback(b.id, 'like')}
                      className={`p-1 border rounded-lg ${
                        isLiked
                          ? 'bg-success-soft border-success'
                          : 'border-border bg-white'
                      }`}
                    >
                      <Ionicons
                        name="thumbs-up"
                        size={12}
                        color={isLiked ? '#6B8E4E' : '#A49389'}
                      />
                    </Pressable>
                    <Pressable
                      disabled={isLiked || isDisliked}
                      onPress={() => handleFeedback(b.id, 'dislike')}
                      className={`p-1 border rounded-lg ${
                        isDisliked
                          ? 'bg-danger-soft border-danger'
                          : 'border-border bg-white'
                      }`}
                    >
                      <Ionicons
                        name="thumbs-down"
                        size={12}
                        color={isDisliked ? '#E5484D' : '#A49389'}
                      />
                    </Pressable>
                  </View>
                </View>
              </View>

              <View className="flex-row justify-between border-t border-b border-border/60 py-2.5 my-2.5">
                <View>
                  <Text className="text-[9px] text-muted">Giá thuê</Text>
                  <Text className="font-mono text-xs font-bold text-primary">
                    {formatCurrency(b.rent_price.toString())}
                  </Text>
                </View>
                <View>
                  <Text className="text-[9px] text-muted">Thiết kế</Text>
                  <Text className="text-xs font-semibold text-fg">
                    {b.rooms} PN
                  </Text>
                </View>
                <View>
                  <Text className="text-[9px] text-muted">Tiện ích</Text>
                  <Text className="text-xs font-semibold text-fg">
                    {b.has_gym ? 'Gym' : ''} {b.has_parking ? 'Đỗ xe' : ''}
                  </Text>
                </View>
              </View>

              <View className="bg-surface/50 p-2.5 rounded-xl border border-border/40 gap-1.5">
                <Text className="text-[9px] font-bold text-muted uppercase">
                  AI Breakdown (Độ tin cậy: {b.confidence})
                </Text>
                {[
                  {
                    label: 'Vị trí',
                    val: b.contributions.location,
                    color: '#6B8E4E',
                  },
                  {
                    label: 'Tài chính',
                    val: b.contributions.finance,
                    color: '#C65A3A',
                  },
                  {
                    label: 'Tiện ích',
                    val: b.contributions.amenities,
                    color: '#D4AF37',
                  },
                ].map(bar => (
                  <View key={bar.label} className="flex-row items-center gap-2">
                    <Text className="text-[9px] text-muted w-14">
                      {bar.label}
                    </Text>
                    <View className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                      <View
                        className="h-full rounded-full"
                        style={{
                          width: `${bar.val}%`,
                          backgroundColor: bar.color,
                        }}
                      />
                    </View>
                    <Text
                      className="text-[9px] font-bold text-right w-8"
                      style={{ color: bar.color }}
                    >
                      {bar.val}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )
        })}
      </View>
      <Button className="w-full mt-4" onPress={onBack}>
        Quay lại trang cá nhân
      </Button>
    </View>
  )
}
