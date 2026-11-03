import { useState, useEffect } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { KYCSuccessView } from './components/kyc-success-view'
import { KycSelfieStep } from './components/kyc-selfie-step'
import { KycStep1 } from './components/kyc-step1'
import { KycStep2 } from './components/kyc-step2'
import { cn } from '@/shared/lib/cn'
import { env } from '@/shared/config/env'
import { KYC_MAINTENANCE_MESSAGE } from '@/shared/config/kyc-maintenance'
import { RecommendationItem } from './types'

import Constants from 'expo-constants'
import * as ImagePicker from 'expo-image-picker'
import {
  extractKycBack,
  extractKycFront,
  getMyKyc,
  imageUpload,
  submitKyc,
} from './api/kyc-api'
import { attemptOcr, describeOcrIssues } from './lib/kyc-ocr-issues'
import { useKycSelfie } from './use-kyc-selfie'

const getDevHostIp = (): string | null => {
  if (!__DEV__) return null
  const hostUri = Constants.expoConfig?.hostUri
  return hostUri ? (hostUri.split(':')[0] ?? null) : null
}

const devIp = getDevHostIp()

export function KYCScreen(): React.ReactElement {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1)
  const [isProcessing, setIsProcessing] = useState(false)
  const [kycDone, setKycDone] = useState(false)
  const [kycStatus, setKycStatus] = useState<'pending' | 'verified'>('pending')
  const kycDemoMaintenanceMode = env.kycDemoMaintenanceMode

  const [form, setForm] = useState({
    fullName: '',
    cccdNumber: '',
    dob: '',
    address: '',
    gender: '',
    nationality: '',
    placeOfOrigin: '',
    issueDate: '',
    placeOfIssue: '',
  })

  // Images state
  const [frontPreview, setFrontPreview] = useState('')
  const [backPreview, setBackPreview] = useState('')
  const selfie = useKycSelfie({
    frontPreview,
    onVerified: () => setCurrentStep(3),
  })

  // Preferences for recommendations
  const [preferredDistrict, setPreferredDistrict] = useState('Bình Thạnh')
  const [income, setIncome] = useState('25000000')
  const [rooms] = useState(2)
  const [hasGym] = useState(true)
  const [hasParking] = useState(true)
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(
    []
  )
  const [feedbackGiven, setFeedbackGiven] = useState<
    Record<number, 'like' | 'dislike'>
  >({})

  useEffect(() => {
    void getMyKyc()
      .then(record => {
        if (!record || record.status === 'rejected') return
        setKycStatus(record.status)
        setForm({
          fullName: record.fullName ?? '',
          cccdNumber: record.idCardNumber,
          dob: record.dateOfBirth ?? '',
          address: record.placeOfResidence ?? '',
          gender: record.gender ?? '',
          nationality: record.nationality ?? '',
          placeOfOrigin: record.placeOfOrigin ?? '',
          issueDate: record.issueDate ?? '',
          placeOfIssue: record.placeOfIssue ?? '',
        })
        setKycDone(true)
      })
      .catch(() => setKycDone(false))
  }, [])

  useEffect(() => {
    if (form.address) {
      const addr = form.address.toLowerCase()
      if (addr.includes('bình thạnh')) setPreferredDistrict('Bình Thạnh')
      else if (addr.includes('quận 1') || addr.includes('q.1'))
        setPreferredDistrict('Quận 1')
      else if (
        addr.includes('quận 2') ||
        addr.includes('q.2') ||
        addr.includes('thủ đức')
      )
        setPreferredDistrict('Quận 2')
      else if (addr.includes('quận 7') || addr.includes('q.7'))
        setPreferredDistrict('Quận 7')
    }
  }, [form.address])

  const formatCurrency = (valStr: string): string => {
    const val = parseInt(valStr) || 0
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(val)
      .replace('₫', 'đ')
  }

  const simulateCapture = async (type: 1 | 2): Promise<void> => {
    if (kycDemoMaintenanceMode) {
      alert(KYC_MAINTENANCE_MESSAGE)
      return
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      alert('Vui lòng cấp quyền truy cập thư viện ảnh')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.9,
    })
    const uri = result.assets?.[0]?.uri
    if (!result.canceled && uri) {
      if (type === 1) setFrontPreview(uri)
      else setBackPreview(uri)
    }
  }

  const handleExtractOcr = async (): Promise<void> => {
    if (kycDemoMaintenanceMode) {
      alert(KYC_MAINTENANCE_MESSAGE)
      return
    }

    if (!frontPreview || !backPreview) {
      alert('Vui lòng chọn đủ ảnh mặt trước và mặt sau CCCD!')
      return
    }

    setIsProcessing(true)
    try {
      // Sequential on purpose: the eKYC service handles one image at a time.
      const frontAttempt = await attemptOcr(() =>
        extractKycFront(imageUpload(frontPreview, 'front.jpg'))
      )
      const backAttempt = await attemptOcr(() =>
        extractKycBack(imageUpload(backPreview, 'back.jpg'))
      )
      const front = frontAttempt.value
      const back = backAttempt.value

      setForm({
        fullName: front?.fullName ?? '',
        cccdNumber: front?.idNumber ?? '',
        dob: front?.dob ?? '',
        address: front?.address ?? back?.data?.address ?? '',
        gender: front?.gender ?? '',
        nationality: front?.nationality ?? '',
        placeOfOrigin: front?.birthplace ?? back?.data?.placeOfBirth ?? '',
        issueDate: back?.data?.issueDate ?? '',
        placeOfIssue: '',
      })

      const issues = describeOcrIssues(frontAttempt, backAttempt)
      if (issues.length > 0) {
        // Let the user pick: retake the flagged side or fix the fields by hand.
        Alert.alert(
          'Chưa đọc đủ thông tin trên thẻ',
          [
            ...issues.map(issue => issue.message),
            'Bạn có thể chụp lại ảnh, hoặc tiếp tục và sửa thông tin ở bước 3, sau khi xác thực khuôn mặt.',
          ].join('\n\n'),
          [
            {
              text: 'Chụp lại ảnh',
              onPress: () => {
                if (issues.some(issue => issue.side === 'front'))
                  setFrontPreview('')
                if (issues.some(issue => issue.side === 'back'))
                  setBackPreview('')
              },
            },
            {
              text: 'Tiếp tục',
              onPress: () => setCurrentStep(2),
            },
          ],
          { cancelable: true }
        )
        return
      }
      setCurrentStep(2)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleConfirmKycAndSubmit = async (): Promise<void> => {
    if (kycDemoMaintenanceMode) {
      alert(KYC_MAINTENANCE_MESSAGE)
      return
    }

    if (!frontPreview || !backPreview) {
      alert('Hồ sơ chưa đủ ảnh mặt trước và mặt sau CCCD')
      return
    }
    if (!selfie.selfiePreview || !selfie.isFaceVerified) {
      alert('Cần xác thực khuôn mặt trước khi nộp hồ sơ')
      setCurrentStep(2)
      return
    }
    setIsProcessing(true)
    let submitted = false

    try {
      await submitKyc(
        {
          idCardNumber: form.cccdNumber,
          fullName: form.fullName,
          dateOfBirth: form.dob,
          gender: form.gender,
          nationality: form.nationality,
          placeOfOrigin: form.placeOfOrigin,
          placeOfResidence: form.address,
          issueDate: form.issueDate,
          placeOfIssue: form.placeOfIssue,
        },
        imageUpload(frontPreview, 'front.jpg'),
        imageUpload(backPreview, 'back.jpg'),
        imageUpload(selfie.selfiePreview, 'selfie.jpg')
      )
      submitted = true
      setKycStatus('pending')

      let age = 30
      if (form.dob) {
        const parts = form.dob.split('/')
        if (parts.length === 3) {
          const birthYear = parseInt(parts[2] || '')
          if (!isNaN(birthYear)) age = 2026 - birthYear
        }
      }

      // Call machine learning recommendation
      const hostIp = devIp ? `http://${devIp}` : 'http://localhost'
      const response = await fetch(`${hostIp}:5001/api/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age,
          income: parseInt(income) || 25000000,
          preferred_district: preferredDistrict,
          rooms,
          has_gym: hasGym,
          has_parking: hasParking,
        }),
      })
      const result = await response.json()
      if (result.success && result.data) setRecommendations(result.data)
      else throw new Error('API recommend error')
    } catch (error) {
      if (submitted) {
        setRecommendations([])
      } else {
        alert(
          error instanceof Error ? error.message : 'Không thể nộp hồ sơ KYC'
        )
      }
    } finally {
      setIsProcessing(false)
      if (submitted) setKycDone(true)
    }
  }

  const handleFeedback = async (
    itemId: number,
    type: 'like' | 'dislike'
  ): Promise<void> => {
    setFeedbackGiven(prev => ({ ...prev, [itemId]: type }))
    alert(
      type === 'like'
        ? 'Đã lưu phản hồi học máy Naïve Bayes!'
        : 'Đã ghi nhận phản hồi!'
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Top Header */}
      <View className="flex-row items-center px-5 py-4 border-b border-border bg-surface justify-between">
        <View className="flex-row items-center">
          <Pressable
            onPress={() => router.back()}
            className="h-8 w-8 items-center justify-center rounded-full border border-border bg-white mr-3"
          >
            <Ionicons name="arrow-back" size={18} color="#9F3F2A" />
          </Pressable>
          <View>
            <Text className="font-display font-bold text-sm text-fg">
              eKYC Danh Tính Tự Động
            </Text>
            <Text className="text-[9px] text-muted font-sans">
              Trích xuất CCCD & gửi hồ sơ bảo mật
            </Text>
          </View>
        </View>
        {!kycDone && (
          <View className="bg-slate-100 rounded-full px-2.5 py-1">
            <Text className="text-[9px] font-bold text-slate-700 uppercase">
              Bước {currentStep}/3
            </Text>
          </View>
        )}
      </View>

      {/* Stepper Progress bar */}
      {!kycDone && (
        <View className="bg-white border-b border-border/40 py-3.5 px-6 flex-row justify-center items-center">
          <View className="flex-row justify-between w-full max-w-[280px] relative items-center">
            <View className="absolute left-0 right-0 top-1/2 h-[2px] bg-slate-200 -translate-y-1/2" />
            <View
              className="absolute left-0 top-1/2 h-[2px] bg-[#9F3F2A] -translate-y-1/2 transition-all duration-300"
              style={{
                width: `${((currentStep - 1) / 2) * 100}%`,
              }}
            />

            {/* Step 1 */}
            <View className="items-center z-10">
              <View
                className={cn(
                  'h-6 w-6 rounded-full items-center justify-center border-2',
                  currentStep >= 1
                    ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                    : 'bg-white border-slate-300'
                )}
              >
                <Text
                  className={cn(
                    'text-[10px] font-bold',
                    currentStep >= 1 ? 'text-white' : 'text-slate-500'
                  )}
                >
                  1
                </Text>
              </View>
            </View>

            {/* Step 2 */}
            <View className="items-center z-10">
              <View
                className={cn(
                  'h-6 w-6 rounded-full items-center justify-center border-2',
                  currentStep >= 2
                    ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                    : 'bg-white border-slate-300'
                )}
              >
                <Text
                  className={cn(
                    'text-[10px] font-bold',
                    currentStep >= 2 ? 'text-white' : 'text-slate-500'
                  )}
                >
                  2
                </Text>
              </View>
            </View>

            {/* Step 3 */}
            <View className="items-center z-10">
              <View
                className={cn(
                  'h-6 w-6 rounded-full items-center justify-center border-2',
                  currentStep >= 3
                    ? 'bg-[#9F3F2A] border-[#9F3F2A]'
                    : 'bg-white border-slate-300'
                )}
              >
                <Text
                  className={cn(
                    'text-[10px] font-bold',
                    currentStep >= 3 ? 'text-white' : 'text-slate-500'
                  )}
                >
                  3
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        className="flex-1 bg-slate-50/20"
      >
        {isProcessing ? (
          <View className="py-20 items-center justify-center gap-4">
            <ActivityIndicator size="large" color="#9F3F2A" />
            <Text className="font-display font-bold text-xs text-[#9F3F2A] text-center animate-pulse">
              Đang xử lý giao dịch eKYC AI...
            </Text>
            <Text className="font-body text-[10px] text-muted text-center mt-1">
              Hệ thống đang gọi API trích xuất thông tin CCCD, vui lòng đợi.
            </Text>
          </View>
        ) : kycDone ? (
          <KYCSuccessView
            form={form}
            status={kycStatus}
            recommendations={recommendations}
            feedbackGiven={feedbackGiven}
            handleFeedback={handleFeedback}
            formatCurrency={formatCurrency}
            onBack={() => router.back()}
          />
        ) : (
          <View className="gap-6">
            {currentStep === 1 && (
              <KycStep1
                frontPreview={frontPreview}
                backPreview={backPreview}
                simulateCapture={simulateCapture}
                handleExtractOcr={handleExtractOcr}
                maintenanceMode={kycDemoMaintenanceMode}
              />
            )}

            {currentStep === 2 && (
              <KycSelfieStep
                selfiePreview={selfie.selfiePreview}
                isVerifying={selfie.isVerifying}
                faceError={selfie.faceError}
                maintenanceMode={kycDemoMaintenanceMode}
                capture={() => void selfie.capture()}
                retake={selfie.retake}
                verify={() => void selfie.verify()}
                onBack={() => setCurrentStep(1)}
              />
            )}

            {currentStep === 3 && (
              <KycStep2
                form={form}
                setForm={setForm}
                preferredDistrict={preferredDistrict}
                setPreferredDistrict={setPreferredDistrict}
                income={income}
                setIncome={setIncome}
                formatCurrency={formatCurrency}
                setCurrentStep={setCurrentStep}
                handleConfirmKycAndSubmit={handleConfirmKycAndSubmit}
              />
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
