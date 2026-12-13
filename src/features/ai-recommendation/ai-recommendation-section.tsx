import * as React from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import type { PersonalRecommendations } from '@/domain/types'
import { RecommendationCard } from './recommendation-card'

const RENTAL_NEEDS_HREF = '/profile/rental-needs' as Href

interface AIRecommendationSectionProps {
  authenticated: boolean
  recommendations: PersonalRecommendations | null
  isLoading: boolean
}

function SectionHeader({
  subtitle,
  showEdit,
}: {
  subtitle?: string
  showEdit: boolean
}): React.ReactElement {
  return (
    <View className="flex-row items-end justify-between px-5">
      <View className="gap-0.5">
        <Text
          style={{ fontFamily: 'BeVietnamPro_700Bold' }}
          className="text-base font-bold text-fg"
        >
          Gợi ý cho bạn
        </Text>
        {subtitle ? (
          <Text className="font-body text-xs text-muted">{subtitle}</Text>
        ) : null}
      </View>
      {showEdit ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(RENTAL_NEEDS_HREF)}
          className="active:opacity-80"
        >
          <Text className="font-bold text-xs text-[#9F3F2A] underline">
            Chỉnh nhu cầu
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function InviteCard({
  icon,
  title,
  description,
  actionLabel,
  href,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  description: string
  actionLabel: string
  href: Href
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={actionLabel}
      onPress={() => router.push(href)}
      className="mx-5 flex-row items-center gap-4 rounded-3xl border border-[#E3D8D0] bg-[#FFFDF9] p-5 active:opacity-90"
    >
      <View className="h-11 w-11 items-center justify-center rounded-full bg-primary/10">
        <Ionicons name={icon} size={20} color="#C65A3A" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="font-display text-sm font-bold text-fg">{title}</Text>
        <Text className="font-body text-xs text-muted leading-relaxed">
          {description}
        </Text>
        <Text className="mt-1 font-bold text-xs text-[#9F3F2A]">
          {actionLabel}
        </Text>
      </View>
    </Pressable>
  )
}

/** Section "Gợi ý cho bạn" trên trang chủ, đọc gợi ý theo nhu cầu đã lưu. */
export function AIRecommendationSection({
  authenticated,
  recommendations,
  isLoading,
}: AIRecommendationSectionProps): React.ReactElement | null {
  if (!authenticated) {
    return (
      <View className="gap-4">
        <SectionHeader showEdit={false} />
        <InviteCard
          icon="log-in-outline"
          title="Đăng nhập để nhận gợi ý riêng"
          description="Khai nhu cầu thuê nhà một lần, căn hộ phù hợp sẽ hiện ngay tại đây."
          actionLabel="Đăng nhập"
          href={'/(auth)/login' as Href}
        />
      </View>
    )
  }

  if (isLoading && !recommendations) {
    return (
      <View className="gap-4">
        <SectionHeader showEdit={false} />
        <View className="items-center justify-center py-10">
          <ActivityIndicator size="small" color="#9F3F2A" />
        </View>
      </View>
    )
  }

  // Lỗi tải gợi ý: không đoán là "chưa lưu nhu cầu", ẩn section
  if (!recommendations) return null

  if (!recommendations.hasNeeds) {
    return (
      <View className="gap-4">
        <SectionHeader showEdit={false} />
        <InviteCard
          icon="home-outline"
          title="Cho chúng tôi biết nhu cầu thuê nhà"
          description="Ngân sách, khu vực và số phòng bạn cần. Chỉ mất chưa đến một phút."
          actionLabel="Thêm nhu cầu"
          href={RENTAL_NEEDS_HREF}
        />
      </View>
    )
  }

  if (recommendations.items.length === 0) {
    return (
      <View className="gap-4">
        <SectionHeader showEdit />
        <View className="mx-5 items-center gap-2 rounded-3xl border border-[#E3D8D0] bg-[#FFFDF9] p-6">
          <Ionicons name="business-outline" size={22} color="#8A7968" />
          <Text className="text-center font-display text-sm font-bold text-fg">
            Chưa có căn hộ phù hợp
          </Text>
          <Text className="text-center font-body text-xs text-muted leading-relaxed">
            Thử tăng ngân sách hoặc chọn khu vực khác trong nhu cầu thuê nhà.
          </Text>
        </View>
      </View>
    )
  }

  return (
    <View className="gap-4">
      <SectionHeader
        showEdit
        subtitle={
          recommendations.relaxed
            ? 'Gần với nhu cầu của bạn'
            : 'Dựa trên nhu cầu bạn đã lưu'
        }
      />
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={recommendations.items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
        renderItem={({ item }) => (
          <View className="w-72">
            <RecommendationCard
              item={item}
              onOpenDetail={() => router.push(`/properties/${item.id}` as Href)}
            />
          </View>
        )}
      />
    </View>
  )
}
