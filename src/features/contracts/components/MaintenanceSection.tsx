import { useCallback, useEffect, useState } from 'react'
import { Image, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { formatDateTime } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { TextField } from '@/shared/ui/text-field'
import {
  createMaintenanceRequest,
  getMaintenanceRequests,
  resolveMaintenanceRequest,
  type MaintenanceRequest,
} from '../api/maintenance-api'
import { EvidencePhotoField } from './EvidencePhotoField'
import {
  MAINTENANCE_DESCRIPTION_MAX,
  MAINTENANCE_DESCRIPTION_MIN,
  MAINTENANCE_STATUS_LABELS,
  canSubmitMaintenance,
  isMaintenanceDescriptionValid,
} from './maintenance-state'

interface MaintenanceSectionProps {
  contractId: string
  role: 'tenant' | 'landlord'
  contractStatus: string | undefined
}

/** Gợi ý dưới ô mô tả: cho khách biết vì sao nút Gửi chưa bật. */
function descriptionHint(text: string): string {
  const length = text.trim().length
  if (length >= MAINTENANCE_DESCRIPTION_MIN) return `${length} ký tự`
  return `Nhập ít nhất ${MAINTENANCE_DESCRIPTION_MIN} ký tự để gửi (đã nhập ${length}).`
}

/** Mục "Yêu cầu bảo trì" trong màn hợp đồng: khách thuê gửi, chủ nhà đánh dấu đã xử lý. */
export function MaintenanceSection({
  contractId,
  role,
  contractStatus,
}: MaintenanceSectionProps): React.ReactElement {
  const [items, setItems] = useState<MaintenanceRequest[]>([])
  const [description, setDescription] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (): Promise<void> => {
    try {
      setItems(await getMaintenanceRequests(contractId))
    } catch {
      setError('Không tải được yêu cầu bảo trì.')
    }
  }, [contractId])

  useEffect(() => {
    void load()
  }, [load])

  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
      return true
    } catch {
      setError('Chưa gửi được yêu cầu bảo trì. Kiểm tra kết nối và thử lại.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (): void => {
    void run(() =>
      createMaintenanceRequest(contractId, {
        description: description.trim(),
        images,
      })
    ).then(ok => {
      if (!ok) return
      setDescription('')
      setImages([])
    })
  }

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="construct-outline" size={18} color={themeColors.fg} />
        <Text className="text-base font-bold text-fg">Yêu cầu bảo trì</Text>
      </View>

      {canSubmitMaintenance(role, contractStatus) ? (
        <View className="gap-2">
          <TextField
            label="Mô tả sự cố"
            value={description}
            onChangeText={setDescription}
            maxLength={MAINTENANCE_DESCRIPTION_MAX}
            multiline
            placeholder="Ví dụ: Vòi nước bồn rửa bị rỉ"
            hint={descriptionHint(description)}
          />
          <EvidencePhotoField
            urls={images}
            onChange={setImages}
            disabled={busy}
            captureLabel="Chụp ảnh sự cố"
          />
          <Button
            loading={busy}
            disabled={!isMaintenanceDescriptionValid(description)}
            onPress={handleSubmit}
          >
            Gửi yêu cầu
          </Button>
        </View>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
      {items.length === 0 ? (
        <Text className="text-xs text-muted">Chưa có yêu cầu bảo trì nào.</Text>
      ) : (
        items.map(item => (
          <View
            key={item.id}
            className="gap-1 rounded-xl border border-border p-3"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">
                {formatDateTime(item.createdAt)}
              </Text>
              <Text
                className={`text-xs font-semibold ${
                  item.status === 'resolved' ? 'text-success' : 'text-warning'
                }`}
              >
                {MAINTENANCE_STATUS_LABELS[item.status]}
              </Text>
            </View>
            <Text className="text-sm text-fg">{item.description}</Text>
            {item.images.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {item.images.map(uri => (
                  <Image
                    key={uri}
                    source={{ uri }}
                    accessibilityLabel="Ảnh hiện trạng"
                    className="h-14 w-14 rounded-md"
                  />
                ))}
              </View>
            ) : null}
            {role === 'landlord' && item.status === 'pending' ? (
              <Button
                variant="secondary"
                loading={busy}
                onPress={() =>
                  void run(() => resolveMaintenanceRequest(contractId, item.id))
                }
              >
                Đã xử lý
              </Button>
            ) : null}
          </View>
        ))
      )}
    </Card>
  )
}
