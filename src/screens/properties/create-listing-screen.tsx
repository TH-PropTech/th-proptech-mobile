import React, { useState } from 'react'
import { Text, View, KeyboardAvoidingView, Platform } from 'react-native'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { useApp } from '@/hooks/use-app'
import { useImagePicker } from '@/hooks/use-image-picker'
import { LocationForm } from '@/features/apartment-posting/location-form'
import { DetailsForm } from '@/features/apartment-posting/details-form'
import { MediaForm } from '@/features/apartment-posting/media-form'
import { ReviewForm } from '@/features/apartment-posting/review-form'
import { buildListingPayload } from '@/features/apartment-posting/build-listing-payload'
import type { RentalPackageDraft } from '@/features/apartment-posting/rental-packages'
import {
  toAreaString,
  toDigitString,
} from '@/features/apartment-posting/edit-prefill'
import {
  DESIGN_REQUEST_FAILED_MESSAGE,
  sendDesignRequestAfterCreate,
} from '@/features/apartment-posting/design-request-api'
import { mobileRepository } from '@/data/repository'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export function CreateListingScreen(): React.ReactElement {
  const { showToast } = useApp()
  const params = useLocalSearchParams<{ id?: string; editData?: string }>()

  // Parse edit details if editing/resubmitting
  const editItem = params.editData ? JSON.parse(params.editData) : null
  const isEditMode = !!editItem

  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    city: editItem?.city || '',
    district: editItem?.district || '',
    ward: editItem?.ward || '',
    street: editItem?.street || '',
    address: editItem?.address || '',
    location: editItem?.location || '',
    projectName: editItem?.projectName || '',
    projectId: editItem?.projectId || '',
    title: editItem?.title || '',
    description: editItem?.description || '',
    category: editItem?.category || 'Căn hộ chung cư',
    // API trả giá thuê bằng VND; form giữ chuỗi chữ số VND.
    priceMonthly: toDigitString(editItem?.priceMonthly),
    ownershipCertificate: editItem?.ownershipCertificate || '',
    rentalPackages: (editItem?.rentalPackages || []) as RentalPackageDraft[],
    area: toAreaString(editItem?.area),
    maxOccupants: toDigitString(editItem?.maxOccupants),
    bedrooms: editItem?.bedrooms ? String(editItem.bedrooms) : '1',
    bathrooms: editItem?.bathrooms ? String(editItem.bathrooms) : '1',
    direction: editItem?.direction || '',
    balconyDirection: editItem?.balconyDirection || '',
    furniture: editItem?.furniture || 'Cơ bản',
    moveInTime: editItem?.moveInTime || 'Dọn vào ngay',
    electricity: editItem?.electricity || 'Giá nhà nước',
    water: editItem?.water || 'Giá nhà nước',
    internet: editItem?.internet || 'Cố định',
    amenities: editItem?.amenities || [],
  })

  const { images, pickImage, takePhoto, removeImage } = useImagePicker()
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(
    editItem?.gallery || []
  )
  const [submitting, setSubmitting] = useState(false)

  const updateFormData = (data: Partial<typeof formData>): void => {
    setFormData(prev => ({ ...prev, ...data }))
  }

  const handleNextStep = (): void => setStep(prev => prev + 1)
  const handleBackStep = (): void => setStep(prev => prev - 1)

  const handleMediaNext = (urls: string[]): void => {
    setUploadedUrls(urls)
    setStep(4)
  }

  const handleSubmit = async (design: {
    wantsDesign: boolean
    brief: string
  }): Promise<void> => {
    setSubmitting(true)
    try {
      const payload = buildListingPayload(formData, uploadedUrls)

      if (isEditMode && editItem?.id) {
        await mobileRepository.resubmitApartment(editItem.id, payload)
        showToast(
          'Nộp lại tin đăng thành công. Vui lòng chờ phê duyệt!',
          'success'
        )
      } else {
        const created = await mobileRepository.createApartment(payload)
        showToast(
          'Đăng tin thành công. Vui lòng chờ nhân viên phê duyệt!',
          'success'
        )
        const { failed } = await sendDesignRequestAfterCreate(
          created.id,
          design.wantsDesign,
          design.brief
        )
        if (failed) showToast(DESIGN_REQUEST_FAILED_MESSAGE, 'info')
      }

      // Navigate to landlord listings
      router.replace('/properties/my-listings' as unknown as Href)
    } catch (err) {
      showToast('Không thể đăng tin. Vui lòng kiểm tra lại thông tin.', 'error')
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      <AppHeader
        title={isEditMode ? 'Chỉnh sửa & Nộp lại' : 'Đăng tin cho thuê'}
        showBack
        onBack={() => {
          if (step > 1) {
            handleBackStep()
          } else {
            router.back()
          }
        }}
      />

      {/* Progress Steps Header */}
      <View className="bg-surface px-4 py-3 border-b border-border flex-row items-center justify-between">
        {[1, 2, 3, 4].map(s => (
          <View key={s} className="flex-1 flex-row items-center">
            <View
              className={`w-6 h-6 rounded-full items-center justify-center ${
                step === s
                  ? 'bg-primary'
                  : step > s
                    ? 'bg-primary-soft'
                    : 'bg-surface-muted border border-border'
              }`}
            >
              {step > s ? (
                <Ionicons name="checkmark" size={12} color="#C65A3A" />
              ) : (
                <Text
                  className={`font-semibold text-xs ${step === s ? 'text-white' : 'text-muted'}`}
                >
                  {s}
                </Text>
              )}
            </View>
            {s < 4 && (
              <View
                className={`flex-1 h-[2px] mx-2 ${step > s ? 'bg-primary' : 'bg-border'}`}
              />
            )}
          </View>
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1 bg-surface-muted">
          {step === 1 && (
            <LocationForm
              formData={formData}
              updateFormData={updateFormData}
              onNext={handleNextStep}
            />
          )}

          {step === 2 && (
            <DetailsForm
              formData={formData}
              updateFormData={updateFormData}
              onNext={handleNextStep}
              onBack={handleBackStep}
            />
          )}

          {step === 3 && (
            <MediaForm
              images={images}
              pickImage={pickImage}
              takePhoto={takePhoto}
              removeImage={removeImage}
              onNext={handleMediaNext}
              onBack={handleBackStep}
              initialUrls={editItem?.gallery ?? []}
            />
          )}

          {step === 4 && (
            <ReviewForm
              formData={formData}
              uploadedUrls={uploadedUrls}
              onSubmit={handleSubmit}
              onBack={handleBackStep}
              submitting={submitting}
              isEditMode={isEditMode}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}
