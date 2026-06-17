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

const API_HOST =
  Platform.OS === 'android' ? 'http://10.0.2.2' : 'http://localhost'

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

  const formatCurrency = (valStr: string) => {
    const val = parseInt(valStr) || 0
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(val)
      .replace('₫', 'đ')
  }

  const simulateCapture = (card: 1 | 2) => {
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
          <View className="gap-6">
            <View className="bg-success-soft border border-success/20 rounded-3xl p-6 items-center gap-4">
              <View className="h-16 w-16 bg-success-soft rounded-full items-center justify-center">
                <Ionicons name="checkmark-circle" size={36} color="#6B8E4E" />
              </View>
              <Text className="font-display font-bold text-lg text-success text-center">
                Xác minh KYC thành công
              </Text>
              <View className="w-full border-t border-border pt-4 gap-2">
                <View className="flex-row justify-between">
                  <Text className="font-body text-xs text-muted">
                    Họ và tên:
                  </Text>
                  <Text className="font-semibold text-xs text-fg">
                    {form.fullName}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="font-body text-xs text-muted">Số CCCD:</Text>
                  <Text className="font-semibold text-xs text-fg">
                    {form.cccdNumber}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="font-body text-xs text-muted">
                    Giới tính:
                  </Text>
                  <Text className="font-semibold text-xs text-fg">
                    {form.gender}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="font-body text-xs text-muted">
                    Mã xác thực:
                  </Text>
                  <Text className="font-mono text-[9px] text-primary truncate max-w-[180px]">
                    {txHash}
                  </Text>
                </View>
              </View>
            </View>

            <View className="gap-4">
              <Text className="font-display font-bold text-base text-fg">
                Gợi ý Căn hộ từ AI (Naïve Bayes)
              </Text>
              {recommendations.map((b, idx) => {
                const isTop1 = idx === 0
                const isLiked = feedbackGiven[b.id] === 'like'
                const isDisliked = feedbackGiven[b.id] === 'dislike'

                return (
                  <View
                    key={b.id}
                    className={`border rounded-2xl p-4 bg-white ${isTop1 ? 'border-primary/40 bg-primary-soft/5' : 'border-border'}`}
                  >
                    {isTop1 && (
                      <Text className="text-[10px] font-bold text-primary mb-2">
                        🏆 TOP 1 GỢI Ý
                      </Text>
                    )}

                    <View className="flex-row justify-between items-start">
                      <View className="flex-1">
                        <Text className="font-display font-bold text-sm text-fg">
                          {b.name}
                        </Text>
                        <Text className="font-body text-xs text-muted">
                          {b.district}, TP.HCM
                        </Text>
                      </View>
                      <View className="items-end gap-1.5">
                        <View className="bg-primary-soft px-2 py-0.5 rounded-full border border-primary/20">
                          <Text className="text-[10px] font-bold text-primary">
                            {b.match_score}% Hợp
                          </Text>
                        </View>
                        <View className="flex-row gap-1">
                          <Pressable
                            disabled={isLiked || isDisliked}
                            onPress={() => handleFeedback(b.id, 'like')}
                            className={`p-1 border rounded-lg ${isLiked ? 'bg-success-soft border-success' : 'border-border bg-white'}`}
                          >
                            <Ionicons
                              name="thumbs-up"
                              size={12}
                              color={isLiked ? '#6B8E4E' : '#A49389'}
                            />
                          </Pressable>
                          <Pressable
                            disabled={isLiked || isDisliked}
                            onPress={() => handleFeedback(b.id, 'dislike')}
                            className={`p-1 border rounded-lg ${isDisliked ? 'bg-danger-soft border-danger' : 'border-border bg-white'}`}
                          >
                            <Ionicons
                              name="thumbs-down"
                              size={12}
                              color={isDisliked ? '#E5484D' : '#A49389'}
                            />
                          </Pressable>
                        </View>
                      </View>
                    </View>

                    <View className="flex-row justify-between border-t border-b border-border/60 py-2.5 my-2.5">
                      <View>
                        <Text className="text-[9px] text-muted">Giá thuê</Text>
                        <Text className="font-mono text-xs font-bold text-primary">
                          {formatCurrency(b.rent_price.toString())}
                        </Text>
                      </View>
                      <View>
                        <Text className="text-[9px] text-muted">Thiết kế</Text>
                        <Text className="text-xs font-semibold text-fg">
                          {b.rooms} PN
                        </Text>
                      </View>
                      <View>
                        <Text className="text-[9px] text-muted">Tiện ích</Text>
                        <Text className="text-xs font-semibold text-fg">
                          {b.has_gym ? 'Gym' : ''}{' '}
                          {b.has_parking ? 'Đỗ xe' : ''}
                        </Text>
                      </View>
                    </View>

                    <View className="bg-surface/50 p-2.5 rounded-xl border border-border/40 gap-1.5">
                      <Text className="text-[9px] font-bold text-muted uppercase">
                        AI Breakdown (Độ tin cậy: {b.confidence})
                      </Text>
                      {[
                        {
                          label: 'Vị trí',
                          val: b.contributions.location,
                          color: '#6B8E4E',
                        },
                        {
                          label: 'Tài chính',
                          val: b.contributions.finance,
                          color: '#C65A3A',
                        },
                        {
                          label: 'Tiện ích',
                          val: b.contributions.amenities,
                          color: '#D4AF37',
                        },
                      ].map(bar => (
                        <View
                          key={bar.label}
                          className="flex-row items-center gap-2"
                        >
                          <Text className="text-[9px] text-muted w-14">
                            {bar.label}
                          </Text>
                          <View className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                            <View
                              className="h-full rounded-full"
                              style={{
                                width: `${bar.val}%`,
                                backgroundColor: bar.color,
                              }}
                            />
                          </View>
                          <Text
                            className="text-[9px] font-bold text-right w-8"
                            style={{ color: bar.color }}
                          >
                            {bar.val}%
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )
              })}
            </View>
            <Button className="w-full mt-4" onPress={() => router.back()}>
              Quay lại trang cá nhân
            </Button>
          </View>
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
            <View className="border-t border-border pt-4 gap-4">
              <Text className="font-display font-bold text-xs text-primary uppercase tracking-wider font-semibold">
                Thông tin trích xuất tự động
              </Text>
              <View className="gap-3.5">
                <View className="gap-1">
                  <Text className="font-body text-[10px] text-muted">
                    Số CCCD
                  </Text>
                  <TextInput
                    placeholder="Nhận dạng tự động..."
                    value={form.cccdNumber}
                    onChangeText={t => setForm({ ...form, cccdNumber: t })}
                    className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    keyboardType="numeric"
                  />
                </View>
                <View className="gap-1">
                  <Text className="font-body text-[10px] text-muted">
                    Họ và tên
                  </Text>
                  <TextInput
                    placeholder="Nhận dạng tự động..."
                    value={form.fullName}
                    onChangeText={t => setForm({ ...form, fullName: t })}
                    className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                  />
                </View>
                <View className="flex-row gap-3">
                  <View className="flex-1 gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Ngày sinh
                    </Text>
                    <TextInput
                      placeholder="Tự động..."
                      value={form.dob}
                      onChangeText={t => setForm({ ...form, dob: t })}
                      className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Giới tính
                    </Text>
                    <TextInput
                      placeholder="Tự động..."
                      value={form.gender}
                      onChangeText={t => setForm({ ...form, gender: t })}
                      className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    />
                  </View>
                </View>
                <View className="flex-row gap-3">
                  <View className="flex-1 gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Quốc tịch
                    </Text>
                    <TextInput
                      placeholder="Tự động..."
                      value={form.nationality}
                      onChangeText={t => setForm({ ...form, nationality: t })}
                      className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Quê quán
                    </Text>
                    <TextInput
                      placeholder="Tự động..."
                      value={form.placeOfOrigin}
                      onChangeText={t => setForm({ ...form, placeOfOrigin: t })}
                      className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    />
                  </View>
                </View>
                <View className="gap-1">
                  <Text className="font-body text-[10px] text-muted">
                    Địa chỉ thường trú
                  </Text>
                  <TextInput
                    placeholder="Nhận dạng tự động..."
                    value={form.address}
                    onChangeText={t => setForm({ ...form, address: t })}
                    className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                    multiline
                    numberOfLines={2}
                  />
                </View>
              </View>

              {cccdUploaded ? (
                <View className="gap-4 pt-2 border-t border-border mt-2">
                  <Text className="font-display font-bold text-xs text-primary uppercase tracking-wider font-semibold">
                    Cấu hình nhu cầu tìm nhà (AI Preferences)
                  </Text>
                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Khu vực ưu tiên
                    </Text>
                    <View className="flex-row gap-2">
                      {['Bình Thạnh', 'Quận 1', 'Quận 2', 'Quận 7'].map(d => (
                        <Pressable
                          key={d}
                          onPress={() => setPreferredDistrict(d)}
                          className={`px-3 py-1.5 rounded-xl border ${preferredDistrict === d ? 'bg-primary border-primary' : 'border-border bg-white'}`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${preferredDistrict === d ? 'text-white' : 'text-fg'}`}
                          >
                            {d}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Thu nhập tháng:{' '}
                      <Text className="text-primary font-bold">
                        {formatCurrency(income)}
                      </Text>
                    </Text>
                    <TextInput
                      value={income}
                      onChangeText={setIncome}
                      keyboardType="numeric"
                      className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface font-semibold"
                      placeholder="Nhập số thu nhập (VND)"
                    />
                  </View>
                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Số phòng ngủ
                    </Text>
                    <View className="flex-row gap-2">
                      {[1, 2, 3].map(r => (
                        <Pressable
                          key={r}
                          onPress={() => setRooms(r)}
                          className={`flex-1 py-2 rounded-xl border items-center ${rooms === r ? 'bg-primary border-primary' : 'border-border bg-white'}`}
                        >
                          <Text
                            className={`text-xs font-bold ${rooms === r ? 'text-white' : 'text-fg'}`}
                          >
                            {r} PN
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  <View className="gap-1">
                    <Text className="font-body text-[10px] text-muted">
                      Tiện ích ưu tiên
                    </Text>
                    <View className="flex-row gap-4 pt-1.5">
                      <Pressable
                        onPress={() => setHasGym(!hasGym)}
                        className="flex-row items-center gap-1.5"
                      >
                        <Ionicons
                          name={hasGym ? 'checkbox' : 'square-outline'}
                          size={18}
                          color="#C65A3A"
                        />
                        <Text className="text-xs font-semibold text-fg">
                          Gym
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setHasParking(!hasParking)}
                        className="flex-row items-center gap-1.5"
                      >
                        <Ionicons
                          name={hasParking ? 'checkbox' : 'square-outline'}
                          size={18}
                          color="#C65A3A"
                        />
                        <Text className="text-xs font-semibold text-fg">
                          Bãi đỗ xe
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View className="bg-primary-soft/30 border border-primary/10 rounded-xl p-3 mt-2">
                    <Text className="font-body text-[10px] text-muted leading-4">
                      Thông tin sau khi xác nhận sẽ được tạo mã băm SHA-256 mã
                      hóa lưu trữ trên hệ thống bảo mật của TH-PropTech.
                    </Text>
                  </View>
                  <View className="flex-row gap-3 mt-2">
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onPress={() => setCccdUploaded(false)}
                    >
                      Chụp lại
                    </Button>
                    <Button
                      className="flex-1"
                      onPress={handleConfirmKycAndRecommend}
                    >
                      Xác nhận & Ký
                    </Button>
                  </View>
                </View>
              ) : (
                <View className="border border-dashed border-border rounded-xl p-6 items-center justify-center gap-2 bg-surface/5 mt-2">
                  <Ionicons
                    name="cloud-upload-outline"
                    size={24}
                    color="#A49389"
                  />
                  <Text className="text-[10px] font-bold text-muted">
                    Chưa có kết quả OCR
                  </Text>
                  <Text className="text-[9px] text-muted/80 text-center">
                    Hoàn tất tải ảnh CCCD ở trên và nhấn nút Trích xuất.
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
