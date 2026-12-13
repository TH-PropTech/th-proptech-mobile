import { useCallback, useState } from 'react'
import { Alert } from 'react-native'
import { respondRentalApplicationMobile } from '@/features/rental-application/api/rental-application-api'

export interface UseRespondApplicationOptions {
  onSuccess?: () => Promise<void> | void
}

export interface UseRespondApplicationResult {
  savingAppId: string | null
  respond: (
    applicationId: string,
    status: 'accepted' | 'rejected',
    rawReason: string
  ) => void
}

export function useRespondApplication(
  options?: UseRespondApplicationOptions
): UseRespondApplicationResult {
  const [savingAppId, setSavingAppId] = useState<string | null>(null)
  const onSuccess = options?.onSuccess

  const respond = useCallback(
    (
      applicationId: string,
      status: 'accepted' | 'rejected',
      rawReason: string
    ): void => {
      const reason = rawReason.trim()
      if (!reason) {
        Alert.alert('Lưu ý', 'Vui lòng nhập lý do trước khi xác nhận.')
        return
      }

      const title =
        status === 'accepted' ? 'Xác nhận chấp nhận' : 'Xác nhận từ chối'
      const message =
        status === 'accepted'
          ? 'Bạn có chắc chắn muốn chấp nhận hồ sơ thuê này?'
          : 'Bạn có chắc chắn muốn từ chối hồ sơ thuê này?'

      Alert.alert(title, message, [
        { text: 'Hủy', style: 'cancel' },
        {
          text: status === 'accepted' ? 'Chấp nhận' : 'Từ chối',
          style: status === 'rejected' ? 'destructive' : 'default',
          onPress: () => {
            void (async (): Promise<void> => {
              setSavingAppId(applicationId)
              try {
                await respondRentalApplicationMobile(
                  applicationId,
                  status,
                  reason
                )
                await onSuccess?.()
              } catch (err) {
                Alert.alert(
                  'Không thể cập nhật',
                  err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
                )
              } finally {
                setSavingAppId(null)
              }
            })()
          },
        },
      ])
    },
    [onSuccess]
  )

  return { savingAppId, respond }
}
