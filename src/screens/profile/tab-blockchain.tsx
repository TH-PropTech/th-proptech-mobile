import React from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { BlockchainLog } from './types'
import { TechnicalDetails } from './components/technical-details'
import { formatDate } from '@/shared/lib/format'

export interface TabBlockchainProps {
  blockchainLogs: BlockchainLog[]
  expandedLogId: string | null
  onToggleExpand: (id: string) => void
}

const EVENT_CONFIG: Record<
  string,
  {
    label: string
    icon: keyof typeof Ionicons.glyphMap
  }
> = {
  LEASE_DEPLOYED: {
    label: 'Khởi tạo hợp đồng thuê nhà',
    icon: 'document-text',
  },
  TENANT_KYC_VERIFIED: {
    label: 'Xác minh danh tính khách thuê',
    icon: 'person-circle',
  },
  LANDLORD_KYC_VERIFIED: {
    label: 'Xác minh danh tính chủ nhà',
    icon: 'person-circle',
  },
  DEPOSIT_CONFIRMED: {
    label: 'Thanh toán tiền đặt cọc thành công',
    icon: 'cash',
  },
  TENANT_SIGNED: {
    label: 'Khách thuê ký hợp đồng',
    icon: 'create',
  },
  LANDLORD_SIGNED: {
    label: 'Chủ nhà ký duyệt hợp đồng',
    icon: 'create',
  },
  RENT_PAID_CONFIRMED: {
    label: 'Thanh toán tiền thuê hàng tháng',
    icon: 'card',
  },
  HANDOVER_SIGNED: {
    label: 'Ký biên bản bàn giao căn hộ',
    icon: 'key',
  },
  LEASE_TERMINATED: {
    label: 'Thanh lý hợp đồng & hoàn cọc',
    icon: 'checkmark-done-circle',
  },
  MAINTENANCE_APPROVED_BY_LANDLORD: {
    label: 'Phê duyệt yêu cầu bảo trì',
    icon: 'build',
  },
}

export function TabBlockchain({
  blockchainLogs,
  expandedLogId: _expandedLogId,
  onToggleExpand: _onToggleExpand,
}: TabBlockchainProps): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-2xl p-4 gap-4">
      <View className="gap-1">
        <Text className="font-display font-bold text-xs text-fg">
          Nhật ký giao dịch
        </Text>
        <Text className="text-[10px] text-muted leading-4">
          Tất cả hoạt động quan trọng trong hợp đồng thuê nhà đều được ghi nhận
          và bảo vệ an toàn, không thể sửa đổi hay giả mạo.
        </Text>
      </View>

      {blockchainLogs.length === 0 ? (
        <View className="py-8 border border-dashed border-border rounded-xl items-center justify-center gap-2 bg-surface-muted/10 p-4">
          <Ionicons name="document-text-outline" size={28} color="#A49389" />
          <Text className="font-semibold text-xs text-fg">
            Chưa có nhật ký giao dịch
          </Text>
          <Text className="text-[10px] text-muted text-center max-w-xs">
            Các mốc giao dịch (đặt cọc, ký hợp đồng, thanh toán, bàn giao) sẽ tự
            động được lưu vết chống sửa đổi tại đây.
          </Text>
        </View>
      ) : (
        <View className="pl-4 border-l-2 border-border/60 gap-4">
          {blockchainLogs.map(log => {
            const cfg = EVENT_CONFIG[log.event] ?? {
              label: log.event,
              icon: 'document' as keyof typeof Ionicons.glyphMap,
            }

            return (
              <View key={log.id} className="relative gap-1.5 pb-1">
                <View className="absolute -left-[23px] top-1.5 h-2 w-2 rounded-full bg-success" />
                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                    <View className="h-5 w-5 rounded bg-primary-soft items-center justify-center">
                      <Ionicons name={cfg.icon} size={11} color="#C65A3A" />
                    </View>
                    <Text
                      className="font-bold text-[10px] text-fg flex-1"
                      numberOfLines={1}
                    >
                      {cfg.label}
                    </Text>
                  </View>
                  <Text className="text-[8px] text-muted">
                    {formatDate(log.timestamp)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <TechnicalDetails
                    label="Mã xác thực nội dung"
                    value={log.hash}
                  />
                  <View className="bg-success-soft border border-success/20 px-1.5 py-0.5 rounded flex-row items-center gap-0.5">
                    <Ionicons
                      name="checkmark-circle"
                      size={8}
                      color="#6B8E4E"
                    />
                    <Text className="text-[7px] font-bold text-success">
                      Đã xác nhận
                    </Text>
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
