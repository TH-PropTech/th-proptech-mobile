import React from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { Badge } from '@/shared/ui/badge'
import { MaintenanceTicket } from './types'
import { LandlordReviews } from './landlord-reviews'

export interface TabMaintenanceProps {
  role: 'tenant' | 'landlord'
  maintenanceTickets: MaintenanceTicket[]
  newTicketTitle: string
  setNewTicketTitle: (val: string) => void
  newTicketDesc: string
  setNewTicketDesc: (val: string) => void
  handleNewMaintenanceTicket: () => void
  handleApproveTicket: (id: string) => void
}

export function TabMaintenance({
  role,
  maintenanceTickets,
  newTicketTitle,
  setNewTicketTitle,
  newTicketDesc,
  setNewTicketDesc,
  handleNewMaintenanceTicket,
  handleApproveTicket,
}: TabMaintenanceProps): React.ReactElement {
  return (
    <View className="gap-4">
      {/* Tenant Incident Submission Form */}
      {role === 'tenant' && (
        <View className="bg-white border border-border rounded-2xl p-4 gap-3">
          <Text className="font-display font-bold text-xs text-fg">
            Báo cáo lỗi thiết bị căn hộ
          </Text>

          <View className="gap-3">
            <View className="gap-1">
              <Text className="font-body text-[10px] text-muted">
                Tiêu đề lỗi
              </Text>
              <TextInput
                value={newTicketTitle}
                onChangeText={setNewTicketTitle}
                placeholder="Ví dụ: Rò rỉ nước nhà vệ sinh, hỏng đèn..."
                className="border border-border rounded-xl px-3.5 py-2 text-xs text-fg bg-surface-muted/20"
              />
            </View>

            <View className="gap-1">
              <Text className="font-body text-[10px] text-muted">
                Mô tả sự cố chi tiết
              </Text>
              <TextInput
                value={newTicketDesc}
                onChangeText={setNewTicketDesc}
                placeholder="Mô tả cụ thể vị trí thiết bị và tình trạng hỏng..."
                multiline
                numberOfLines={2}
                className="border border-border rounded-xl px-3.5 py-2 text-xs text-fg bg-surface-muted/20"
              />
            </View>

            <Pressable
              onPress={handleNewMaintenanceTicket}
              className="bg-primary rounded-xl py-2.5 items-center active:opacity-90 mt-1"
            >
              <Text className="font-bold text-xs text-white">
                Gửi yêu cầu bảo trì
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Tickets List */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <Text className="font-display font-bold text-xs text-fg">
          {role === 'tenant'
            ? 'Lịch sử sự cố bảo trì'
            : 'Danh sách lỗi cần phê duyệt'}
        </Text>

        <View className="gap-3">
          {maintenanceTickets.map(t => (
            <View
              key={t.id}
              className="border border-border/60 rounded-xl p-3 gap-2 bg-surface/50"
            >
              <View className="flex-row justify-between items-center">
                <Text className="font-bold text-xs text-fg">{t.title}</Text>
                <Badge
                  variant={
                    t.status === 'completed'
                      ? 'success'
                      : t.status === 'processing'
                        ? 'primary'
                        : 'warning'
                  }
                >
                  {t.status === 'completed'
                    ? 'Đã xong'
                    : t.status === 'processing'
                      ? 'Đang sửa'
                      : 'Chờ duyệt'}
                </Badge>
              </View>

              <Text className="text-[10px] text-muted leading-4">
                {t.description}
              </Text>

              {t.cost && (
                <Text className="font-display font-bold text-[9px] text-primary">
                  Phí bảo trì: {t.cost.toLocaleString()} VND (Khấu trừ Smart
                  Contract)
                </Text>
              )}

              {/* Landlord Action Button */}
              {role === 'landlord' && t.status === 'pending' && (
                <Pressable
                  onPress={() => handleApproveTicket(t.id)}
                  className="bg-primary rounded-lg py-2 items-center active:opacity-85 mt-1"
                >
                  <Text className="font-bold text-[9px] text-white">
                    Phê duyệt & Gọi thợ sửa
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </View>

      {role === 'landlord' && <LandlordReviews />}
    </View>
  )
}
