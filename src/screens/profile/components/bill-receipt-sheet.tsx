import React from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import type { RentalBill } from '../types'

interface BillReceiptSheetProps {
  bill: RentalBill | null
  onClose: () => void
}

function CodeBlock({
  label,
  value,
}: {
  label: string
  value: string
}): React.ReactElement {
  return (
    <View className="gap-1.5">
      <Text className="text-[11px] font-semibold uppercase text-muted">
        {label}
      </Text>
      <View className="rounded-xl border border-border bg-surface-muted/40 p-3">
        <Text selectable className="font-mono text-xs text-fg">
          {value}
        </Text>
      </View>
    </View>
  )
}

/** Biên nhận của hóa đơn đã thanh toán; nhấn giữ mã để sao chép. */
export function BillReceiptSheet({
  bill,
  onClose,
}: BillReceiptSheetProps): React.ReactElement {
  return (
    <Modal
      visible={bill !== null}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="rounded-t-3xl bg-surface p-5 gap-4">
          {bill ? (
            <>
              <View className="gap-1">
                <Text className="font-display text-lg font-bold text-fg">
                  Biên nhận thanh toán
                </Text>
                <Text className="text-xs text-muted">
                  {bill.title} • {bill.amount.toLocaleString('vi-VN')} VND
                </Text>
              </View>
              {bill.txHash ? (
                <CodeBlock label="Mã xác thực giao dịch" value={bill.txHash} />
              ) : null}
              {bill.contractCode ? (
                <CodeBlock label="Mã hợp đồng" value={bill.contractCode} />
              ) : null}
              <Text className="text-[11px] text-muted">
                Nhấn giữ vào mã để sao chép.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                className="min-h-[44px] items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted"
              >
                <Text className="font-display text-xs text-fg">Đóng</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  )
}
