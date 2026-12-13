import * as React from 'react'
import {
  Text,
  View,
  Pressable,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import type { UseRecommendationReturn } from './use-recommendation'
import { RecommendationCard } from './recommendation-card'

interface AIRecommendationSectionProps {
  authenticated: boolean
  recommendation: UseRecommendationReturn
  onOpenSurvey: () => void
}

export function AIRecommendationSection({
  authenticated,
  recommendation,
  onOpenSurvey,
}: AIRecommendationSectionProps): React.ReactElement {
  if (!authenticated) {
    return (
      <View className="gap-4">
        <View className="px-5 flex-row items-center justify-between">
          <Text className="font-display text-base font-bold text-fg">
            Căn hộ gợi ý cho bạn
          </Text>
        </View>
        <View className="mx-5 bg-[#FFFDF9] border border-[#E3D8D0] rounded-3xl p-6 items-center gap-4 shadow-sm">
          <View className="w-12 h-12 rounded-full bg-primary/5 items-center justify-center">
            <Ionicons name="lock-closed" size={20} color="#C65A3A" />
          </View>
          <Text
            style={{ fontFamily: 'BeVietnamPro_700Bold' }}
            className="text-base font-bold text-fg text-center leading-6"
          >
            Đăng nhập để nhận gợi ý từ Trợ lý ảo TH Proptech
          </Text>
          <Text className="font-body text-xs text-muted text-center leading-relaxed">
            Hệ thống gợi ý căn hộ thông minh bằng Trợ lý ảo TH Proptech yêu cầu
            xác thực tài khoản để phân tích nhân khẩu học, nhu cầu phòng và sở
            thích cá nhân nhằm đề xuất những căn hộ thuê phù hợp nhất cho bạn.
          </Text>
          <Pressable
            onPress={() => router.push('/(auth)/login' as Href)}
            className="w-full bg-[#9F3F2A] py-3 rounded-full items-center justify-center active:opacity-90 flex-row gap-1.5 mt-2"
          >
            <Ionicons name="log-in-outline" size={16} color="#FFF" />
            <Text className="font-bold text-xs text-white">
              Đăng nhập để bắt đầu khảo sát
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }

  if (recommendation.isLoading) {
    return (
      <View className="gap-4">
        <View className="px-5 flex-row items-center justify-between">
          <Text className="font-display text-base font-bold text-fg">
            Đề xuất cá nhân hoá cho bạn
          </Text>
        </View>
        <View className="py-12 items-center justify-center gap-2">
          <ActivityIndicator size="small" color="#9F3F2A" />
          <Text className="font-body text-xs text-muted text-center">
            Đang phân tích gợi ý AI phù hợp nhất...
          </Text>
        </View>
      </View>
    )
  }

  if (!recommendation.hasSubmitted) {
    return (
      <View className="gap-4">
        <View className="px-5 flex-row items-center justify-between">
          <Text className="font-display text-base font-bold text-fg">
            Căn hộ gợi ý cho bạn
          </Text>
        </View>
        <View className="mx-5 bg-[#FFFDF9] border border-[#E3D8D0] rounded-3xl p-6 items-center gap-4 shadow-sm">
          <View className="w-12 h-12 rounded-full bg-primary/5 items-center justify-center">
            <Ionicons name="sparkles" size={20} color="#C65A3A" />
          </View>
          <Text
            style={{ fontFamily: 'BeVietnamPro_700Bold' }}
            className="text-base font-bold text-[#9F3F2A] text-center leading-6"
          >
            Tìm căn hộ phù hợp với nhu cầu và túi tiền của bạn
          </Text>
          <Text className="font-body text-xs text-muted text-center leading-relaxed">
            Bạn chưa thực hiện khảo sát gợi ý. Chỉ cần dành 1 phút cung cấp độ
            tuổi, mức thu nhập hàng tháng và khu vực mong muốn, hệ thống Trí tuệ
            Nhân tạo (AI) sẽ tự động tính toán, đối chiếu để tìm ra những căn hộ
            thuê có chi phí hợp lý và tiện ích phù hợp nhất với bạn.
          </Text>
          <Pressable
            onPress={onOpenSurvey}
            className="w-full bg-[#9F3F2A] py-3 rounded-full items-center justify-center active:opacity-90 flex-row gap-1.5 mt-2"
          >
            <Text className="font-bold text-xs text-white">
              Bắt đầu khảo sát (Mất 1 phút)
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }

  if (recommendation.results.length === 0) {
    return (
      <View className="gap-4">
        <View className="px-5 flex-row items-center justify-between">
          <Text className="font-display text-base font-bold text-fg">
            Đề xuất cá nhân hoá cho bạn
          </Text>
          <Pressable onPress={onOpenSurvey} className="active:opacity-80">
            <Text className="font-bold text-xs text-[#9F3F2A] underline">
              Thay đổi khảo sát
            </Text>
          </Pressable>
        </View>
        <View className="mx-5 bg-[#FFFDF9] border border-[#E3D8D0] rounded-3xl p-6 items-center gap-4 shadow-sm">
          <View className="w-12 h-12 rounded-full bg-primary/5 items-center justify-center">
            <Ionicons name="business-outline" size={20} color="#8A7968" />
          </View>
          <Text
            style={{ fontFamily: 'BeVietnamPro_700Bold' }}
            className="text-base font-bold text-fg text-center leading-6"
          >
            Chưa tìm thấy căn hộ phù hợp hoàn toàn
          </Text>
          <Text className="font-body text-xs text-muted text-center leading-relaxed">
            Hệ thống chưa tìm thấy căn hộ nào khớp với các thông số bạn đã chọn.
            Hãy thử thay đổi thông tin khảo sát (ví dụ như tăng mức thu nhập tối
            đa, chọn “Bất kỳ phường nào” hoặc bỏ bớt các yêu cầu chưa thực sự
            cần thiết) để AI có thể tìm kiếm và đề xuất nhiều kết quả hơn cho
            bạn.
          </Text>
          <Pressable
            onPress={onOpenSurvey}
            className="w-full bg-[#9F3F2A] py-3 rounded-full items-center justify-center active:opacity-90 flex-row gap-1.5 mt-2"
          >
            <Text className="font-bold text-xs text-white">
              Thay đổi thông tin khảo sát
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View className="gap-4">
      <View className="px-5 flex-row items-center justify-between">
        <View className="gap-0.5">
          <View className="flex-row items-center gap-1.5 bg-[#6B8E4E]/10 border border-[#6B8E4E]/20 rounded-full px-2 py-0.5 self-start">
            <Ionicons name="sparkles" size={9} color="#6B8E4E" />
            <Text className="font-mono text-[8px] font-bold uppercase text-[#6B8E4E]">
              Đề xuất cá nhân hoá cho bạn
            </Text>
          </View>
          <Text
            style={{ fontFamily: 'BeVietnamPro_700Bold' }}
            className="text-base font-bold text-fg"
          >
            Căn hộ AI gợi ý phù hợp nhất
          </Text>
        </View>
        <Pressable onPress={onOpenSurvey} className="active:opacity-85">
          <Text className="font-bold text-xs text-[#9F3F2A] underline">
            Thay đổi khảo sát
          </Text>
        </Pressable>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={recommendation.results}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
        renderItem={({ item, index }) => (
          <View className="w-80">
            <RecommendationCard
              apt={item}
              rank={index + 1}
              feedback={recommendation.likedIds[item.id]}
              canFeedback={authenticated}
              onFeedback={type => recommendation.handleFeedback(item.id, type)}
              onOpenDetail={() => router.push(`/properties/${item.id}` as Href)}
              compact
            />
          </View>
        )}
      />
    </View>
  )
}
