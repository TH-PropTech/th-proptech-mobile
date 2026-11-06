import React, { useState } from 'react'
import { Pressable, ScrollView, Text, View, Image } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Ionicons } from '@expo/vector-icons'
import { formatVndDigits } from '@/shared/lib/format'
import { formatVndAmount } from './rent-limits'
import { DesignRequestOption } from './design-request-option'
import {
  canSubmitListing,
  COMMITMENT_TEXT,
  RESUBMIT_LABEL,
  SUBMIT_LABEL,
} from './review-gating'
import {
  ensureRentalPackagesFallback,
  LEASE_TERM_DEFAULTS,
  MOVE_OUT_DEFAULT_DAYS,
  resolvePrepaidMonths,
  type RentalPackageDraft,
} from './rental-packages'

interface ReviewFormProps {
  formData: {
    city: string
    district: string
    ward: string
    street: string
    projectName: string
    projectId: string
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
  uploadedUrls: string[]
  onSubmit: (design: { wantsDesign: boolean; brief: string }) => Promise<void>
  onBack: () => void
  submitting: boolean
  isEditMode?: boolean
}

export function ReviewForm({
  formData,
  uploadedUrls,
  onSubmit,
  onBack,
  submitting,
  isEditMode = false,
}: ReviewFormProps): React.ReactElement {
  const [agreed, setAgreed] = useState(false)
  const [wantsDesign, setWantsDesign] = useState(false)
  const [designBrief, setDesignBrief] = useState('')
  // Yêu cầu thiết kế chỉ gửi khi tạo tin mới, như web.
  const showDesignOption = !isEditMode
  const canSubmit = canSubmitListing({
    agreed,
    submitting,
    title: formData.title,
    address: formData.street,
    priceMonthly: formData.priceMonthly,
  })
  const fullAddress = `${formData.street}, ${formData.ward}, ${formData.district}, ${formData.city}`

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
      className="flex-1 bg-transparent p-4"
    >
      <Text className="font-display font-bold text-lg text-fg mb-1">
        Xác nhận thông tin tin đăng
      </Text>
      <Text className="font-body text-xs text-muted mb-6">
        Kiểm tra kỹ các thông tin trước khi gửi phê duyệt. Tin đăng của bạn sẽ
        có hiệu lực trong 30 ngày sau khi được duyệt.
      </Text>

      {/* Main image preview */}
      {uploadedUrls.length > 0 && (
        <View className="mb-6 rounded-2xl overflow-hidden border border-border h-48 bg-surface-muted relative">
          <Image
            source={{ uri: uploadedUrls[0] }}
            className="w-full h-full object-cover"
          />
          <View className="absolute bottom-3 right-3 bg-black/60 px-3 py-1 rounded-full">
            <Text className="text-white font-semibold text-[10px]">
              +{uploadedUrls.length} hình ảnh
            </Text>
          </View>
        </View>
      )}

      <View className="gap-6">
        {/* Basic Details Card */}
        <Card className="p-4 bg-white border border-border gap-3">
          <Badge variant="primary">{formData.category}</Badge>
          <Text className="font-display font-bold text-base text-fg">
            {formData.title}
          </Text>

          <View className="flex-row gap-4 border-t border-b border-border py-3">
            <View className="flex-1 items-center">
              <Text className="font-bold text-xs text-primary">
                {formatVndDigits(formData.priceMonthly)} ₫/tháng
              </Text>
              <Text className="font-body text-[10px] text-muted">Giá thuê</Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="flex-1 items-center">
              <Text className="font-bold text-xs text-fg">
                {formData.area} m²
              </Text>
              <Text className="font-body text-[10px] text-muted">
                Diện tích
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="flex-1 items-center">
              <Text className="font-bold text-xs text-fg">
                {formData.bedrooms} PN - {formData.bathrooms} PT
              </Text>
              <Text className="font-body text-[10px] text-muted">Thiết kế</Text>
            </View>
          </View>

          <Text
            className="font-body text-xs text-muted leading-relaxed"
            numberOfLines={4}
          >
            {formData.description}
          </Text>
        </Card>

        {/* Location Card */}
        <Card className="p-4 bg-white border border-border gap-2">
          <View className="flex-row items-center gap-2">
            <Ionicons name="location" size={16} color="#C65A3A" />
            <Text className="font-display font-bold text-sm text-fg">
              Địa chỉ & Dự án
            </Text>
          </View>
          <Text className="font-body text-xs text-fg leading-relaxed mt-1">
            {fullAddress}
          </Text>
          {formData.projectName ? (
            <View className="mt-2 flex-row gap-4">
              <View className="flex-1 bg-surface-muted p-3 rounded-xl border border-border">
                <Text className="font-bold text-[9px] text-muted uppercase">
                  Dự án
                </Text>
                <Text className="font-semibold text-xs text-fg mt-0.5">
                  {formData.projectName}
                </Text>
              </View>
            </View>
          ) : null}
        </Card>

        {/* Gói thuê & điều khoản hợp đồng */}
        <Card className="p-4 bg-white border border-border gap-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="document-text" size={16} color="#C65A3A" />
            <Text className="font-display font-bold text-sm text-fg">
              Gói thuê & điều khoản hợp đồng
            </Text>
          </View>
          {ensureRentalPackagesFallback(
            Number(formData.priceMonthly) || 0,
            formData.rentalPackages
          )
            .filter(pkg => pkg.status === 'active')
            .map(pkg => {
              const deposit =
                pkg.depositPolicy.type === 'MONTHS_OF_RENT'
                  ? `${formatVndAmount(pkg.monthlyRent * pkg.depositPolicy.months)} (${pkg.depositPolicy.months} tháng)`
                  : `${formatVndAmount(pkg.depositPolicy.amount)} (cố định)`
              const prepaid = resolvePrepaidMonths(
                pkg.prepaidRent,
                pkg.durationMonths
              )
              return (
                <View
                  key={pkg.durationMonths}
                  className="gap-1 rounded-xl border border-border bg-surface-muted p-3"
                >
                  <Text className="font-bold text-xs text-fg">
                    Gói {pkg.durationMonths} tháng:{' '}
                    {formatVndAmount(pkg.monthlyRent)}/tháng
                  </Text>
                  <Text className="font-body text-[11px] text-muted">
                    Cọc: {deposit}
                  </Text>
                  <Text className="font-body text-[11px] text-muted">
                    Trả trước tiền thuê:{' '}
                    {prepaid === null
                      ? 'theo kỳ thanh toán mặc định'
                      : prepaid === 0
                        ? 'không (chỉ đặt cọc)'
                        : `${prepaid} tháng`}
                  </Text>
                  {pkg.settlementPolicy ? (
                    <Text className="font-body text-[11px] text-muted">
                      Chu kỳ thanh toán:{' '}
                      {pkg.settlementPolicy.allowedPaymentCycles.join(', ')}{' '}
                      tháng (mặc định {pkg.settlementPolicy.defaultPaymentCycle}{' '}
                      tháng)
                    </Text>
                  ) : null}
                  <Text className="font-body text-[11px] text-muted">
                    Khách phản hồi khi trả nhà:{' '}
                    {pkg.moveOutPolicy?.responseDays ?? MOVE_OUT_DEFAULT_DAYS}{' '}
                    ngày
                  </Text>
                  <Text className="font-body text-[11px] text-muted">
                    Thanh toán ngày{' '}
                    {pkg.paymentDay ?? LEASE_TERM_DEFAULTS.paymentDay} hằng
                    tháng, lãi phạt{' '}
                    {pkg.latePenaltyRate ?? LEASE_TERM_DEFAULTS.latePenaltyRate}
                    %/năm, báo trước{' '}
                    {pkg.terminationNoticeDays ??
                      LEASE_TERM_DEFAULTS.terminationNoticeDays}{' '}
                    ngày khi chấm dứt.
                  </Text>
                  <Text className="font-body text-[11px] text-muted">
                    Điều khoản riêng:{' '}
                    {pkg.customClauses?.trim() ? pkg.customClauses : 'Không có'}
                  </Text>
                </View>
              )
            })}
          {formData.ownershipCertificate.trim() ? (
            <Text className="font-body text-[11px] text-muted">
              Giấy chứng nhận quyền sở hữu/sử dụng:{' '}
              {formData.ownershipCertificate.trim()}
            </Text>
          ) : null}
        </Card>

        {/* Spec details card */}
        <Card className="p-4 bg-white border border-border gap-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="options" size={16} color="#C65A3A" />
            <Text className="font-display font-bold text-sm text-fg">
              Thông số bổ sung
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-4 mt-1">
            {formData.direction ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="compass-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Hướng: {formData.direction}
                </Text>
              </View>
            ) : null}
            {formData.balconyDirection ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="compass-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Ban công: {formData.balconyDirection}
                </Text>
              </View>
            ) : null}
            {formData.furniture ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="cube-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Nội thất: {formData.furniture}
                </Text>
              </View>
            ) : null}
            {formData.moveInTime ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="time-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Dọn vào: {formData.moveInTime}
                </Text>
              </View>
            ) : null}
            {formData.electricity ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="flash-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Điện: {formData.electricity}
                </Text>
              </View>
            ) : null}
            {formData.water ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="water-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Nước: {formData.water}
                </Text>
              </View>
            ) : null}
            {formData.internet ? (
              <View className="w-[45%] flex-row items-center gap-2">
                <Ionicons name="wifi-outline" size={14} color="#A49389" />
                <Text className="font-body text-xs text-fg">
                  Internet: {formData.internet}
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        {/* Amenities Card */}
        {formData.amenities.length > 0 && (
          <Card className="p-4 bg-white border border-border gap-2">
            <Text className="font-display font-bold text-sm text-fg">
              Tiện ích đã chọn
            </Text>
            <View className="flex-row flex-wrap gap-2 mt-1">
              {formData.amenities.map(amenity => (
                <View
                  key={amenity}
                  className="bg-surface border border-border px-3 py-1 rounded-full"
                >
                  <Text className="font-semibold text-[10px] text-fg uppercase tracking-wider">
                    {amenity === 'pool' && 'Bể bơi'}
                    {amenity === 'gym' && 'Phòng gym'}
                    {amenity === 'parking' && 'Bãi đỗ xe'}
                    {amenity === 'elevator' && 'Thang máy'}
                    {amenity === 'security' && 'Bảo vệ 24/7'}
                    {amenity === 'pets' && 'Cho nuôi thú cưng'}
                    {amenity === 'park' && 'Công viên'}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        )}

        {formData.maxOccupants ? (
          <Text className="font-body text-xs text-fg">
            Số người ở tối đa: {formData.maxOccupants} người
          </Text>
        ) : null}

        {showDesignOption ? (
          <DesignRequestOption
            enabled={wantsDesign}
            brief={designBrief}
            onEnabledChange={setWantsDesign}
            onBriefChange={setDesignBrief}
            disabled={submitting}
          />
        ) : null}

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed, disabled: submitting }}
          disabled={submitting}
          onPress={() => setAgreed(prev => !prev)}
          className="min-h-11 flex-row items-center gap-2"
        >
          <Ionicons
            name={agreed ? 'checkbox' : 'square-outline'}
            size={22}
            color={agreed ? '#C65A3A' : '#A49389'}
          />
          <Text className="flex-1 font-body text-xs text-fg">
            {COMMITMENT_TEXT}
          </Text>
        </Pressable>
      </View>

      <View className="flex-row gap-3 mt-10">
        <Button
          variant="secondary"
          onPress={onBack}
          disabled={submitting}
          className="flex-1 px-2"
        >
          Quay lại
        </Button>
        <Button
          onPress={() => onSubmit({ wantsDesign, brief: designBrief })}
          loading={submitting}
          disabled={!canSubmit}
          className="flex-[2] px-2"
        >
          {isEditMode ? RESUBMIT_LABEL : SUBMIT_LABEL}
        </Button>
      </View>
    </ScrollView>
  )
}
