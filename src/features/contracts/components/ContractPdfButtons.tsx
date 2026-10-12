import React, { useState } from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Sharing from 'expo-sharing'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { downloadContractPdf } from '../api/contract-pdf-api'
import type { ContractPdfVariant } from '../lib/contract-pdf'

/** Tải và chia sẻ PDF hợp đồng thật: bản gốc luôn có khi đã khóa, bản đã ký khi có ít nhất một bên đã ký. */
export function ContractPdfButtons({
  contractId,
  canDownload,
  hasSignature,
}: {
  contractId: string
  canDownload: boolean
  hasSignature: boolean
}): React.ReactElement | null {
  const [busy, setBusy] = useState<ContractPdfVariant | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  if (!canDownload) return null

  const handlePress = async (variant: ContractPdfVariant): Promise<void> => {
    if (busy) return
    setBusy(variant)
    setError(null)
    setSaved(null)
    try {
      const file = await downloadContractPdf(contractId, variant)
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle:
            variant === 'signed'
              ? 'Lưu hoặc chia sẻ bản hợp đồng đã ký'
              : 'Lưu hoặc chia sẻ bản hợp đồng',
        })
      }
      setSaved(file.filename)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể tải bản PDF hợp đồng. Hãy thử lại sau.'
      )
    } finally {
      setBusy(null)
    }
  }

  const icon = (
    <Ionicons name="download-outline" size={16} color={themeColors.fg} />
  )

  return (
    <View className="gap-2">
      <Button
        variant="secondary"
        loading={busy === 'canonical'}
        disabled={busy !== null}
        onPress={() => void handlePress('canonical')}
        icon={icon}
        accessibilityLabel="Tải hợp đồng PDF bản gốc"
      >
        {busy === 'canonical' ? 'Đang tải…' : 'Tải hợp đồng PDF (bản gốc)'}
      </Button>
      {hasSignature ? (
        <Button
          variant="secondary"
          loading={busy === 'signed'}
          disabled={busy !== null}
          onPress={() => void handlePress('signed')}
          icon={icon}
          accessibilityLabel="Tải hợp đồng PDF bản đã ký"
        >
          {busy === 'signed' ? 'Đang tải…' : 'Tải bản đã ký'}
        </Button>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
      {saved ? (
        <Text className="text-xs text-success">Đã tải {saved}</Text>
      ) : null}
    </View>
  )
}
