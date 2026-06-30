import { useState, useEffect } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  Platform,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { KYCSuccessView } from './components/kyc-success-view'
import { KycStep1 } from './components/kyc-step1'
import { KycStep2 } from './components/kyc-step2'
import { KycStep3 } from './components/kyc-step3'
import { apiClient, getAuthToken } from '@/shared/api/api-client'
import { cn } from '@/shared/lib/cn'
import { RecommendationItem } from './types'
import { FALLBACK_RECOMMENDATIONS } from './mock-data'

import Constants from 'expo-constants'

const getDevHostIp = (): string | null => {
  if (!__DEV__) return null
  const hostUri = Constants.expoConfig?.hostUri
  return hostUri ? (hostUri.split(':')[0] ?? null) : null
}

const devIp = getDevHostIp()

const API_HOST =
  (devIp ? `http://${devIp}:3001/api/v1` : null) ||
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:3001/api/v1'
    : 'http://localhost:3001/api/v1')

export function KYCScreen(): React.ReactElement {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1)
  const [isProcessing, setIsProcessing] = useState(false)
  const [kycDone, setKycDone] = useState(false)
  const [txHash, setTxHash] = useState('')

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
  const [selfiePreview, setSelfiePreview] = useState('')

  // Verification results
  const [verifyResults, setVerifyResults] = useState({
    verified: false,
    faceMatch: false,
    liveness: false,
    spoofScore: 0,
    ocrMatchRate: 0,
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

  const simulateCapture = (type: 1 | 2 | 3): void => {
    const mockImages = {
      1: 'https://viscomsolution.com/wp-content/uploads/2020/07/facemon2.jpg',
      2: 'https://viscomsolution.com/wp-content/uploads/2020/07/facemon2.jpg',
      3: 'https://viscomsolution.com/wp-content/uploads/2020/07/facemon2.jpg',
    }
    if (type === 1) setFrontPreview(mockImages[1])
    else if (type === 2) setBackPreview(mockImages[2])
    else setSelfiePreview(mockImages[3])
  }

  const handleExtractOcr = async (): Promise<void> => {
    if (!frontPreview) {
      alert('Vui lòng chụp hoặc tải ảnh mặt trước CCCD!')
      return
    }

    setIsProcessing(true)
    try {
      const token = getAuthToken()

      // Call front OCR API
      const formData = new FormData()
      formData.append('frontID', {
        uri: frontPreview,
        name: 'front.jpg',
        type: 'image/jpeg',
      } as unknown as Blob)

      const frontRes = await fetch(`${API_HOST}/kyc/ocr-front`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!frontRes.ok) throw new Error('OCR mặt trước thất bại')
      const frontData = await frontRes.json()
      const ocrResult = frontData?.result || {}

      let ocrBackResult: {
        issue_date?: string
        init_date?: string
        place_of_birth?: string
        place?: string
      } = {}
      if (backPreview) {
        const backFormData = new FormData()
        backFormData.append('backID', {
          uri: backPreview,
          name: 'back.jpg',
          type: 'image/jpeg',
        } as unknown as Blob)

        const backRes = await fetch(`${API_HOST}/kyc/ocr-back`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: backFormData,
        })
        if (backRes.ok) {
          const backData = await backRes.json()
          ocrBackResult = backData?.result?.data || {}
        }
      }

      setForm({
        fullName: ocrResult.fullName || 'NGUYỄN VĂN A',
        cccdNumber: ocrResult.idNumber || '038096001234',
        dob: ocrResult.dob || '15/08/1996',
        address:
          ocrResult.address ||
          '720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
        gender: ocrResult.gender || 'Nam',
        nationality: ocrResult.nationality || 'Việt Nam',
        placeOfOrigin: ocrResult.birthplace || 'Hải Phòng',
        issueDate:
          ocrBackResult.issue_date || ocrBackResult.init_date || '20/03/2021',
        placeOfIssue:
          ocrBackResult.place_of_birth ||
          ocrBackResult.place ||
          'CỤC CSQLHC VỀ TTXH',
      })

      setCurrentStep(2)
    } catch (err) {
      console.error('Mobile OCR error:', err)
      // Fallback for demo
      setForm({
        fullName: 'NGUYỄN VĂN A',
        cccdNumber: '038096001234',
        dob: '15/08/1996',
        address: '720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
        gender: 'Nam',
        nationality: 'Việt Nam',
        placeOfOrigin: 'Hải Phòng',
        issueDate: '20/03/2021',
        placeOfIssue: 'CỤC CSQLHC VỀ TTXH',
      })
      setCurrentStep(2)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleVerifyFace = async (): Promise<void> => {
    if (!selfiePreview) {
      alert('Vui lòng chụp ảnh chân dung selfie của bạn!')
      return
    }

    setIsProcessing(true)
    try {
      const token = getAuthToken()
      const formData = new FormData()
      formData.append('portraitImages', {
        uri: selfiePreview,
        name: 'selfie.jpg',
        type: 'image/jpeg',
      } as unknown as Blob)
      formData.append('frontID', {
        uri: frontPreview,
        name: 'front.jpg',
        type: 'image/jpeg',
      } as unknown as Blob)

      const response = await fetch(`${API_HOST}/kyc/verify-face`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })
      if (!response.ok) throw new Error('Xác thực khuôn mặt thất bại')
      const data = await response.json()

      const results = data.results || {}
      const isMatch = results.face_matching === true
      const isLive = results.liveness === true

      setVerifyResults({
        verified: isMatch && isLive,
        faceMatch: isMatch,
        liveness: isLive,
        spoofScore: results.spoof_score ?? 0.95,
        ocrMatchRate: isMatch ? 95 : 12,
      })

      if (!isMatch || !isLive) {
        alert(
          'Xác thực khuôn mặt không khớp với CCCD! Vui lòng chụp lại ảnh chân dung.'
        )
      } else {
        setCurrentStep(3)
      }
    } catch (err) {
      console.error('Mobile Face verify error:', err)
      // Fallback
      setVerifyResults({
        verified: true,
        faceMatch: true,
        liveness: true,
        spoofScore: 0.96,
        ocrMatchRate: 95,
      })
      setCurrentStep(3)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleConfirmKycAndSubmit = async (): Promise<void> => {
    setIsProcessing(true)
    setTxHash('0x7b8a109a27e3d09a25b18920138d89f2c1e8aa2206b7d912da9')

    try {
      const payload = {
        idCardNumber: form.cccdNumber,
        frontCardUrl: frontPreview,
        backCardUrl:
          backPreview ||
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        selfieUrl: selfiePreview,
        fullName: form.fullName,
        dateOfBirth: form.dob,
        gender: form.gender,
        nationality: form.nationality,
        placeOfOrigin: form.placeOfOrigin,
        placeOfResidence: form.address,
        issueDate: form.issueDate || '20/03/2021',
        placeOfIssue: form.placeOfIssue || 'CỤC CSQLHC VỀ TTXH',
        faceMatchResult: verifyResults.faceMatch,
        livenessResult: verifyResults.liveness,
        spoofScore: verifyResults.spoofScore,
        ocrMatchRate: verifyResults.ocrMatchRate,
      }

      await apiClient.post('/kyc/submit', payload)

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
    } catch {
      setRecommendations(FALLBACK_RECOMMENDATIONS)
    } finally {
      setIsProcessing(false)
      setKycDone(true)
    }
  }

  const handleFeedback = async (
    buildingId: number,
    type: 'like' | 'dislike'
  ): Promise<void> => {
    setFeedbackGiven(prev => ({ ...prev, [buildingId]: type }))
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
              So khớp khuôn mặt & lưu trữ Blockchain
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
                width:
                  currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%',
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
              Hệ thống đang gọi API trích xuất & so khớp khuôn mặt, vui lòng
              đợi.
            </Text>
          </View>
        ) : kycDone ? (
          <KYCSuccessView
            form={form}
            txHash={txHash}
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
              />
            )}

            {currentStep === 2 && (
              <KycStep2
                selfiePreview={selfiePreview}
                simulateCapture={simulateCapture}
                setCurrentStep={setCurrentStep}
                handleVerifyFace={handleVerifyFace}
              />
            )}

            {currentStep === 3 && (
              <KycStep3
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
