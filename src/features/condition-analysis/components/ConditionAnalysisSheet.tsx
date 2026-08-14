import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  analyzeConditionImageMobile,
  type MobileConditionAnalysis,
  type MobileConditionImage,
} from '../api/condition-analysis-api'

const MAX_IMAGE_BYTES = 4 * 1024 * 1024

interface SelectedConditionImage extends MobileConditionImage {
  width: number
  height: number
}

interface ConditionAnalysisSheetProps {
  visible: boolean
  apartmentId: string
  onClose: () => void
}

export function ConditionAnalysisSheet({
  visible,
  apartmentId,
  onClose,
}: ConditionAnalysisSheetProps): React.ReactElement {
  const [image, setImage] = useState<SelectedConditionImage | null>(null)
  const [result, setResult] = useState<MobileConditionAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const chooseImage = async (): Promise<void> => {
    setError(null)
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        setError('Cần quyền thư viện để chọn ảnh căn hộ.')
        return
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: false,
        quality: 0.8,
      })
      const asset = picked.canceled ? undefined : picked.assets[0]
      if (!asset) return
      if (asset.fileSize !== undefined && asset.fileSize > MAX_IMAGE_BYTES) {
        setError('Ảnh vượt quá giới hạn 4 MB.')
        return
      }
      const type = asset.mimeType ?? 'image/jpeg'
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
        setError('Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.')
        return
      }
      setResult(null)
      setImage({
        uri: asset.uri,
        name: asset.fileName ?? `condition-${Date.now()}.jpg`,
        type,
        width: asset.width,
        height: asset.height,
      })
    } catch (pickError) {
      setError(
        pickError instanceof Error ? pickError.message : 'Không thể chọn ảnh'
      )
    }
  }

  const analyze = async (): Promise<void> => {
    if (!image) return
    setLoading(true)
    setError(null)
    try {
      setResult(await analyzeConditionImageMobile(apartmentId, image))
    } catch (analysisError) {
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : 'Không thể phân tích ảnh'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="max-h-[90%] rounded-t-3xl bg-surface p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-display text-lg font-bold text-fg">
                Phân tích tình trạng ảnh
              </Text>
              <Text className="text-xs text-muted">
                Kết quả chỉ mang tính hỗ trợ, không phải kết luận kỹ thuật.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng phân tích ảnh"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          <ScrollView contentContainerClassName="gap-4">
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseImage()}
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-4"
            >
              <Ionicons
                name="image-outline"
                size={18}
                color={themeColors.primary}
              />
              <Text className="text-sm font-bold text-fg">
                {image ? 'Chọn ảnh khác' : 'Chọn ảnh căn hộ'}
              </Text>
            </Pressable>
            {image ? (
              <View
                className="relative overflow-hidden rounded-xl bg-surface-muted"
                style={{ aspectRatio: image.width / image.height }}
              >
                <Image
                  source={{ uri: image.uri }}
                  className="absolute inset-0 h-full w-full"
                  resizeMode="contain"
                  accessibilityLabel="Ảnh căn hộ được chọn để phân tích"
                />
                {result?.findings.map((finding, index) =>
                  finding.status !== 'not_detected' && finding.boundingBox ? (
                    <View
                      key={`${finding.label}-box-${index}`}
                      className="absolute border-2 border-danger bg-danger/10"
                      style={{
                        left: `${finding.boundingBox.x * 100}%`,
                        top: `${finding.boundingBox.y * 100}%`,
                        width: `${finding.boundingBox.width * 100}%`,
                        height: `${finding.boundingBox.height * 100}%`,
                      }}
                    />
                  ) : null
                )}
              </View>
            ) : null}
            {image && !result ? (
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={() => void analyze()}
                className="min-h-12 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50"
              >
                {loading ? (
                  <ActivityIndicator color={themeColors.onPrimary} />
                ) : (
                  <Text className="font-bold text-on-primary">
                    Phân tích ảnh
                  </Text>
                )}
              </Pressable>
            ) : null}
            {error ? (
              <Text className="text-sm text-danger">{error}</Text>
            ) : null}
            {result ? <ConditionResult result={result} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

function ConditionResult({
  result,
}: {
  result: MobileConditionAnalysis
}): React.ReactElement {
  const findings = result.findings.filter(
    finding => finding.status !== 'not_detected'
  )
  return (
    <View className="gap-3 rounded-xl border border-border p-4">
      <Text className="text-sm font-bold text-fg">
        {result.overallCondition === 'good'
          ? 'Không thấy vấn đề rõ ràng'
          : result.overallCondition === 'attention_needed'
            ? 'Có điểm cần kiểm tra thêm'
            : 'Hình ảnh chưa đủ rõ để kết luận'}
      </Text>
      {findings.map((finding, index) => (
        <View key={`${finding.label}-${index}`} className="gap-1">
          <Text className="text-sm font-semibold text-fg">
            {finding.label} · {Math.round(finding.confidence * 100)}%
          </Text>
          <Text className="text-xs text-muted">{finding.description}</Text>
        </View>
      ))}
      {result.checklist.length > 0 ? (
        <View className="gap-2 border-t border-border pt-3">
          <Text className="text-xs font-bold text-fg">
            Việc nên kiểm tra thêm
          </Text>
          {result.checklist.map((item, index) => (
            <View key={`${item}-${index}`} className="flex-row gap-2">
              <Ionicons
                name="checkmark-circle-outline"
                size={15}
                color={themeColors.primary}
              />
              <Text className="flex-1 text-xs text-muted">{item}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
