import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { useImagePicker } from '@/hooks/use-image-picker'
import { useUploadImages } from '@/hooks/use-upload-images'
import { MeterPhotoPicker } from '@/features/payments/components/MeterPhotoPicker'
import { formatCurrency } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { TextField } from '@/shared/ui/text-field'
import type { OccupantRequest } from '../api/occupant-requests-api'
import {
  getOccupantStatusLabel,
  hasOccupantRoom,
  summarizeOccupantRequest,
  parseDisplayDate,
  validateOccupantForm,
  type OccupantFormErrors,
} from './occupant-request-state'
import type { OccupantRequestsState } from './use-occupant-requests'

interface OccupantRequestCardProps {
  state: OccupantRequestsState
  currentRent: number
}

function RequestRow({
  request,
  state,
}: {
  request: OccupantRequest
  state: OccupantRequestsState
}): React.ReactElement {
  const person = request.occupants[0]
  return (
    <View className="gap-1 rounded-xl border border-border p-3">
      <View className="items-start gap-1">
        <Text className="text-xs font-semibold text-fg">
          {person?.fullName ?? 'Người ở'} ({person?.relationship ?? ''})
        </Text>
        <Badge variant="muted">{getOccupantStatusLabel(request.status)}</Badge>
      </View>
      <Text className="text-xs text-muted">
        Bạn đề xuất: {formatCurrency(request.proposedSurcharge)}
        {request.counterSurcharge != null
          ? ` · Chủ nhà đề xuất: ${formatCurrency(request.counterSurcharge)}/tháng`
          : '/tháng'}
      </Text>
      {request.decisionReason ? (
        <Text className="text-xs text-muted">
          Lý do: {request.decisionReason}
        </Text>
      ) : null}
      {request.status === 'pending-tenant' ? (
        <View className="flex-row gap-2">
          <Button
            disabled={state.busy}
            onPress={() => void state.respond(request._id, true)}
          >
            Đồng ý mức phụ phí
          </Button>
          <Button
            variant="secondary"
            disabled={state.busy}
            onPress={() => void state.respond(request._id, false)}
          >
            Từ chối mức phí
          </Button>
        </View>
      ) : null}
    </View>
  )
}

function RequestForm({
  state,
  currentRent,
  onDone,
}: {
  state: OccupantRequestsState
  currentRent: number
  onDone: () => void
}): React.ReactElement {
  const [fullName, setFullName] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [relationship, setRelationship] = useState('')
  const [moveInDate, setMoveInDate] = useState('')
  const [reason, setReason] = useState('')
  const [surcharge, setSurcharge] = useState('0')
  const [errors, setErrors] = useState<OccupantFormErrors>({})
  const [uploadError, setUploadError] = useState<string | null>(null)
  const photos = useImagePicker()
  const { uploading, uploadImages } = useUploadImages()
  const current = state.data?.currentOccupants ?? 0
  const max = state.data?.maxOccupants ?? null
  const surchargeValue = Number(surcharge) || 0
  const summary = summarizeOccupantRequest(current, currentRent, surchargeValue)

  const submit = async (): Promise<void> => {
    const found = validateOccupantForm(
      {
        fullName,
        birthYear,
        relationship,
        moveInDate,
        reason,
        surcharge,
        idPhotoCount: photos.images.length,
      },
      current,
      max
    )
    setErrors(found)
    setUploadError(null)
    if (Object.keys(found).length > 0) return
    let idPhotoUrls: string[]
    try {
      idPhotoUrls = await uploadImages(photos.images)
    } catch {
      setUploadError('Không thể tải ảnh giấy tờ. Vui lòng thử lại.')
      return
    }
    const ok = await state.submit({
      occupants: [
        {
          fullName: fullName.trim(),
          birthYear: Number(birthYear),
          relationship: relationship.trim(),
          idPhotoUrls,
        },
      ],
      moveInDate: parseDisplayDate(moveInDate) ?? moveInDate,
      reason: reason.trim(),
      proposedSurcharge: surchargeValue,
    })
    if (ok) onDone()
  }

  return (
    <View className="gap-3">
      <TextField
        label="Họ tên người ở thêm"
        value={fullName}
        onChangeText={setFullName}
        error={errors.fullName}
      />
      <TextField
        label="Năm sinh"
        keyboardType="number-pad"
        value={birthYear}
        onChangeText={setBirthYear}
        error={errors.birthYear}
      />
      <TextField
        label="Quan hệ với người thuê"
        value={relationship}
        onChangeText={setRelationship}
        error={errors.relationship}
      />
      <MeterPhotoPicker
        label="Ảnh giấy tờ"
        images={photos.images}
        error={photos.images.length > 0 ? undefined : errors.idPhotos}
        onTake={() => void photos.takePhoto()}
        onPick={() => void photos.pickImage()}
        onRemove={photos.removeImage}
      />
      <TextField
        label="Ngày dọn vào"
        placeholder="dd/mm/yyyy"
        value={moveInDate}
        onChangeText={setMoveInDate}
        error={errors.moveInDate}
      />
      <TextField
        label="Phụ phí đề xuất (đồng/tháng)"
        keyboardType="number-pad"
        value={surcharge}
        onChangeText={setSurcharge}
        error={errors.surcharge}
      />
      <TextField
        label="Lý do"
        value={reason}
        onChangeText={setReason}
        error={errors.reason}
        multiline
      />
      <Text className="text-xs text-fg">
        Sau khi thêm: {summary.totalAfter} người ở - Tiền thuê mới{' '}
        {formatCurrency(summary.newRent)}/tháng (áp dụng từ kỳ chưa thanh toán
        đầu tiên sau ngày phụ lục có hiệu lực).
      </Text>
      {errors.limit ? (
        <Text className="text-xs text-danger">{errors.limit}</Text>
      ) : null}
      {uploadError ? (
        <Text className="text-xs text-danger">{uploadError}</Text>
      ) : null}
      <Button
        disabled={state.busy || uploading}
        loading={uploading}
        onPress={() => void submit()}
      >
        Gửi yêu cầu
      </Button>
    </View>
  )
}

/** Khách thuê gửi yêu cầu thêm một người ở và theo dõi các bước (mỗi lần một người). */
export function OccupantRequestCard({
  state,
  currentRent,
}: OccupantRequestCardProps): React.ReactElement {
  const [formOpen, setFormOpen] = useState(false)
  const { data, isLoading, error } = state
  const canRequest =
    data !== null &&
    !data.openRequest &&
    hasOccupantRoom(data.currentOccupants, data.maxOccupants)

  return (
    <Card className="gap-3">
      <Text className="text-sm font-bold text-fg">Người ở cùng</Text>
      {isLoading ? <ActivityIndicator accessibilityLabel="Đang tải" /> : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {data ? (
        <Text className="text-xs text-muted">
          Hiện có {data.currentOccupants}
          {data.maxOccupants !== null ? `/${data.maxOccupants}` : ''} người ở.
        </Text>
      ) : null}
      {data && data.requests.length === 0 && !formOpen ? (
        <Text className="text-xs text-muted">
          Chưa có yêu cầu thêm người ở nào.
        </Text>
      ) : null}
      {data?.requests.map(request => (
        <RequestRow key={request._id} request={request} state={state} />
      ))}
      {data && !canRequest && !data.openRequest ? (
        <Text className="text-xs text-muted">
          Căn hộ này cho phép tối đa {data.maxOccupants} người ở.
        </Text>
      ) : null}
      {canRequest && !formOpen ? (
        <Button variant="secondary" onPress={() => setFormOpen(true)}>
          Yêu cầu thêm người ở
        </Button>
      ) : null}
      {canRequest && formOpen ? (
        <RequestForm
          state={state}
          currentRent={currentRent}
          onDone={() => setFormOpen(false)}
        />
      ) : null}
    </Card>
  )
}
