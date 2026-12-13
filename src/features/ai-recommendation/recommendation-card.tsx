import * as React from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { RecommendationResult } from '@/domain/types'

/**
 * Card kết quả gợi ý theo giao diện gốc của engine Python
 * (banner TOP 1, badge "% Hợp", ô thông số, AI Decision Breakdown, chip lý do),
 * xếp lại cho màn hình điện thoại: thông số 2×2, nút hành động ở cuối card.
 */

type IoniconName = React.ComponentProps<typeof Ionicons>['name']

interface RecommendationCardProps {
  apt: RecommendationResult
  rank: number
  feedback?: 'like' | 'dislike' | undefined
  canFeedback: boolean
  onFeedback: (type: 'like' | 'dislike') => void
  onOpenDetail: () => void
  /** Rút gọn cho danh sách cuộn ngang: tối đa 2 lý do. */
  compact?: boolean
}

const formatVnd = (num: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)

/** Ngưỡng màu giống bản Python: ≥80 xanh lá, ≥60 xanh dương, ≥40 cam, còn lại đỏ. */
function matchColor(score: number): string {
  if (score >= 80) return '#10b981'
  if (score >= 60) return '#3b82f6'
  if (score >= 40) return '#f59e0b'
  return '#ef4444'
}

function reasonIcon(reason: string): IoniconName {
  const r = reason.toLowerCase()
  if (/ngân sách|thu nhập|tối đa|giá thuê|chiếm|chi phí/.test(r))
    return 'wallet-outline'
  if (/quận|phường|giáp ranh|đúng|khu vực|nằm tại|tỉnh\/thành/.test(r))
    return 'location-outline'
  if (/pn\b/.test(r)) return 'bed-outline'
  if (/gym|sức khỏe/.test(r)) return 'barbell-outline'
  if (/đỗ xe/.test(r)) return 'car-outline'
  if (/tuổi|cộng đồng/.test(r)) return 'people-outline'
  if (/xu hướng|ưa chuộng/.test(r)) return 'sparkles-outline'
  return 'checkmark'
}

const XAI_ROWS: {
  key: keyof RecommendationResult['contributions']
  label: string
  color: string
}[] = [
  { key: 'location', label: 'Vị trí', color: '#10b981' },
  { key: 'finance', label: 'Tài chính', color: '#3b82f6' },
  { key: 'amenities', label: 'Tiện ích', color: '#f59e0b' },
  { key: 'demographics', label: 'Cộng đồng', color: '#6366f1' },
]

export function RecommendationCard({
  apt,
  rank,
  feedback,
  canFeedback,
  onFeedback,
  onOpenDetail,
  compact = false,
}: RecommendationCardProps): React.ReactElement {
  const isTop1 = rank === 1
  const color = matchColor(apt.match_score)
  const reasons = compact ? apt.reasons.slice(0, 2) : apt.reasons

  return (
    <View
      className={`rounded-2xl bg-[#fffdf9] overflow-hidden ${
        isTop1 ? 'border-2 border-[#c65a3a]' : 'border border-[#e3d8d0]'
      }`}
    >
      {isTop1 && (
        <View className="self-start flex-row items-center gap-1 bg-[#c65a3a] px-2.5 py-1 rounded-br-lg">
          <Ionicons name="trophy" size={10} color="#FFFFFF" />
          <Text className="text-[9px] font-bold uppercase tracking-wider text-white">
            Top 1 Recommendation
          </Text>
        </View>
      )}

      <View className={`px-4 pb-4 gap-3 ${isTop1 ? 'pt-2.5' : 'pt-4'}`}>
        {/* Header: tên + độ hợp */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text
              style={{ fontFamily: 'BeVietnamPro_700Bold' }}
              className="text-base font-bold text-[#2b211e]"
              numberOfLines={2}
            >
              {apt.name}
            </Text>
            <View className="flex-row items-center gap-1">
              <Ionicons name="location-outline" size={12} color="#7a6a61" />
              <Text className="flex-1 text-xs text-[#7a6a61]" numberOfLines={1}>
                {apt.district}
              </Text>
            </View>
          </View>
          <View
            className="flex-row items-center gap-1.5 rounded-xl border px-2.5 py-1"
            style={{ backgroundColor: `${color}14`, borderColor: `${color}33` }}
          >
            <View
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            <Text className="font-mono text-xs font-bold" style={{ color }}>
              {apt.match_score}% Hợp
            </Text>
          </View>
        </View>

        {/* Thông số 2×2 */}
        <View className="flex-row flex-wrap rounded-xl border border-dashed border-[#e3d8d0] bg-[#faf7f2] px-3.5 py-3 gap-y-2.5">
          <Detail label="Giá thuê / tháng">
            <Text className="font-mono text-sm font-semibold text-[#c65a3a]">
              {formatVnd(apt.rent_price)}
            </Text>
          </Detail>
          <Detail label="Thiết kế">
            <Text className="text-sm font-semibold text-[#2b211e]">
              {apt.rooms} phòng ngủ
            </Text>
          </Detail>
          <Detail label="Phòng Gym">
            <Text className="text-sm font-semibold text-[#2b211e]">
              {apt.has_gym ? 'Có' : 'Không'}
            </Text>
          </Detail>
          <Detail label="Đỗ xe ô tô">
            <Text className="text-sm font-semibold text-[#2b211e]">
              {apt.has_parking ? 'Có' : 'Không'}
            </Text>
          </Detail>
        </View>

        {/* AI Decision Breakdown (XAI) */}
        <View className="rounded-lg border border-[#e3d8d0] p-3 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-1 flex-1">
              <Ionicons name="bulb-outline" size={11} color="#c65a3a" />
              <Text
                className="text-[9px] font-bold uppercase tracking-wider text-[#7a6a61]"
                numberOfLines={1}
              >
                AI Decision Breakdown
              </Text>
            </View>
            <View className="flex-row items-center gap-1 rounded bg-[#f5e3dc] px-1.5 py-0.5">
              <Ionicons
                name="shield-checkmark-outline"
                size={9}
                color="#c65a3a"
              />
              <Text className="text-[9px] font-semibold text-[#c65a3a]">
                Tin cậy: {apt.confidence}
              </Text>
            </View>
          </View>
          {XAI_ROWS.map(row => {
            const value = Math.max(
              0,
              Math.min(100, Math.round(apt.contributions[row.key]))
            )
            return (
              <View key={row.key} className="flex-row items-center gap-2">
                <Text className="w-[68px] text-[11px] font-semibold text-[#7a6a61]">
                  {row.label}
                </Text>
                <View className="h-1.5 flex-1 rounded-full bg-[#e3d8d0] overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{ width: `${value}%`, backgroundColor: row.color }}
                  />
                </View>
                <Text
                  className="w-9 text-right text-[11px] font-bold"
                  style={{ color: row.color }}
                >
                  {value}%
                </Text>
              </View>
            )
          })}
        </View>

        {/* Chip lý do */}
        {reasons.length > 0 && (
          <View className="flex-row flex-wrap gap-1.5">
            {reasons.map((reason, i) => (
              <View
                key={i}
                className="flex-row items-center gap-1.5 rounded-lg bg-[#f4eee7] px-2.5 py-1.5"
              >
                <Ionicons name={reasonIcon(reason)} size={12} color="#c65a3a" />
                <Text
                  className="text-[11px] font-medium text-[#2b211e]"
                  numberOfLines={compact ? 1 : undefined}
                >
                  {reason}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Hành động */}
        <View className="flex-row items-center justify-between pt-3 border-t border-[#e3d8d0]/60">
          {canFeedback ? (
            <View className="flex-row gap-2">
              <FeedbackButton
                icon="thumbs-up-outline"
                active={feedback === 'like'}
                dimmed={feedback === 'dislike'}
                activeColor="#c65a3a"
                disabled={feedback !== undefined}
                onPress={() => onFeedback('like')}
                label="Thích gợi ý này"
              />
              <FeedbackButton
                icon="thumbs-down-outline"
                active={feedback === 'dislike'}
                dimmed={feedback === 'like'}
                activeColor="#ef4444"
                disabled={feedback !== undefined}
                onPress={() => onFeedback('dislike')}
                label="Không thích"
              />
            </View>
          ) : (
            <View />
          )}
          <Pressable
            onPress={onOpenDetail}
            className="flex-row items-center gap-1 rounded-full bg-[#9f3f2a] px-4 py-2 active:opacity-90"
          >
            <Text className="text-xs font-bold text-white">Xem chi tiết</Text>
            <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <View className="gap-0.5" style={{ width: '50%' }}>
      <Text className="text-[9px] font-semibold uppercase tracking-wider text-[#7a6a61]">
        {label}
      </Text>
      {children}
    </View>
  )
}

function FeedbackButton({
  icon,
  active,
  dimmed,
  activeColor,
  disabled,
  onPress,
  label,
}: {
  icon: IoniconName
  active: boolean
  dimmed: boolean
  activeColor: string
  disabled: boolean
  onPress: () => void
  label: string
}): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      className="h-8 w-8 items-center justify-center rounded-lg border"
      style={{
        borderColor: active ? activeColor : '#e3d8d0',
        backgroundColor: active ? `${activeColor}1A` : '#fffdf9',
        opacity: dimmed ? 0.4 : 1,
      }}
    >
      <Ionicons
        name={icon}
        size={14}
        color={active ? activeColor : '#7a6a61'}
      />
    </Pressable>
  )
}
