import * as React from 'react'
import {
  Modal,
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import {
  useRecommendation,
  type UseRecommendationReturn,
} from './use-recommendation'
import { RecommendationCard } from './recommendation-card'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'

interface RecommendationModalProps {
  visible: boolean
  onClose: () => void
  recommendation?: UseRecommendationReturn
  /** API phản hồi yêu cầu đăng nhập; ẩn nút thích/không thích khi là khách. */
  isAuthenticated?: boolean
}

export function RecommendationModal({
  visible,
  onClose,
  recommendation,
  isAuthenticated = false,
}: RecommendationModalProps): React.ReactElement {
  const { height: screenHeight } = useWindowDimensions()
  const localRec = useRecommendation()
  const rec = recommendation || localRec
  const {
    step,
    survey,
    results,
    isLoading,
    error,
    likedIds,
    locations,
    locationsLoaded,
    loadLocations,
    updateSurvey,
    nextStep,
    prevStep,
    resetSurvey,
    submitSurvey,
    handleFeedback,
  } = rec

  // Format currency helpers
  const formatVnd = (num: number): string => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(num)
  }

  React.useEffect(() => {
    if (!visible) {
      resetSurvey()
    }
  }, [visible, resetSurvey])

  React.useEffect(() => {
    if (visible && !locationsLoaded) void loadLocations()
  }, [visible, locationsLoaded, loadLocations])

  const wards = React.useMemo(
    () => locations.find(l => l.city === survey.preferred_city)?.wards ?? [],
    [locations, survey.preferred_city]
  )

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardSafeView className="flex-1 justify-end bg-black/60">
        <View
          style={{ height: screenHeight * 0.85 }}
          className="bg-[#FFFDF9] rounded-t-3xl overflow-hidden px-5 pt-6 pb-8 border-t border-[#E3D8D0]"
        >
          {/* Header */}
          <View className="flex-row justify-between items-center border-b border-[#E3D8D0]/60 pb-4">
            <View className="flex-row items-center gap-2">
              <View className="bg-[#FFF8EE] p-1.5 rounded-lg">
                <Ionicons name="sparkles" size={18} color="#E9A23B" />
              </View>
              <View>
                <Text
                  style={{ fontFamily: 'BeVietnamPro_700Bold' }}
                  className="text-base font-bold text-[#9F3F2A]"
                >
                  Trợ lý Gợi ý Căn hộ AI
                </Text>
                <Text className="font-body text-[10px] text-[#8A7968]">
                  Học máy Naive Bayes & Tiêu chuẩn Earthy Trust
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-border/20 active:bg-border/40"
            >
              <Ionicons name="close" size={20} color="#8A7968" />
            </Pressable>
          </View>

          {/* Form / Scroll Container */}
          <KeyboardAwareScrollView
            bottomOffset={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            className="flex-1 py-4"
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {/* STEP 1: DEMOGRAPHICS & FINANCE */}
            {step === 1 && (
              <View className="gap-5">
                <View className="gap-1">
                  <Text className="font-display text-sm font-bold text-fg">
                    Bước 1: Thông tin & Tài chính
                  </Text>
                  <Text className="font-body text-xs text-[#8A7968] leading-relaxed">
                    AI lọc căn hộ vượt quá tài chính và gợi ý theo các đối tượng
                    tương đồng.
                  </Text>
                </View>

                {/* Age Input */}
                <View className="gap-2">
                  <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                    Tuổi của bạn
                  </Text>
                  <View className="relative justify-center">
                    <TextInput
                      keyboardType="number-pad"
                      value={String(survey.age)}
                      onChangeText={val =>
                        updateSurvey({ age: Number(val) || 18 })
                      }
                      className="min-h-12 rounded-xl border border-[#E3D8D0] bg-white px-4 font-mono text-sm text-fg"
                    />
                    <Text className="absolute right-4 font-body text-xs text-[#8A7968]">
                      tuổi
                    </Text>
                  </View>
                </View>

                {/* Income Input */}
                <View className="gap-2">
                  <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                    Thu nhập hàng tháng (VND)
                  </Text>
                  <View className="relative justify-center">
                    <TextInput
                      keyboardType="number-pad"
                      value={String(survey.income)}
                      onChangeText={val =>
                        updateSurvey({ income: Number(val) || 0 })
                      }
                      className="min-h-12 rounded-xl border border-[#E3D8D0] bg-white px-4 font-mono text-sm text-fg"
                    />
                    <Text className="absolute right-4 font-body text-xs text-[#8A7968]">
                      ₫
                    </Text>
                  </View>
                  <Text className="font-mono text-xs font-bold text-[#9F3F2A]">
                    {formatVnd(survey.income)}
                  </Text>
                </View>
              </View>
            )}

            {/* STEP 2: LOCATION & ROOMS */}
            {step === 2 && (
              <View className="gap-5">
                <View className="gap-1">
                  <Text className="font-display text-sm font-bold text-fg">
                    Bước 2: Địa điểm & Quy mô
                  </Text>
                  <Text className="font-body text-xs text-[#8A7968] leading-relaxed">
                    Chọn khu vực mong muốn sinh sống và quy mô căn hộ của bạn.
                  </Text>
                </View>

                {/* Tỉnh/Thành (địa chỉ 2 cấp mới) */}
                <View className="gap-2">
                  <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                    Tỉnh/Thành phố
                  </Text>
                  {locations.length > 0 ? (
                    <View className="flex-row flex-wrap gap-2">
                      {locations.map(loc => {
                        const isSelected = survey.preferred_city === loc.city
                        return (
                          <Pressable
                            key={loc.city}
                            onPress={() =>
                              updateSurvey({
                                preferred_city: loc.city,
                                preferred_district: '',
                              })
                            }
                            className={`px-4 py-2.5 rounded-full border ${
                              isSelected
                                ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                                : 'bg-white border-[#E3D8D0]'
                            }`}
                          >
                            <Text
                              className={`font-semibold text-xs ${
                                isSelected ? 'text-white' : 'text-fg'
                              }`}
                            >
                              {loc.city} ({loc.count})
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  ) : locationsLoaded ? (
                    <TextInput
                      value={survey.preferred_city}
                      onChangeText={text =>
                        updateSurvey({ preferred_city: text })
                      }
                      placeholder="VD: Thành phố Hồ Chí Minh"
                      placeholderTextColor="#8A7968"
                      className="bg-white border border-[#E3D8D0] rounded-xl px-4 py-3 text-sm text-fg"
                    />
                  ) : (
                    <ActivityIndicator color="#9F3F2A" />
                  )}
                </View>

                {/* Phường/Xã: cuộn ngang khi nhiều lựa chọn */}
                {wards.length > 0 && (
                  <View className="gap-2">
                    <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                      Phường/Xã
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8 }}
                      keyboardShouldPersistTaps="handled"
                    >
                      {[{ name: '', count: 0 }, ...wards].map(w => {
                        const isSelected = survey.preferred_district === w.name
                        return (
                          <Pressable
                            key={w.name || '__any'}
                            onPress={() =>
                              updateSurvey({ preferred_district: w.name })
                            }
                            className={`px-4 py-2.5 rounded-full border ${
                              isSelected
                                ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                                : 'bg-white border-[#E3D8D0]'
                            }`}
                          >
                            <Text
                              className={`font-semibold text-xs ${
                                isSelected ? 'text-white' : 'text-fg'
                              }`}
                            >
                              {w.name
                                ? `${w.name} (${w.count})`
                                : 'Bất kỳ phường nào'}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </ScrollView>
                  </View>
                )}

                {/* Bedrooms count */}
                <View className="gap-2">
                  <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                    Số phòng ngủ
                  </Text>
                  <View className="flex-row gap-2">
                    {[1, 2, 3].map(num => {
                      const isSelected = survey.rooms === num
                      return (
                        <Pressable
                          key={num}
                          onPress={() => updateSurvey({ rooms: num })}
                          className={`flex-1 py-3 rounded-xl border items-center justify-center transition-all ${
                            isSelected
                              ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                              : 'bg-white border-[#E3D8D0]'
                          }`}
                        >
                          <Text
                            className={`font-bold text-sm ${
                              isSelected ? 'text-white' : 'text-fg'
                            }`}
                          >
                            {num} PN
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              </View>
            )}

            {/* STEP 3: AMENITIES */}
            {step === 3 && (
              <View className="gap-5">
                <View className="gap-1">
                  <Text className="font-display text-sm font-bold text-fg">
                    Bước 3: Tiện ích đi kèm
                  </Text>
                  <Text className="font-body text-xs text-[#8A7968] leading-relaxed">
                    Chọn các tiện ích đi kèm không bắt buộc để AI cộng điểm ưu
                    tiên.
                  </Text>
                </View>

                {/* Gym Option */}
                <Pressable
                  onPress={() => updateSurvey({ has_gym: !survey.has_gym })}
                  className={`p-4 rounded-2xl border flex-row items-center justify-between ${
                    survey.has_gym
                      ? 'border-[#9F3F2A] bg-[#9F3F2A]/5'
                      : 'border-[#E3D8D0] bg-white'
                  }`}
                >
                  <View className="flex-1 gap-1">
                    <Text className="font-bold text-sm text-fg">
                      Phòng tập Gym
                    </Text>
                    <Text className="font-body text-xs text-[#8A7968]">
                      Có phòng thể hình tiện nghi trong tòa nhà
                    </Text>
                  </View>
                  <View
                    className={`h-5 w-5 rounded-full border items-center justify-center ${
                      survey.has_gym
                        ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                        : 'border-[#E3D8D0] bg-white'
                    }`}
                  >
                    {survey.has_gym && (
                      <Ionicons name="checkmark" size={12} color="#white" />
                    )}
                  </View>
                </Pressable>

                {/* Parking Option */}
                <Pressable
                  onPress={() =>
                    updateSurvey({ has_parking: !survey.has_parking })
                  }
                  className={`p-4 rounded-2xl border flex-row items-center justify-between ${
                    survey.has_parking
                      ? 'border-[#9F3F2A] bg-[#9F3F2A]/5'
                      : 'border-[#E3D8D0] bg-white'
                  }`}
                >
                  <View className="flex-1 gap-1">
                    <Text className="font-bold text-sm text-fg">
                      Bãi đỗ xe ô tô
                    </Text>
                    <Text className="font-body text-xs text-[#8A7968]">
                      Không gian đỗ xe ô tô rộng rãi, an toàn
                    </Text>
                  </View>
                  <View
                    className={`h-5 w-5 rounded-full border items-center justify-center ${
                      survey.has_parking
                        ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                        : 'border-[#E3D8D0] bg-white'
                    }`}
                  >
                    {survey.has_parking && (
                      <Ionicons name="checkmark" size={12} color="#white" />
                    )}
                  </View>
                </Pressable>

                {error && (
                  <View className="p-3 bg-red-50 border border-red-200 rounded-xl">
                    <Text className="font-body text-xs text-danger">
                      {error}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 4: RECOMMENDATION RESULTS */}
            {step === 4 && (
              <View className="gap-5">
                <View className="flex-row items-center justify-between border-b border-[#E3D8D0]/50 pb-2">
                  <Text className="font-display text-sm font-bold text-fg">
                    Kết quả đề xuất tốt nhất dành cho bạn
                  </Text>
                  <View className="bg-[#6B8E4E]/10 border border-[#6B8E4E]/30 rounded-full px-2.5 py-0.5">
                    <Text className="font-mono text-[9px] font-bold text-[#6B8E4E]">
                      TOP {results.length} CĂN HỘ
                    </Text>
                  </View>
                </View>

                {results.length === 0 ? (
                  <View className="items-center py-12 gap-2">
                    <Ionicons name="business" size={48} color="#E3D8D0" />
                    <Text className="font-bold text-sm text-[#8A7968]">
                      Không tìm thấy căn hộ phù hợp
                    </Text>
                    <Text className="font-body text-xs text-[#8A7968]/80 text-center max-w-[280px]">
                      Thử tăng ngân sách thu nhập của bạn hoặc thay đổi khu vực
                      tìm kiếm.
                    </Text>
                  </View>
                ) : (
                  <View className="gap-4">
                    {results.map((apt, index) => (
                      <RecommendationCard
                        key={apt.id}
                        apt={apt}
                        rank={index + 1}
                        feedback={likedIds[apt.id]}
                        canFeedback={isAuthenticated}
                        onFeedback={type => handleFeedback(apt.id, type)}
                        onOpenDetail={() => {
                          onClose()
                          router.push(`/properties/${apt.id}` as Href)
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}
          </KeyboardAwareScrollView>

          {/* Footer Navigation buttons */}
          <View className="border-t border-[#E3D8D0]/60 pt-4 flex-row justify-between items-center">
            {step < 4 ? (
              <>
                <Pressable
                  onPress={prevStep}
                  disabled={step === 1}
                  className="px-4 py-2.5 rounded-full bg-transparent active:bg-border/10 flex-row items-center gap-1 opacity-50"
                  style={step === 1 && { opacity: 0.2 }}
                >
                  <Ionicons name="arrow-back" size={14} color="#8A7968" />
                  <Text className="font-bold text-xs text-[#8A7968]">
                    Quay lại
                  </Text>
                </Pressable>

                {step < 3 ? (
                  <Pressable
                    onPress={nextStep}
                    className="bg-[#9F3F2A] px-6 py-2.5 rounded-full flex-row items-center gap-1 shadow-md active:opacity-90"
                  >
                    <Text className="font-bold text-xs text-white">
                      Tiếp tục
                    </Text>
                    <Ionicons name="arrow-forward" size={14} color="#FFF" />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={submitSurvey}
                    disabled={isLoading}
                    className="bg-[#6B8E4E] px-6 py-2.5 rounded-full flex-row items-center gap-1 shadow-md active:opacity-90"
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <>
                        <Text className="font-bold text-xs text-white">
                          Phân tích & Đề xuất
                        </Text>
                        <Ionicons name="sparkles" size={14} color="#FFF" />
                      </>
                    )}
                  </Pressable>
                )}
              </>
            ) : (
              <>
                <Pressable
                  onPress={resetSurvey}
                  className="bg-white border border-[#E3D8D0] px-6 py-2.5 rounded-full active:bg-[#E3D8D0]/10"
                >
                  <Text className="font-bold text-xs text-[#8A7968]">
                    Khảo sát lại
                  </Text>
                </Pressable>
                <Pressable
                  onPress={onClose}
                  className="bg-[#9F3F2A] px-6 py-2.5 rounded-full active:opacity-90"
                >
                  <Text className="font-bold text-xs text-white">Hoàn tất</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
