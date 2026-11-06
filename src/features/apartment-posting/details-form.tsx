import React from 'react'
import { ScrollView, Text, View, Pressable } from 'react-native'
import { TextField } from '@/shared/ui/text-field'
import { Button } from '@/shared/ui/button'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { Ionicons } from '@expo/vector-icons'
import { APARTMENT_CATEGORIES } from './apartment-categories'
import { formatVndDigits, sanitizeVndDigits } from '@/shared/lib/format'
import { rentError, rentWarning } from './rent-limits'
import { RentalPackagesForm } from './rental-packages-form'
import { MaxOccupantsField } from './max-occupants-field'
import { maxOccupantsError } from './occupancy'
import { firstPackageError, type RentalPackageDraft } from './rental-packages'

const DIRECTIONS = [
  'Đông',
  'Tây',
  'Nam',
  'Bắc',
  'Đông Bắc',
  'Đông Nam',
  'Tây Nam',
  'Tây Bắc',
]

const FURNITURE_OPTIONS = ['Đầy đủ', 'Cơ bản', 'Không nội thất', 'Cao cấp']
const MOVE_IN_OPTIONS = [
  'Dọn vào ngay',
  'Trong tuần',
  'Trong tháng',
  'Thỏa thuận',
]
const UTILITIES_PRICING = ['Giá nhà nước', 'Giá kinh doanh', 'Tự thỏa thuận']
const INTERNET_PRICING = ['Miễn phí', 'Cố định', 'Tự lắp']

const AMENITIES = [
  { id: 'pool', label: 'Bể bơi' },
  { id: 'gym', label: 'Phòng gym' },
  { id: 'parking', label: 'Bãi đỗ xe' },
  { id: 'elevator', label: 'Thang máy' },
  { id: 'security', label: 'Bảo vệ 24/7' },
  { id: 'pets', label: 'Cho nuôi thú cưng' },
  { id: 'park', label: 'Công viên' },
]

interface DetailsFormProps {
  formData: {
    title: string
    description: string
    category: string
    priceMonthly: string
    area: string
    bedrooms: string
    bathrooms: string
    maxOccupants: string
    direction: string
    balconyDirection: string
    furniture: string
    moveInTime: string
    electricity: string
    water: string
    internet: string
    amenities: string[]
    ownershipCertificate: string
    rentalPackages: RentalPackageDraft[]
  }
  updateFormData: (data: Partial<DetailsFormProps['formData']>) => void
  onNext: () => void
  onBack: () => void
}

export function DetailsForm({
  formData,
  updateFormData,
  onNext,
  onBack,
}: DetailsFormProps): React.ReactElement {
  const toggleAmenity = (amenityId: string): void => {
    const current = [...formData.amenities]
    if (current.includes(amenityId)) {
      updateFormData({ amenities: current.filter(id => id !== amenityId) })
    } else {
      updateFormData({ amenities: [...current, amenityId] })
    }
  }

  const priceVnd = Number(formData.priceMonthly) || 0

  const isFormValid =
    formData.title.trim().length >= 10 &&
    // Mô tả không bắt buộc (như web); nếu nhập thì tối thiểu 10 ký tự.
    (formData.description.trim() === '' ||
      formData.description.trim().length >= 10) &&
    formData.category.length > 0 &&
    Number(formData.priceMonthly) > 0 &&
    !rentError(Number(formData.priceMonthly)) &&
    Number(formData.area) > 0 &&
    !maxOccupantsError(formData.maxOccupants) &&
    !firstPackageError(formData.rentalPackages)

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
      className="flex-1 bg-transparent p-4"
    >
      <Text className="font-display font-bold text-lg text-fg mb-1">
        Thông tin chi tiết
      </Text>
      <Text className="font-body text-xs text-muted mb-6">
        Cung cấp thông số kỹ thuật và mô tả đặc điểm nổi bật để thu hút khách
        hàng.
      </Text>

      <View className="gap-5">
        {/* Title */}
        <TextField
          label="Tiêu đề tin đăng *"
          placeholder="Tối thiểu 10 ký tự. Ví dụ: Căn hộ Vinhomes Central Park 2PN full nội thất"
          value={formData.title}
          onChangeText={text => updateFormData({ title: text })}
          error={
            formData.title && formData.title.length < 10
              ? 'Tiêu đề phải từ 10 ký tự'
              : undefined
          }
        />

        {/* Description */}
        <TextField
          label="Mô tả chi tiết căn hộ (Không bắt buộc, nếu nhập tối thiểu 10 ký tự)"
          placeholder="Mô tả chi tiết về căn hộ, tiện ích xung quanh, giờ giấc sinh hoạt,..."
          value={formData.description}
          onChangeText={text => updateFormData({ description: text })}
          multiline
          numberOfLines={6}
          error={
            formData.description.trim() &&
            formData.description.trim().length < 10
              ? 'Mô tả (nếu nhập) phải từ 10 ký tự'
              : undefined
          }
        />

        {/* Category Picker */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Loại bất động sản *
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {APARTMENT_CATEGORIES.map(cat => (
              <ChoiceChip
                key={cat}
                label={cat}
                selected={formData.category === cat}
                onPress={() => updateFormData({ category: cat })}
              />
            ))}
          </View>
        </View>

        {/* Price & Area */}
        <View className="flex-row gap-4">
          <View className="flex-1">
            <TextField
              label="Giá thuê (VNĐ/tháng) *"
              placeholder="Ví dụ: 12.500.000"
              keyboardType="numeric"
              value={formatVndDigits(formData.priceMonthly)}
              onChangeText={text =>
                updateFormData({ priceMonthly: sanitizeVndDigits(text) })
              }
              error={rentError(priceVnd) ?? undefined}
              hint={rentWarning(priceVnd) ?? undefined}
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Diện tích (m²) *"
              placeholder="Ví dụ: 75"
              keyboardType="numeric"
              value={formData.area}
              onChangeText={text => updateFormData({ area: text })}
            />
          </View>
        </View>

        {/* Gói thuê linh hoạt & Chính sách cọc */}
        <RentalPackagesForm
          packages={formData.rentalPackages}
          baseRentVnd={priceVnd}
          onChange={rentalPackages => updateFormData({ rentalPackages })}
        />

        <MaxOccupantsField
          value={formData.maxOccupants}
          area={formData.area}
          bedrooms={formData.bedrooms}
          onChange={maxOccupants => updateFormData({ maxOccupants })}
        />

        {/* Bedrooms & Bathrooms */}
        <View className="flex-row gap-4">
          <View className="flex-1">
            <TextField
              label="Số phòng ngủ *"
              placeholder="Ví dụ: 2"
              keyboardType="numeric"
              value={formData.bedrooms}
              onChangeText={text => updateFormData({ bedrooms: text })}
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Số phòng tắm *"
              placeholder="Ví dụ: 2"
              keyboardType="numeric"
              value={formData.bathrooms}
              onChangeText={text => updateFormData({ bathrooms: text })}
            />
          </View>
        </View>

        {/* Direction */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Hướng cửa chính
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {DIRECTIONS.map(dir => (
              <ChoiceChip
                key={dir}
                label={dir}
                selected={formData.direction === dir}
                onPress={() => updateFormData({ direction: dir })}
              />
            ))}
          </View>
        </View>

        {/* Balcony Direction */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Hướng ban công
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {DIRECTIONS.map(dir => (
              <ChoiceChip
                key={`bal-${dir}`}
                label={dir}
                selected={formData.balconyDirection === dir}
                onPress={() => updateFormData({ balconyDirection: dir })}
              />
            ))}
          </View>
        </View>

        {/* Furniture */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Tình trạng nội thất
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {FURNITURE_OPTIONS.map(opt => (
              <ChoiceChip
                key={opt}
                label={opt}
                selected={formData.furniture === opt}
                onPress={() => updateFormData({ furniture: opt })}
              />
            ))}
          </View>
        </View>

        {/* Move-in Time */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Thời gian dọn vào
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {MOVE_IN_OPTIONS.map(opt => (
              <ChoiceChip
                key={opt}
                label={opt}
                selected={formData.moveInTime === opt}
                onPress={() => updateFormData({ moveInTime: opt })}
              />
            ))}
          </View>
        </View>

        {/* Electricity */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Đơn giá điện
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {UTILITIES_PRICING.map(opt => (
              <ChoiceChip
                key={`elec-${opt}`}
                label={opt}
                selected={formData.electricity === opt}
                onPress={() => updateFormData({ electricity: opt })}
              />
            ))}
          </View>
        </View>

        {/* Water */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Đơn giá nước
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {UTILITIES_PRICING.map(opt => (
              <ChoiceChip
                key={`water-${opt}`}
                label={opt}
                selected={formData.water === opt}
                onPress={() => updateFormData({ water: opt })}
              />
            ))}
          </View>
        </View>

        {/* Internet */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Chi phí Internet
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {INTERNET_PRICING.map(opt => (
              <ChoiceChip
                key={`net-${opt}`}
                label={opt}
                selected={formData.internet === opt}
                onPress={() => updateFormData({ internet: opt })}
              />
            ))}
          </View>
        </View>

        {/* Amenities */}
        <View className="gap-2">
          <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
            Tiện ích căn hộ
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {AMENITIES.map(amenity => (
              <Pressable
                key={amenity.id}
                onPress={() => toggleAmenity(amenity.id)}
                className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
                  formData.amenities.includes(amenity.id)
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-white'
                }`}
              >
                <Ionicons
                  name={
                    formData.amenities.includes(amenity.id)
                      ? 'checkbox'
                      : 'square-outline'
                  }
                  size={16}
                  color={
                    formData.amenities.includes(amenity.id)
                      ? '#C65A3A'
                      : '#A49389'
                  }
                />
                <Text
                  className={`font-semibold text-xs ${
                    formData.amenities.includes(amenity.id)
                      ? 'text-primary'
                      : 'text-fg'
                  }`}
                >
                  {amenity.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Giấy chứng nhận quyền sở hữu */}
        <TextField
          label="Số giấy chứng nhận quyền sở hữu/sử dụng căn hộ (Không bắt buộc)"
          placeholder="VD: Số vào sổ CS 12345, cấp ngày ..."
          maxLength={200}
          value={formData.ownershipCertificate}
          onChangeText={text => updateFormData({ ownershipCertificate: text })}
          hint="Thông tin này được ghi vào hợp đồng thuê để chứng minh quyền cho thuê của chủ nhà."
        />
      </View>

      <View className="flex-row gap-4 mt-10">
        <Button variant="secondary" onPress={onBack} className="flex-1">
          Quay lại
        </Button>
        <Button onPress={onNext} disabled={!isFormValid} className="flex-1">
          Tiếp tục
        </Button>
      </View>
    </ScrollView>
  )
}
