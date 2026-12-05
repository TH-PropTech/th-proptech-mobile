import React, { useState } from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Sharing from 'expo-sharing'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { downloadEvidencePackage } from '../api/evidence-package-api'

export function EvidencePackageButton({
  contractId,
  disabled = false,
}: {
  contractId: string
  disabled?: boolean
}): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const handlePress = async (): Promise<void> => {
    if (busy || disabled) return
    setBusy(true)
    setError(null)
    setSaved(null)
    try {
      const file = await downloadEvidencePackage(contractId)
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/zip',
          dialogTitle: 'Lưu hoặc chia sẻ gói bằng chứng',
        })
      }
      setSaved(file.filename)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể tải gói bằng chứng. Hãy thử lại sau.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <Button
        variant="secondary"
        loading={busy}
        disabled={disabled}
        onPress={() => void handlePress()}
        icon={
          <Ionicons name="download-outline" size={16} color={themeColors.fg} />
        }
      >
        {busy ? 'Đang tạo gói bằng chứng…' : 'Tải gói bằng chứng'}
      </Button>
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
      {saved ? (
        <Text className="text-xs text-success">Đã tạo {saved}</Text>
      ) : null}
    </View>
  )
}
