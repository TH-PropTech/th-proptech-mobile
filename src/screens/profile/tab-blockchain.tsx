import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { BlockchainLog } from './types'
import { DEMO_MODE_LABEL } from '@/shared/ui/demo-mode-label'

export interface TabBlockchainProps {
  blockchainLogs: BlockchainLog[]
  expandedLogId: string | null
  onToggleExpand: (id: string) => void
}

export function TabBlockchain({
  blockchainLogs,
  expandedLogId,
  onToggleExpand,
}: TabBlockchainProps): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-2xl p-4 gap-4">
      <View className="gap-1">
        <Text className="self-start rounded-full bg-warning-soft px-2 py-1 text-[10px] font-bold text-warning">
          {DEMO_MODE_LABEL}
        </Text>
        <Text className="font-display font-bold text-xs text-fg">
          Nhật ký giao dịch
        </Text>
        <Text className="text-[10px] text-muted leading-4">
          Tất cả hoạt động quan trọng trong hợp đồng thuê nhà đều được ghi nhận
          và bảo vệ an toàn, không thể sửa đổi hay giả mạo.
        </Text>
      </View>

      <View className="pl-4 border-l-2 border-border/60 gap-4">
        {blockchainLogs.map(log => {
          const eventConfig: Record<
            string,
            {
              label: string
              icon: keyof typeof Ionicons.glyphMap
              details: { field: string; value: string }[]
            }
          > = {
            LEASE_DEPLOYED: {
              label: 'Khởi tạo hợp đồng thuê nhà',
              icon: 'document-text',
              details: [
                { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                {
                  field: 'Bất động sản',
                  value: 'Vinhomes Central Park - Căn hộ #102, 75m²',
                },
                {
                  field: 'Bên cho thuê',
                  value: 'Lê Hoàng Minh (CCCD: 012093005678)',
                },
                {
                  field: 'Bên thuê',
                  value: 'Nguyễn Văn A (CCCD: 038096001234)',
                },
                {
                  field: 'Thời hạn',
                  value: '12 tháng (10/06/2026 → 10/06/2027)',
                },
                { field: 'Giá thuê', value: '18.000.000 VNĐ/tháng' },
                { field: 'Tiền cọc', value: '18.000.000 VNĐ' },
              ],
            },
            TENANT_KYC_VERIFIED: {
              label: 'Xác minh danh tính khách thuê',
              icon: 'person-circle',
              details: [
                { field: 'Họ và tên', value: 'NGUYỄN VĂN A' },
                { field: 'Số CCCD', value: '038096001234' },
                { field: 'Ngày sinh', value: '15/08/1996' },
                {
                  field: 'Xác minh',
                  value: 'OCR CCCD + eKYC khuôn mặt',
                },
                {
                  field: 'Chứng chỉ',
                  value: 'org1.tenant.nguyen_van_a (X.509)',
                },
              ],
            },
            LANDLORD_KYC_VERIFIED: {
              label: 'Xác minh danh tính chủ nhà',
              icon: 'person-circle',
              details: [
                { field: 'Họ và tên', value: 'LÊ HOÀNG MINH' },
                { field: 'Số CCCD', value: '012093005678' },
                { field: 'Ngày sinh', value: '20/12/1985' },
                {
                  field: 'Xác minh',
                  value: 'OCR CCCD + eKYC khuôn mặt',
                },
                {
                  field: 'Chứng chỉ',
                  value: 'org1.landlord.le_hoang_minh (X.509)',
                },
              ],
            },
            DEPOSIT_CONFIRMED: {
              label: 'Thanh toán tiền đặt cọc thành công',
              icon: 'cash',
              details: [
                { field: 'Số tiền', value: '18.000.000 VNĐ' },
                {
                  field: 'Người chuyển',
                  value: 'Nguyễn Văn A (Techcombank)',
                },
                {
                  field: 'Ngân hàng giữ',
                  value: 'Techcombank - TK ký quỹ trung gian',
                },
                {
                  field: 'Trạng thái',
                  value: 'Đã khóa bảo chứng an toàn',
                },
              ],
            },
            TENANT_SIGNED: {
              label: 'Khách thuê ký hợp đồng',
              icon: 'create',
              details: [
                { field: 'Người ký', value: 'Nguyễn Văn A' },
                { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                {
                  field: 'Ký số bằng',
                  value: 'Fabric CA X.509 (ECDSA P-256)',
                },
              ],
            },
            LANDLORD_SIGNED: {
              label: 'Chủ nhà ký duyệt hợp đồng',
              icon: 'create',
              details: [
                { field: 'Người ký', value: 'Lê Hoàng Minh' },
                { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                {
                  field: 'Ký số bằng',
                  value: 'Fabric CA X.509 (ECDSA P-256)',
                },
              ],
            },
            RENT_PAID_CONFIRMED: {
              label: 'Thanh toán tiền thuê hàng tháng',
              icon: 'card',
              details: [
                { field: 'Kỳ', value: 'Tháng 06/2026' },
                { field: 'Số tiền', value: '18.000.000 VNĐ' },
                {
                  field: 'Chuyển từ',
                  value: 'Nguyễn Văn A (Techcombank)',
                },
                { field: 'Nhận vào', value: 'Lê Hoàng Minh (TPBank)' },
              ],
            },
            HANDOVER_SIGNED: {
              label: 'Ký biên bản bàn giao căn hộ',
              icon: 'key',
              details: [
                {
                  field: 'Phòng khách',
                  value: '✓ Sofa, điều hòa — Tốt',
                },
                { field: 'Phòng ngủ', value: '✓ Giường, tủ — Tốt' },
                { field: 'Nhà bếp', value: '✓ Bếp từ, tủ lạnh — Tốt' },
                {
                  field: 'Nhà tắm',
                  value: '✓ Vòi sen, bình nóng lạnh — Tốt',
                },
              ],
            },
            LEASE_TERMINATED: {
              label: 'Thanh lý hợp đồng & hoàn cọc',
              icon: 'checkmark-done-circle',
              details: [
                { field: 'Lý do', value: 'Hết hạn hợp đồng 12 tháng' },
                { field: 'Tiền cọc', value: '18.000.000 VNĐ' },
                { field: 'Khấu trừ', value: '0 VNĐ' },
                {
                  field: 'Hoàn trả về',
                  value: 'Techcombank - 19023456789012',
                },
              ],
            },
            MAINTENANCE_APPROVED_BY_LANDLORD: {
              label: 'Phê duyệt yêu cầu bảo trì',
              icon: 'build',
              details: [
                { field: 'Sự cố', value: 'Hỏng vòi nước nhà tắm' },
                { field: 'Chi phí', value: '250.000 VNĐ' },
                {
                  field: 'Phê duyệt',
                  value: 'Lê Hoàng Minh (Chủ nhà)',
                },
              ],
            },
          }
          const cfg = eventConfig[log.event] ?? {
            label: log.event,
            icon: 'document' as keyof typeof Ionicons.glyphMap,
            details: [],
          }
          const shortHash = `${log.hash.substring(0, 10)}…${log.hash.substring(log.hash.length - 6)}`
          const isExpanded = expandedLogId === log.id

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
                <Text className="text-[8px] text-muted">{log.timestamp}</Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text
                  className="font-mono text-[8px] text-primary"
                  numberOfLines={1}
                >
                  Mã xác nhận: {shortHash}
                </Text>
                <View className="bg-success-soft border border-success/20 px-1.5 py-0.5 rounded flex-row items-center gap-0.5">
                  <Ionicons name="checkmark-circle" size={8} color="#6B8E4E" />
                  <Text className="text-[7px] font-bold text-success">
                    Đã xác nhận
                  </Text>
                </View>
              </View>

              {/* Nút xem chi tiết */}
              {cfg.details.length > 0 && (
                <>
                  <Pressable
                    onPress={() => onToggleExpand(log.id)}
                    className="flex-row items-center gap-1 pt-0.5"
                  >
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={12}
                      color="#C65A3A"
                    />
                    <Text className="text-[10px] font-semibold text-primary">
                      {isExpanded ? 'Ẩn chi tiết' : 'Xem chi tiết biên bản'}
                    </Text>
                  </Pressable>

                  {isExpanded && (
                    <View className="bg-surface-muted/30 border border-border/50 rounded-xl p-3 gap-1.5 mt-0.5">
                      <View className="flex-row items-center gap-1 pb-1.5 border-b border-border/40">
                        <Ionicons
                          name="document-text"
                          size={10}
                          color="#C65A3A"
                        />
                        <Text className="text-[9px] font-bold text-fg uppercase tracking-wide">
                          Nội dung biên bản đã ghi nhận
                        </Text>
                      </View>
                      {cfg.details.map((d, i) => (
                        <View
                          key={i}
                          className="flex-row gap-2 py-0.5 border-b border-border/20 last:border-0"
                        >
                          <Text className="text-[9px] text-muted font-medium w-[90px]">
                            {d.field}:
                          </Text>
                          <Text className="text-[9px] text-fg font-semibold flex-1">
                            {d.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}
            </View>
          )
        })}
      </View>
    </View>
  )
}
