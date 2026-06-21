import { useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  Platform,
  Image,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'
import { KYCSuccessView } from './components/kyc-success-view'
import { KYCFormResults } from './components/kyc-form-results'

// eslint-disable-next-line import/no-named-as-default
import Constants from 'expo-constants'

const getDevHostIp = (): string | null => {
  if (!__DEV__) return null
  const hostUri = Constants.expoConfig?.hostUri
  return hostUri ? hostUri.split(':')[0] : null
}

const devIp = getDevHostIp()

const API_HOST =
  (devIp ? `http://${devIp}` : null) ||
  process.env.EXPO_PUBLIC_API_HOST ||
  (Platform.OS === 'android' ? 'http://10.0.2.2' : 'http://localhost')

interface RecommendationItem {
  id: number
  name: string
  district: string
  rent_price: number
  rooms: number
  has_gym: boolean
  has_parking: boolean
  match_score: number
  confidence: string
  contributions: {
    location: number
    finance: number
    amenities: number
    demographics: number
  }
  reasons: string[]
}

export function KYCScreen(): React.ReactElement {
  const [cccdUploaded, setCccdUploaded] = useState(false)
  const [isOcrLoading, setIsOcrLoading] = useState(false)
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
  })

  // Front & Back CCCD previews & URLs
  const [frontPreview, setFrontPreview] = useState('')
  const [backPreview, setBackPreview] = useState('')
  const [frontUrl, setFrontUrl] = useState('')
  const [backUrl] = useState('')

  const [preferredDistrict, setPreferredDistrict] = useState('Bình Thạnh')
  const [income, setIncome] = useState('25000000')
  const [rooms, setRooms] = useState(2)
  const [hasGym, setHasGym] = useState(true)
  const [hasParking, setHasParking] = useState(true)

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(
    []
  )
  const [isRecommending, setIsRecommending] = useState(false)
  const [feedbackGiven, setFeedbackGiven] = useState<
    Record<number, 'like' | 'dislike'>
  >({})

  const formatCurrency = (valStr: string): string => {
    const val = parseInt(valStr) || 0
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(val)
      .replace('₫', 'đ')
  }

  const simulateCapture = (card: 1 | 2): void => {
    // Simulated capture base64
    const mockUri =
      'https://viscomsolution.com/wp-content/uploads/2020/07/facemon2.jpg'
    if (card === 1) {
      setFrontPreview(mockUri)
    } else {
      setBackPreview(mockUri)
    }
  }

  const handleUploadCccd = async (): Promise<void> => {
    const targetImage = frontPreview || frontUrl
    if (!targetImage) {
      alert('Vui lòng chụp hoặc tải ảnh mặt trước CCCD!')
      return
    }

    setIsOcrLoading(true)
    const delayPromise = new Promise(resolve => setTimeout(resolve, 2500))

    try {
      const cleanBase64 = targetImage.startsWith('data:')
        ? targetImage.replace(/^data:image\/[a-z]+;base64,/, '')
        : targetImage

      const [res] = await Promise.all([
        fetch(`${API_HOST}:80/api/idcard`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: cleanBase64 }),
        }),
        delayPromise,
      ])
      const result = await res.json()
      if (result && result.ID_number) {
        setForm({
          fullName: result.Name || '',
          cccdNumber: result.ID_number || '',
          dob: result.Date_of_birth || '',
          address: result.Place_of_residence || result.Place_of_origin || '',
          gender: result.Gender || 'Nam',
          nationality: result.Nationality || 'Việt Nam',
          placeOfOrigin: result.Place_of_origin || '',
        })
      } else throw new Error('Invalid')
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Mobile fallback to mock OCR due to error:', err)
      setForm({
        fullName: 'NGUYỄN VĂN A',
        cccdNumber: '038096001234',
        dob: '15/08/1996',
        address: '720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
        gender: 'Nam',
        nationality: 'Việt Nam',
        placeOfOrigin: 'Hải Phòng',
      })
    } finally {
      setIsOcrLoading(false)
      setCccdUploaded(true)
    }
  }

  const handleConfirmKycAndRecommend = async (): Promise<void> => {
    setIsRecommending(true)
    setTxHash('0x7b8a109a27e3d09a25b18920138d89f2c1e8aa2206b7d912da9')
    let age = 30
    if (form.dob) {
      const parts = form.dob.split('/')
      if (parts.length === 3) {
        const birthYear = parseInt(parts[2] || '')
        if (!isNaN(birthYear)) age = 2026 - birthYear
      }
    }

    try {
      const response = await fetch(`${API_HOST}:5001/api/recommend`, {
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
      else throw new Error('Failed')
    } catch {
      setRecommendations([
        {
          id: 1,
          name: 'Vinhomes Central Park',
          district: 'Bình Thạnh',
          rent_price: 18000000,
          rooms: 2,
          has_gym: true,
          has_parking: true,
          match_score: 92,
          confidence: '95.6%',
          contributions: {
            location: 95,
            finance: 90,
            amenities: 95,
            demographics: 90,
          },
          reasons: [
            'Khu vực Bình Thạnh đúng yêu cầu',
            'Giá 18tr tối ưu cho thu nhập',
            'Có Gym & Bãi đỗ xe',
          ],
        },
        {
          id: 2,
          name: 'Masteri Thảo Điền',
          district: 'Quận 2',
          rent_price: 22000000,
          rooms: 2,
          has_gym: true,
          has_parking: true,
          match_score: 76,
          confidence: '88.2%',
          contributions: {
            location: 60,
            finance: 70,
            amenities: 95,
            demographics: 80,
          },
          reasons: [
            'Khu vực Quận 2 lân cận',
            'Giá thuê chiếm 88% ngân sách',
            'Có Gym & Bãi đỗ xe',
          ],
        },
      ])
    } finally {
      setIsRecommending(false)
      setKycDone(true)
    }
  }

  const handleFeedback = async (
    buildingId: number,
    type: 'like' | 'dislike'
  ): Promise<void> => {
    setFeedbackGiven(prev => ({ ...prev, [buildingId]: type }))
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="flex-row items-center px-5 py-4 border-b border-border bg-surface">
        <Pressable
          onPress={() => router.back()}
          className="h-8 w-8 items-center justify-center rounded-full border border-border bg-white mr-3"
        >
          <Ionicons name="arrow-back" size={18} color="#C65A3A" />
        </Pressable>
        <Text className="font-display font-bold text-lg text-fg">
          Xác minh danh tính KYC
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        className="flex-1"
      >
        {isRecommending ? (
          <View className="py-20 items-center justify-center gap-4">
            <ActivityIndicator size="large" color="#C65A3A" />
            <Text className="font-body text-xs text-muted text-center">
              Đang tính toán tối ưu gợi ý căn hộ AI...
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
            <View className="gap-1.5">
              <Text className="font-display font-bold text-sm text-fg">
                Xác thực bằng CCCD gắn chip
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                Chụp ảnh hai mặt CCCD bản gốc để hệ thống OCR tự động trích xuất
                dữ liệu.
              </Text>
            </View>

            {/* Upload cards (always visible) */}
            {isOcrLoading ? (
              <View className="border border-dashed border-primary/45 rounded-3xl p-12 items-center justify-center gap-3 bg-primary-soft/5">
                <ActivityIndicator size="large" color="#C65A3A" />
                <Text className="font-body text-xs text-primary font-bold">
                  Đang phân tích OCR từ ảnh chụp...
                </Text>
                <Text className="text-[10px] text-muted">
                  Vui lòng chờ khoảng 2.5 giây
                </Text>
              </View>
            ) : (
              <View className="gap-4">
                <View className="flex-row gap-3">
                  {/* Mặt trước */}
                  <View className="flex-1 border border-border rounded-xl p-3 bg-surface/10 gap-2">
                    <View className="flex-row justify-between items-center pb-1 border-b border-border/40">
                      <Text className="text-[10px] font-bold text-fg">
                        Mặt trước
                      </Text>
                      <Text className="text-[8px] text-primary font-bold">
                        Bắt buộc
                      </Text>
                    </View>
                    <View className="aspect-[4/3] rounded-lg bg-surface-muted/20 border border-dashed border-border overflow-hidden items-center justify-center">
                      {frontPreview || frontUrl ? (
                        <Image
                          source={{ uri: frontPreview || frontUrl }}
                          style={{
                            width: '100%',
                            height: '100%',
                            resizeMode: 'cover',
                          }}
                        />
                      ) : (
                        <Ionicons
                          name="image-outline"
                          size={20}
                          color="#A49389"
                        />
                      )}
                    </View>
                    <View className="flex-row gap-1">
                      <Pressable
                        onPress={() => simulateCapture(1)}
                        className="flex-1 flex-row items-center justify-center gap-0.5 py-1 rounded-lg border border-border bg-white active:bg-surface-muted/10"
                      >
                        <Ionicons name="camera" size={10} color="#C65A3A" />
                        <Text className="text-[9px] font-bold text-fg">
                          Chụp
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => simulateCapture(1)}
                        className="flex-1 flex-row items-center justify-center gap-0.5 py-1 rounded-lg border border-border bg-white active:bg-surface-muted/10"
                      >
                        <Ionicons
                          name="document-attach"
                          size={10}
                          color="#C65A3A"
                        />
                        <Text className="text-[9px] font-bold text-fg">
                          Chọn
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* Mặt sau */}
                  <View className="flex-1 border border-border rounded-xl p-3 bg-surface/10 gap-2">
                    <View className="flex-row justify-between items-center pb-1 border-b border-border/40">
                      <Text className="text-[10px] font-bold text-fg">
                        Mặt sau
                      </Text>
                      <Text className="text-[8px] text-muted">Tùy chọn</Text>
                    </View>
                    <View className="aspect-[4/3] rounded-lg bg-surface-muted/20 border border-dashed border-border overflow-hidden items-center justify-center">
                      {backPreview || backUrl ? (
                        <Image
                          source={{ uri: backPreview || backUrl }}
                          style={{
                            width: '100%',
                            height: '100%',
                            resizeMode: 'cover',
                          }}
                        />
                      ) : (
                        <Ionicons
                          name="image-outline"
                          size={20}
                          color="#A49389"
                        />
                      )}
                    </View>
                    <View className="flex-row gap-1">
                      <Pressable
                        onPress={() => simulateCapture(2)}
                        className="flex-1 flex-row items-center justify-center gap-0.5 py-1 rounded-lg border border-border bg-white active:bg-surface-muted/10"
                      >
                        <Ionicons name="camera" size={10} color="#C65A3A" />
                        <Text className="text-[9px] font-bold text-fg">
                          Chụp
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => simulateCapture(2)}
                        className="flex-1 flex-row items-center justify-center gap-0.5 py-1 rounded-lg border border-border bg-white active:bg-surface-muted/10"
                      >
                        <Ionicons
                          name="document-attach"
                          size={10}
                          color="#C65A3A"
                        />
                        <Text className="text-[9px] font-bold text-fg">
                          Chọn
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>

                <View className="gap-1">
                  <Text className="text-[9px] font-bold text-muted uppercase">
                    URL ảnh mặt trước (nếu có)
                  </Text>
                  <TextInput
                    placeholder="https://..."
                    value={frontUrl}
                    onChangeText={setFrontUrl}
                    className="border border-border rounded-lg px-2 py-0.5 text-[10px] bg-white text-fg"
                  />
                </View>

                <Button
                  disabled={!frontPreview && !frontUrl}
                  onPress={handleUploadCccd}
                  className="w-full py-2.5"
                >
                  Trích xuất thông tin (OCR)
                </Button>
              </View>
            )}

            {/* Results form (always visible) */}
            <KYCFormResults
              form={form}
              setForm={setForm}
              cccdUploaded={cccdUploaded}
              preferredDistrict={preferredDistrict}
              setPreferredDistrict={setPreferredDistrict}
              income={income}
              setIncome={setIncome}
              rooms={rooms}
              setRooms={setRooms}
              hasGym={hasGym}
              setHasGym={setHasGym}
              hasParking={hasParking}
              setHasParking={setHasParking}
              formatCurrency={formatCurrency}
              onClearCccd={() => setCccdUploaded(false)}
              onSubmit={handleConfirmKycAndRecommend}
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
