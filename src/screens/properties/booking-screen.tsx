import { useMemo, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { Button } from '@/shared/ui/button'
import { useApp } from '@/hooks/use-app'
import { TextField } from '@/shared/ui/text-field'
import {
  bookingSlotDate,
  isPastBookingSlot,
  upcomingBookingDates,
} from '@/shared/lib/booking-slots'

const timeSlots = ['09:30', '11:00', '14:30', '16:00']

export function BookingScreen(): React.ReactElement {
  const { id, title } = useLocalSearchParams<{ id: string; title: string }>()
  const { createBooking, authenticated } = useApp()

  const dates = useMemo(() => upcomingBookingDates(3), [])
  const [selectedDate, setSelectedDate] = useState(dates[0]!)
  const [pickedTime, setSelectedTime] = useState('')
  // Đổi ngày làm khung giờ đang chọn rơi vào quá khứ thì coi như chưa chọn
  const selectedTime =
    pickedTime && !isPastBookingSlot(selectedDate.value, pickedTime)
      ? pickedTime
      : ''
  const [method, setMethod] = useState<'onsite' | 'video'>('onsite')
  const [loading, setLoading] = useState(false)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')

  const handleBooking = async (): Promise<void> => {
    if (!id || !title) return

    if (!selectedTime || isPastBookingSlot(selectedDate.value, selectedTime)) {
      Alert.alert('Lỗi', 'Vui lòng chọn khung giờ chưa qua')
      return
    }

    if (!authenticated) {
      if (!fullName.trim() || !phone.trim()) {
        Alert.alert('Lỗi', 'Vui lòng nhập Họ tên và Số điện thoại liên hệ')
        return
      }
    }

    setLoading(true)
    try {
      await createBooking({
        propertyId: id,
        propertyTitle: title,
        visitAt: bookingSlotDate(
          selectedDate.value,
          selectedTime
        ).toISOString(),
        method,
        tenantName: !authenticated ? fullName.trim() : undefined,
        tenantPhone: !authenticated ? phone.trim() : undefined,
      })

      Alert.alert(
        'Đăng ký lịch hẹn thành công',
        'Yêu cầu xem căn hộ đã được tiếp nhận. Bạn có thể theo dõi tiến độ tại trang Hồ sơ thuê.',
        [
          {
            text: 'Xem tiến trình',
            onPress: (): void => {
              router.replace('/(tabs)/journey')
            },
          },
        ]
      )
    } catch (err) {
      console.error('Failed to book:', err)
      // Hiện đúng lý do Backend trả về (trùng lịch, căn hộ đã cho thuê, ...)
      Alert.alert(
        'Không thể đặt lịch hẹn',
        err instanceof Error && err.message
          ? err.message
          : 'Vui lòng thử lại sau!'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Đặt lịch xem nhà" />
      </View>
      <KeyboardAwareScrollView
        bottomOffset={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 40,
        }}
        className="flex-1 bg-transparent"
      >
        <View className="gap-6">
          {/* Property header summary */}
          <View className="bg-surface-muted/30 border border-border rounded-2xl p-4 gap-2">
            <Text className="font-body text-[10px] text-muted uppercase tracking-wider">
              CĂN HỘ ĐÃ CHỌN
            </Text>
            <Text className="font-display font-semibold text-sm text-fg leading-5">
              {title}
            </Text>
          </View>

          {/* Date Selector */}
          <View className="gap-3">
            <Text className="font-display font-bold text-sm text-fg">
              1. Chọn ngày tham quan
            </Text>
            <View className="gap-2">
              {dates.map(d => (
                <Pressable
                  key={d.value}
                  onPress={() => setSelectedDate(d)}
                  className={`flex-row items-center justify-between p-4 rounded-xl border ${
                    selectedDate.value === d.value
                      ? 'bg-primary-soft border-primary'
                      : 'bg-surface border-border active:bg-surface-muted'
                  }`}
                >
                  <Text
                    className={`font-semibold text-xs ${
                      selectedDate.value === d.value
                        ? 'text-primary'
                        : 'text-fg'
                    }`}
                  >
                    {d.label}
                  </Text>
                  {selectedDate.value === d.value && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#C65A3A"
                    />
                  )}
                </Pressable>
              ))}
            </View>
          </View>

          {/* Time Selector */}
          <View className="gap-3">
            <Text className="font-display font-bold text-sm text-fg">
              2. Chọn giờ gặp mặt
            </Text>
            <View className="flex-row flex-wrap gap-2.5">
              {timeSlots.map(slot => (
                <ChoiceChip
                  key={slot}
                  label={slot}
                  selected={selectedTime === slot}
                  disabled={isPastBookingSlot(selectedDate.value, slot)}
                  onPress={() => setSelectedTime(slot)}
                />
              ))}
            </View>
          </View>

          {/* Method Selector */}
          <View className="gap-3">
            <Text className="font-display font-bold text-sm text-fg">
              3. Hình thức xem phòng
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setMethod('onsite')}
                className={`flex-1 p-4 rounded-xl border items-center gap-2 ${
                  method === 'onsite'
                    ? 'bg-primary-soft border-primary'
                    : 'bg-surface border-border active:bg-surface-muted'
                }`}
              >
                <Ionicons
                  name="home-outline"
                  size={20}
                  color={method === 'onsite' ? '#C65A3A' : '#A49389'}
                />
                <Text
                  className={`font-semibold text-xs mt-1 ${
                    method === 'onsite' ? 'text-primary' : 'text-muted'
                  }`}
                >
                  Trực tiếp tại căn hộ
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setMethod('video')}
                className={`flex-1 p-4 rounded-xl border items-center gap-2 ${
                  method === 'video'
                    ? 'bg-primary-soft border-primary'
                    : 'bg-surface border-border active:bg-surface-muted'
                }`}
              >
                <Ionicons
                  name="videocam-outline"
                  size={20}
                  color={method === 'video' ? '#C65A3A' : '#A49389'}
                />
                <Text
                  className={`font-semibold text-xs mt-1 ${
                    method === 'video' ? 'text-primary' : 'text-muted'
                  }`}
                >
                  Tư vấn video call
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Guest Information if not authenticated */}
          {!authenticated && (
            <View className="gap-4 bg-surface border border-border rounded-2xl p-4">
              <Text className="font-display font-bold text-sm text-fg">
                Thông tin liên hệ
              </Text>
              <TextField
                label="Họ và tên"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChangeText={setFullName}
              />
              <TextField
                label="Số điện thoại"
                placeholder="0901234567"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>
          )}

          {/* Warning note */}
          <View className="flex-row gap-3 bg-surface-muted/30 border border-border rounded-xl p-3.5 items-start">
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#C65A3A"
              className="mt-0.5"
            />
            <Text className="flex-1 font-body text-xs text-muted leading-5">
              Hệ thống sẽ phân công tư vấn viên liên hệ hỗ trợ bạn. Mọi giao
              dịch đặt lịch và xác nhận đều được hash ghi nhận để đối chứng.
            </Text>
          </View>

          {/* Submit Button */}
          <Button
            loading={loading}
            className="mt-4"
            size="lg"
            onPress={handleBooking}
          >
            Xác nhận Đặt lịch hẹn
          </Button>
        </View>
      </KeyboardAwareScrollView>
    </Screen>
  )
}
