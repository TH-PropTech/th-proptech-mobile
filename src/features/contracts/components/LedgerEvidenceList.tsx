import { Text, View } from 'react-native'
import type { LedgerEvidenceEntry } from './ledger-evidence-state'
import {
  ledgerEventLabel,
  ledgerNetworkLabel,
  ledgerStatusLabel,
} from './ledger-evidence-state'

export interface LedgerEvidenceListProps {
  networkMode: 'simulation' | 'fabric'
  entries: LedgerEvidenceEntry[]
}

export function LedgerEvidenceList({
  networkMode,
  entries,
}: LedgerEvidenceListProps): React.ReactElement {
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Xác nhận lưu trữ</Text>
        <Text className="rounded-full bg-surface-muted px-2 py-1 text-[10px] font-bold text-muted">
          {ledgerNetworkLabel(networkMode)}
        </Text>
      </View>
      {entries.length === 0 ? (
        <Text className="text-xs text-muted">Chưa có sự kiện ghi nhận.</Text>
      ) : null}
      {entries.map(entry => (
        <View
          key={entry.id}
          className="gap-1 rounded-xl border border-border p-3"
        >
          <Text className="text-xs font-bold text-fg">
            {ledgerEventLabel(entry.event)}
          </Text>
          <Text className="text-[10px] text-muted">
            Trạng thái: {ledgerStatusLabel(entry.status)}
          </Text>
        </View>
      ))}
    </View>
  )
}
