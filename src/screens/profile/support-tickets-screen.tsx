import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  getMySupportTicketsMobile,
  type MobileSupportTicket,
} from '../../features/support-tickets/api/support-ticket-api'
import { SupportTicketCard } from '../../features/support-tickets/components/SupportTicketCard'
import { useApp } from '@/hooks/use-app'
import { CreateSupportTicketModal } from '@/features/support-tickets/components/CreateSupportTicketModal'
import { TicketConversationModal } from '@/features/support-tickets/components/TicketConversationModal'
import { themeColors } from '@/shared/config/theme'

export const SupportTicketsScreen: React.FC = () => {
  const { showToast } = useApp()
  const [tickets, setTickets] = useState<MobileSupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [createVisible, setCreateVisible] = useState(false)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)

  const fetchTickets = useCallback(async (): Promise<void> => {
    try {
      const res = await getMySupportTicketsMobile()
      setTickets(res.items || [])
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể tải yêu cầu hỗ trợ',
        'error'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [showToast])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  const onRefresh = (): void => {
    setRefreshing(true)
    fetchTickets()
  }

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-row items-center justify-between px-4 py-3.5 bg-surface border-b border-border">
        <Text className="font-bold text-base text-fg">
          Trung tâm hỗ trợ (SLA)
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCreateVisible(true)}
          className="flex-row items-center gap-1 rounded-xl bg-primary px-3 py-2"
        >
          <Ionicons name="add" size={16} color="white" />
          <Text className="text-xs font-bold text-white">Tạo mới</Text>
        </Pressable>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : tickets.length === 0 ? (
        <View className="flex-1 justify-center items-center p-8">
          <Ionicons
            name="help-buoy-outline"
            size={48}
            color={themeColors.muted}
          />
          <Text className="font-bold text-base text-fg mt-3">
            Chưa có yêu cầu hỗ trợ nào
          </Text>
          <Text className="text-xs text-muted text-center mt-1">
            Tất cả thắc mắc và khiếu nại của bạn sẽ được hỗ trợ xử lý theo SLA
            cam kết.
          </Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={item => item._id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <SupportTicketCard
              item={item}
              onPress={() => setSelectedTicketId(item._id)}
            />
          )}
        />
      )}
      <CreateSupportTicketModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onSuccess={fetchTickets}
      />
      <TicketConversationModal
        ticketId={selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
        onClosed={updated =>
          setTickets(current =>
            current.map(ticket =>
              ticket._id === updated._id ? { ...ticket, ...updated } : ticket
            )
          )
        }
      />
    </View>
  )
}
