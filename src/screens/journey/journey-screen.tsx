import React, { useCallback, useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ProgressBar } from '@/shared/ui/progress-bar'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useJourneyState } from './use-journey-state'
import { useApp } from '@/hooks/use-app'
import { canSwitchRole } from '@/domain/role'
import { RentalApplicationsPanel } from '@/features/rental-application/components/RentalApplicationsPanel'

type ListFilter = 'all' | 'pending' | 'active' | 'closed'

export function JourneyScreen(): React.ReactElement {
  const state = useJourneyState()
  const [filter, setFilter] = useState<ListFilter>('all')

  useFocusEffect(
    useCallback(() => {
      void state.reload()
    }, [state.reload])
  )

  const refreshControl = usePullRefresh(state.reload)
  const { user } = useApp()
  const canToggleRole = canSwitchRole(user)

  const filteredItems = useMemo(() => {
    const list = state.items ?? []
    if (filter === 'pending') return []
    if (filter === 'active') return list.filter(i => !i.isClosed)
    if (filter === 'closed') return list.filter(i => i.isClosed)
    return list
  }, [state.items, filter])

  return (
    <Screen scroll={false} padded={false}>
      {/* Title & App Header */}
      <View className="px-5">
        <AppHeader
          title="Hồ sơ thuê"
          actions={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hợp đồng của tôi"
              onPress={() => router.push('/contracts' as Href)}
              className="min-h-[44px] flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 active:bg-surface-muted"
            >
              <Ionicons
                name="document-text-outline"
                size={16}
                color="#2B211E"
              />
              <Text numberOfLines={1} className="font-semibold text-xs text-fg">
                Hợp đồng
              </Text>
            </Pressable>
          }
        />
      </View>

      {/* Role Switcher */}
      {canToggleRole ? (
        <View className="px-5 pb-2 flex-row gap-3">
          <Pressable
            onPress={() => state.setRoleTab('tenant')}
            className={`flex-1 py-2.5 px-3 rounded-xl items-center flex-row justify-center gap-2 border ${
              state.roleTab === 'tenant'
                ? 'bg-primary-soft border-primary/40'
                : 'bg-surface border-border'
            }`}
          >
            <Ionicons
              name="home"
              size={15}
              color={state.roleTab === 'tenant' ? '#C65A3A' : '#A49389'}
            />
            <Text
              className={`font-semibold text-xs ${
                state.roleTab === 'tenant' ? 'text-primary' : 'text-muted'
              }`}
            >
              Tôi đi thuê
            </Text>
          </Pressable>
          <Pressable
            onPress={() => state.setRoleTab('landlord')}
            className={`flex-1 py-2.5 px-3 rounded-xl items-center flex-row justify-center gap-2 border ${
              state.roleTab === 'landlord'
                ? 'bg-accent-soft border-accent/40'
                : 'bg-surface border-border'
            }`}
          >
            <Ionicons
              name="business"
              size={15}
              color={state.roleTab === 'landlord' ? '#D4964B' : '#A49389'}
            />
            <Text
              className={`font-semibold text-xs ${
                state.roleTab === 'landlord'
                  ? 'text-accent-DEFAULT'
                  : 'text-muted'
              }`}
            >
              Tôi cho thuê
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Filter Pills */}
      <View className="bg-surface border-b border-border">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingVertical: 10,
            gap: 8,
          }}
        >
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'pending', label: 'Chờ duyệt' },
              { key: 'active', label: 'Đang xử lý' },
              { key: 'closed', label: 'Đã kết thúc' },
            ] as { key: ListFilter; label: string }[]
          ).map(tab => {
            const isActive = filter === tab.key
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full border min-h-[36px] items-center justify-center ${
                  isActive
                    ? 'bg-primary-soft border-primary/40'
                    : 'bg-surface border-border'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs font-semibold ${
                    isActive ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 96,
        }}
        className="flex-1 bg-transparent"
      >
        <View className="gap-4">
          {state.loadError ? (
            <View className="bg-surface border border-danger/30 rounded-2xl p-4 gap-2">
              <Text className="font-semibold text-xs text-danger">
                {state.loadError}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void state.reload()}
                className="self-start px-3 py-1.5 rounded-full bg-primary-soft"
              >
                <Text className="font-semibold text-xs text-primary">
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : null}

          {state.isLoading && filteredItems.length === 0 ? (
            <View className="bg-surface border border-border rounded-2xl p-5">
              <Text className="font-body text-xs text-muted">
                Đang tải danh sách hồ sơ thuê...
              </Text>
            </View>
          ) : null}

          {!state.isLoading &&
          filter !== 'pending' &&
          filteredItems.length === 0 ? (
            <View className="bg-surface border border-border rounded-2xl p-5 gap-1.5">
              <Text className="font-display font-bold text-sm text-fg">
                Chưa có hồ sơ nào
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                {state.roleTab === 'tenant'
                  ? 'Các lịch hẹn xem nhà và hợp đồng thuê của bạn sẽ hiển thị tại đây.'
                  : 'Các lịch hẹn từ khách thuê và hợp đồng cho thuê của bạn sẽ hiển thị tại đây.'}
              </Text>
            </View>
          ) : null}

          {filteredItems.map(item => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Mở chi tiết hồ sơ ${item.propertyTitle}`}
              onPress={() =>
                router.push(
                  `/journey/${encodeURIComponent(item.id)}?role=${state.roleTab}` as Href
                )
              }
              className="bg-surface border border-border rounded-2xl p-4 gap-3 active:bg-surface-muted/40"
            >
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-1">
                  <Text
                    numberOfLines={2}
                    className="font-display font-bold text-sm text-fg"
                  >
                    {item.propertyTitle}
                  </Text>
                  {item.code ? (
                    <Text className="font-body text-xs text-muted">
                      {`Mã hợp đồng: ${item.code}`}
                    </Text>
                  ) : null}
                </View>
                <View className="flex-row items-center gap-1.5 shrink-0">
                  <View
                    className={`px-2.5 py-1 rounded-full ${
                      item.isClosed ? 'bg-surface-muted' : 'bg-primary-soft'
                    }`}
                  >
                    <Text
                      className={`font-semibold text-[11px] ${
                        item.isClosed ? 'text-muted' : 'text-primary'
                      }`}
                    >
                      {item.statusLabel}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#A49389" />
                </View>
              </View>

              <ProgressBar
                value={item.progress}
                label={
                  state.roleTab === 'tenant'
                    ? 'Tiến trình thuê nhà'
                    : 'Tiến trình cho thuê'
                }
              />

              {item.nextStep ? (
                <Text className="font-body text-xs text-muted leading-5">
                  Bước tiếp theo:{' '}
                  <Text
                    className={`font-semibold ${
                      state.roleTab === 'tenant'
                        ? 'text-primary'
                        : 'text-accent-DEFAULT'
                    }`}
                  >
                    {item.nextStep.label}
                  </Text>
                  {` - ${item.nextStep.description}`}
                </Text>
              ) : null}
            </Pressable>
          ))}

          {filter !== 'active' ? (
            <View className={filter === 'pending' ? '' : 'mt-2'}>
              <RentalApplicationsPanel
                mode={state.roleTab}
                filterStatus={
                  filter === 'pending'
                    ? 'pending'
                    : filter === 'closed'
                      ? 'closed'
                      : 'all'
                }
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  )
}
