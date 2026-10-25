import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { Property } from './types'
import { LandlordKpis } from './landlord-kpis'
import { LandlordAlerts } from './landlord-alerts'
import { LandlordTenantInfo } from './landlord-tenant-info'
import { LandlordContractSummary } from './landlord-contract-summary'
import { LandlordAppointments } from './landlord-appointments'

export interface TabProgressProps {
  role: 'tenant' | 'landlord'
  isKycVerified: boolean
  cccdUploaded: boolean
  depositPaid: boolean
  contractSigned: boolean
  firstMonthPaid: boolean
  handoverSigned: boolean
  leaseTerminated: boolean
  activeProperty: Property
  activePropertyId: string
  progressPercent: number
  handleKycUpload: () => void
  handleVerifyKyc: () => void
  handlePayDeposit: () => void
  handleOpenContractModal: () => void
  handlePayRent: () => void
  handleViewSignedContract: () => void
  handleTerminateLease: () => void
  setShowHandoverModal: (show: boolean) => void
  setShowHandoverArchiveModal: (show: boolean) => void
}

export function TabProgress({
  role,
  isKycVerified,
  cccdUploaded,
  depositPaid,
  contractSigned,
  firstMonthPaid,
  handoverSigned,
  leaseTerminated,
  activeProperty,
  activePropertyId,
  progressPercent,
  handleKycUpload,
  handleVerifyKyc,
  handlePayDeposit,
  handleOpenContractModal,
  handlePayRent,
  handleViewSignedContract,
  handleTerminateLease,
  setShowHandoverModal,
  setShowHandoverArchiveModal,
}: TabProgressProps): React.ReactElement {
  return (
    <View className="gap-4">
      {/* KYC Upload Action Box (Must complete KYC first) */}
      {!isKycVerified && (
        <View className="bg-white border border-border rounded-2xl p-4 gap-3 text-left">
          <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
            <Ionicons name="shield-checkmark" size={16} color="#C65A3A" />
            <Text className="font-display text-xs font-bold text-fg">
              Yêu cầu xác minh danh tính (KYC)
            </Text>
          </View>
          <Text className="text-[10px] text-muted leading-4">
            Bạn cần chụp ảnh hai mặt Căn cước công dân (CCCD) để kích hoạt chữ
            ký số và ký kết hợp đồng điện tử.
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={handleKycUpload}
              className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                cccdUploaded
                  ? 'bg-success-soft/20 border-success/30'
                  : 'bg-surface-muted/20 border-border'
              }`}
            >
              <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
              <Text className="text-[9px] font-bold text-fg">
                {cccdUploaded ? 'Đã tải lên mặt trước' : 'Tải lên mặt trước'}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleKycUpload}
              className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                cccdUploaded
                  ? 'bg-success-soft/20 border-success/30'
                  : 'bg-surface-muted/20 border-border'
              }`}
            >
              <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
              <Text className="text-[9px] font-bold text-fg">
                {cccdUploaded ? 'Đã tải lên mặt sau' : 'Tải lên mặt sau'}
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={handleVerifyKyc}
            disabled={!cccdUploaded}
            className={`rounded-xl py-2 items-center active:opacity-90 mt-1 ${
              cccdUploaded
                ? 'bg-primary'
                : 'bg-surface-muted border border-border'
            }`}
          >
            <Text
              className={`font-bold text-xs ${cccdUploaded ? 'text-white' : 'text-muted'}`}
            >
              Gửi yêu cầu xác minh
            </Text>
          </Pressable>
        </View>
      )}

      {/* Stepper Card */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-4">
        <View className="flex-row justify-between items-center">
          <Text className="font-display text-xs font-bold text-fg">
            {role === 'tenant'
              ? 'Vinhomes Central Park #102'
              : activeProperty.name}
          </Text>
          <Badge variant="primary">
            Hợp đồng:{' '}
            {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
          </Badge>
        </View>

        {/* Progress bar */}
        <View className="gap-1.5">
          <View className="flex-row justify-between text-[10px] text-muted">
            <Text className="font-bold uppercase">Tiến độ tiến trình</Text>
            <Text className="font-mono font-bold text-primary">
              {progressPercent}%
            </Text>
          </View>
          <View className="h-2 w-full bg-surface-muted rounded-full overflow-hidden border border-border/20">
            <View
              className="h-full bg-primary rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </View>
        </View>

        {/* Stepper Actions Alert Box */}
        {!isKycVerified ? (
          <View className="bg-warning-soft border border-warning/20 rounded-xl p-3 flex-row items-center gap-2 text-left">
            <Ionicons
              name="alert-circle"
              size={16}
              color="#D08770"
              className="shrink-0"
            />
            <Text className="text-[10px] text-muted leading-4 flex-1">
              Vui lòng hoàn thành xác minh danh tính KYC ở thẻ phía trên để tiếp
              tục bước ký hợp đồng và nộp cọc.
            </Text>
          </View>
        ) : (
          !contractSigned && (
            <View className="bg-accent-soft border border-accent/20 rounded-xl p-3 flex-row justify-between items-center">
              <View className="flex-1 pr-3">
                <Text className="font-semibold text-xs text-fg">
                  Ký kết hợp đồng thông minh
                </Text>
                <Text className="text-[10px] text-muted mt-0.5">
                  {role === 'tenant'
                    ? 'Vui lòng kiểm tra điều khoản và ký hợp đồng số trước khi nộp cọc.'
                    : 'Vui lòng ký số duyệt hợp đồng cho thuê. Khách nộp cọc sau khi hai bên đã ký.'}
                </Text>
              </View>
              <Pressable
                onPress={handleOpenContractModal}
                className="bg-primary px-3 py-2 rounded-lg"
              >
                <Text className="font-bold text-[10px] text-white">
                  Đọc & Ký
                </Text>
              </Pressable>
            </View>
          )
        )}

        {contractSigned && !depositPaid && (
          <View className="bg-warning-soft border border-warning/20 rounded-xl p-3 flex-row justify-between items-center">
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-xs text-warning">
                Đặt cọc giữ chỗ căn hộ
              </Text>
              <Text className="text-[10px] text-muted mt-0.5">
                {role === 'tenant'
                  ? 'Hợp đồng đã ký xong. Vui lòng thanh toán cọc ký quỹ để kích hoạt hợp đồng.'
                  : 'Hợp đồng đã ký. Đang chờ khách thuê nộp tiền cọc ký quỹ.'}
              </Text>
            </View>
            {role === 'tenant' ? (
              <Pressable
                onPress={handlePayDeposit}
                className="bg-warning px-3 py-2 rounded-lg"
              >
                <Text className="font-bold text-[10px] text-white">
                  Nộp cọc 18M
                </Text>
              </Pressable>
            ) : (
              <Text className="font-bold text-[10px] text-muted">
                Chờ khách...
              </Text>
            )}
          </View>
        )}

        {contractSigned && depositPaid && !firstMonthPaid && (
          <View className="bg-success-soft border border-success/20 rounded-xl p-3 flex-row justify-between items-center">
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-xs text-success">
                Thanh toán tháng tiền đầu tiên
              </Text>
              <Text className="text-[10px] text-muted mt-0.5">
                {role === 'tenant'
                  ? 'Đã ký và nộp cọc. Vui lòng đóng tiền thuê tháng đầu để bàn giao phòng.'
                  : 'Đang đợi khách thuê chuyển tiền nhà tháng đầu để bàn giao khóa phòng.'}
              </Text>
            </View>
            {role === 'tenant' ? (
              <Pressable
                onPress={handlePayRent}
                className="bg-success px-3 py-2 rounded-lg"
              >
                <Text className="font-bold text-[10px] text-white">
                  Đóng tiền nhà
                </Text>
              </Pressable>
            ) : (
              <Text className="font-bold text-[10px] text-muted">
                Chờ đóng...
              </Text>
            )}
          </View>
        )}

        {firstMonthPaid && !handoverSigned && (
          <View className="bg-primary-soft border border-primary/20 rounded-xl p-3 flex-row justify-between items-center">
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-xs text-primary">
                Biên bản nghiệm thu bàn giao
              </Text>
              <Text className="text-[10px] text-muted mt-0.5">
                Cùng kiểm tra trang thiết bị và ký biên bản giao nhận phòng.
              </Text>
            </View>
            <Pressable
              onPress={() => setShowHandoverModal(true)}
              className="bg-primary px-3 py-2 rounded-lg"
            >
              <Text className="font-bold text-[10px] text-white">
                Nghiệm thu
              </Text>
            </Pressable>
          </View>
        )}

        {handoverSigned && !leaseTerminated && (
          <View className="bg-success-soft border border-success/20 rounded-xl p-3 gap-2.5">
            <View className="flex-row justify-between items-center">
              <Text className="font-semibold text-xs text-success">
                Hợp đồng đang hoạt động
              </Text>
              <Badge variant="success">Active</Badge>
            </View>
            <Text className="text-[10px] text-muted leading-4">
              Bạn đang sở hữu quyền truy cập căn hộ. Mọi giao dịch được ghi lại
              vĩnh viễn trên blockchain.
            </Text>
            <View className="gap-2">
              <Pressable
                onPress={handleViewSignedContract}
                className="bg-primary-soft border border-primary/20 px-3 py-2 rounded-lg items-center flex-row justify-center gap-1"
              >
                <Ionicons name="document-text" size={11} color="#C65A3A" />
                <Text className="font-bold text-[10px] text-primary">
                  Xem hợp đồng đã ký
                </Text>
              </Pressable>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => setShowHandoverArchiveModal(true)}
                  className="bg-surface border border-border px-3 py-2 rounded-lg flex-1 items-center justify-center"
                >
                  <Text className="font-bold text-[10px] text-fg">
                    Biên bản đã ký
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleTerminateLease}
                  className="bg-danger px-3 py-2 rounded-lg flex-1 items-center justify-center"
                >
                  <Text className="font-bold text-[10px] text-white">
                    Yêu cầu thanh lý
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {leaseTerminated && (
          <View className="bg-success-soft border border-success/20 rounded-xl p-3 flex-row items-start gap-2.5">
            <Ionicons name="checkmark-circle" size={16} color="#6B8E4E" />
            <View className="flex-1">
              <Text className="font-semibold text-xs text-success">
                Hợp đồng đã thanh lý
              </Text>
              <Text className="text-[10px] text-muted mt-0.5 leading-4">
                Tiền đặt cọc ký quỹ giữ tại ngân hàng Techcombank đã được giải
                tỏa hoàn trả tự động an toàn về tài khoản của bạn.
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Progress Steps Timeline */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-4">
        <Text className="font-display font-bold text-xs text-fg">
          Hành trình hợp đồng
        </Text>

        <View className="pl-4 border-l-2 border-border/60 gap-6">
          {/* Step 1 */}
          <View className="relative pl-6">
            <View className="absolute -left-[30px] top-0 h-6 w-6 rounded-full bg-success items-center justify-center">
              <Ionicons name="checkmark" size={12} color="#FFFDF9" />
            </View>
            <Text className="font-semibold text-xs text-fg">
              Đặt lịch xem nhà
            </Text>
            <Text className="text-[10px] text-muted mt-0.5">
              Xác nhận ngày 09/06/2026 14:00
            </Text>
          </View>

          {/* Step 2 */}
          <View className="relative pl-6">
            <View
              className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                contractSigned ? 'bg-success' : 'bg-primary'
              }`}
            >
              {contractSigned ? (
                <Ionicons name="checkmark" size={12} color="#FFFDF9" />
              ) : (
                <Text className="font-bold text-[10px] text-white">2</Text>
              )}
            </View>
            <Text className="font-semibold text-xs text-fg">
              Chữ ký số hợp đồng
            </Text>
            <Text className="text-[10px] text-muted mt-0.5">
              {contractSigned
                ? 'Hợp đồng đã được ký số'
                : 'Chờ xác thực ký số điện tử trên VNPT SmartCA'}
            </Text>
          </View>

          {/* Step 3 */}
          <View className="relative pl-6">
            <View
              className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                depositPaid
                  ? 'bg-success'
                  : contractSigned
                    ? 'bg-primary'
                    : 'bg-surface-muted border border-border'
              }`}
            >
              {depositPaid ? (
                <Ionicons name="checkmark" size={12} color="#FFFDF9" />
              ) : (
                <Text
                  className={`font-bold text-[10px] ${contractSigned ? 'text-white' : 'text-muted'}`}
                >
                  3
                </Text>
              )}
            </View>
            <Text className="font-semibold text-xs text-fg">
              Thanh toán cọc ký quỹ
            </Text>
            <Text className="text-[10px] text-muted mt-0.5">
              {depositPaid
                ? 'Đã chuyển tiền cọc ký quỹ'
                : 'Nộp cọc sau khi hai bên đã ký hợp đồng'}
            </Text>
          </View>

          {/* Step 4 */}
          <View className="relative pl-6">
            <View
              className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                handoverSigned
                  ? 'bg-success'
                  : firstMonthPaid
                    ? 'bg-primary'
                    : 'bg-surface-muted border border-border'
              }`}
            >
              {handoverSigned ? (
                <Ionicons name="checkmark" size={12} color="#FFFDF9" />
              ) : (
                <Text
                  className={`font-bold text-[10px] ${firstMonthPaid ? 'text-white' : 'text-muted'}`}
                >
                  4
                </Text>
              )}
            </View>
            <Text className="font-semibold text-xs text-fg">
              Bàn giao & Nghiệm thu phòng
            </Text>
            <Text className="text-[10px] text-muted mt-0.5">
              {handoverSigned
                ? 'Đã giao chìa khóa phòng và ký số biên bản'
                : 'Nghiệm thu thiết bị và ký số biên bản bàn giao'}
            </Text>
          </View>
        </View>
      </View>

      {role === 'landlord' && (
        <>
          <LandlordKpis />
          <LandlordAlerts />
          <LandlordTenantInfo propertyId={activePropertyId} />
          <LandlordContractSummary />
          <LandlordAppointments />
        </>
      )}
    </View>
  )
}
