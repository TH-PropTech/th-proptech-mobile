import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import {
  lockMobileContractContent,
  renderAndLockMobileContractArtifact,
  type MobileContractView,
} from '../api/contracts-api'
import { getLockCardState } from './contract-lock-state'

interface ContractLockCardProps {
  contractId: string
  view: MobileContractView
  /** Gọi sau khi khóa xong để màn hình nạp lại hợp đồng. */
  onLocked: () => void
}

/** Bước "Khóa nội dung & tạo bản PDF" giống web: khóa nội dung rồi dựng PDF chuẩn để mở phiên ký. */
export function ContractLockCard({
  contractId,
  view,
  onLocked,
}: ContractLockCardProps): React.ReactElement {
  const [locking, setLocking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const state = getLockCardState(view)

  const lock = async (): Promise<void> => {
    setLocking(true)
    setError(null)
    try {
      if (view.actions.canLockContent === true) {
        await lockMobileContractContent(contractId, view.document.revision)
      }
      // Khóa nội dung xong phải có ngay bản PDF chuẩn thì SmartCA mới mở phiên ký.
      await renderAndLockMobileContractArtifact(contractId)
      onLocked()
    } catch (lockError) {
      setError(
        lockError instanceof Error
          ? lockError.message
          : 'Không thể khóa nội dung hợp đồng.'
      )
    } finally {
      setLocking(false)
    }
  }

  return (
    <Card className="gap-2">
      <View className="flex-row items-center gap-2">
        <Ionicons
          name="lock-closed-outline"
          size={18}
          color={themeColors.primary}
        />
        <Text className="text-sm font-bold text-fg">Bản PDF hợp đồng</Text>
      </View>
      <Text className="text-xs leading-5 text-muted">{state.description}</Text>
      {state.canLock ? (
        <Button
          loading={locking}
          disabled={locking}
          onPress={() => void lock()}
          accessibilityLabel="Khóa nội dung và tạo bản PDF"
        >
          {locking ? 'Đang khóa và tạo PDF...' : 'Khóa nội dung & tạo bản PDF'}
        </Button>
      ) : (
        <View className="flex-row items-center gap-1.5">
          <Ionicons
            name={state.ready ? 'checkmark-circle' : 'time-outline'}
            size={16}
            color={state.ready ? themeColors.success : themeColors.muted}
          />
          <Text
            className={
              state.ready
                ? 'flex-1 text-xs font-semibold text-success'
                : 'flex-1 text-xs font-semibold text-muted'
            }
          >
            {state.statusText}
          </Text>
        </View>
      )}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
    </Card>
  )
}
