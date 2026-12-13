import React, { useCallback, useMemo, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'
import { themeColors } from '@/shared/config/theme'
import { formatDate, formatVnd } from '@/shared/lib/format'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { displayOrNotUpdated } from '@/features/contracts/lib/contract-labels'
import { getContractActionLabel } from '@/features/journey/contract-status-meta'
import { formatApplicationRejectionReason } from './rejection-reason'
import { useJourneyState } from './use-journey-state'
import { useRespondApplication } from './hooks/use-respond-application'

export interface ApplicationDetailScreenProps {
  applicationId: string
}

function InfoRow({
  label,
  value,
}: {
  label: string
  value: string
}): React.ReactElement {
  return (
    <View className="flex-row items-start justify-between gap-3 py-1.5 border-b border-border/50">
      <Text className="font-body text-xs text-muted">{label}</Text>
      <Text className="flex-1 text-right font-semibold text-xs text-fg">
        {value}
      </Text>
    </View>
  )
}

export function ApplicationDetailScreen({
  applicationId,
}: ApplicationDetailScreenProps): React.ReactElement {
  const state = useJourneyState()
  const [reason, setReason] = useState('')
  const { savingAppId, respond } = useRespondApplication({
    onSuccess: state.reload,
  })

  useFocusEffect(
    useCallback(() => {
      void state.reload()
    }, [state.reload])
  )
  const refreshControl = usePullRefresh(state.reload)

  const item = useMemo(
    () =>
      state.items.find(
        entry =>
          entry.kind === 'application' &&
          (entry.application?._id === applicationId ||
            entry.id === applicationId)
      ) ?? null,
    [state.items, applicationId]
  )
  const app = item?.application ?? null

  const badgeToneClass =
    item?.statusTone === 'success'
      ? 'bg-success-soft'
      : item?.statusTone === 'warning'
        ? 'bg-warning-soft'
        : item?.statusTone === 'danger'
          ? 'bg-danger-soft'
          : 'bg-surface-muted'
  const badgeTextClass =
    item?.statusTone === 'success'
      ? 'text-success-strong'
      : item?.statusTone === 'warning'
        ? 'text-warning-strong'
        : item?.statusTone === 'danger'
          ? 'text-danger-strong'
          : 'text-muted'

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader
          showBack
          title="Chi tiết hồ sơ thuê"
          {...(item?.propertyTitle ? { subtitle: item.propertyTitle } : {})}
        />
      </View>

      <KeyboardAwareScrollView
        bottomOffset={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 96,
        }}
        className="flex-1 bg-transparent"
      >
        {state.isLoading && !item ? (
          <View className="bg-surface border border-border rounded-2xl p-5">
            <Text className="font-body text-xs text-muted">
              Đang tải chi tiết hồ sơ...
            </Text>
          </View>
        ) : null}

        {!state.isLoading && !item ? (
          <View className="bg-surface border border-border rounded-2xl p-5 gap-2">
            <Text className="font-display font-bold text-sm text-fg">
              Không tìm thấy hồ sơ
            </Text>
            <Text className="font-body text-xs text-muted">
              Hồ sơ này có thể đã được cập nhật hoặc không còn tồn tại.
            </Text>
          </View>
        ) : null}

        {item && app ? (
          <View className="gap-4">
            <View className="bg-surface border border-border rounded-2xl p-5 gap-3">
              <View className="flex-row items-start justify-between gap-2">
                <Text className="flex-1 font-display font-bold text-base text-fg">
                  {item.propertyTitle}
                </Text>
                <View className={`px-2.5 py-1 rounded-full ${badgeToneClass}`}>
                  <Text
                    className={`font-semibold text-[11px] ${badgeTextClass}`}
                  >
                    {item.statusLabel}
                  </Text>
                </View>
              </View>

              <View className="gap-1">
                <InfoRow label="Số người ở" value={`${app.occupants} người`} />
                <InfoRow
                  label="Nghề nghiệp"
                  value={displayOrNotUpdated(app.occupation)}
                />
                <InfoRow
                  label="Thú cưng"
                  value={app.hasPets ? 'Có' : 'Không'}
                />
                <InfoRow
                  label="Ngày dọn vào"
                  value={formatDate(app.moveInDate)}
                />
                <InfoRow
                  label="Gói thuê"
                  value={
                    app.packageSnapshot
                      ? `${app.packageSnapshot.durationMonths} tháng · ${formatVnd(app.packageSnapshot.monthlyRent)}/tháng`
                      : 'Chưa cập nhật'
                  }
                />
                <InfoRow
                  label="Tiền cọc dự kiến"
                  value={
                    app.packageSnapshot
                      ? formatVnd(app.packageSnapshot.resolvedDepositAmount)
                      : 'Chưa cập nhật'
                  }
                />
                {app.notes?.trim() ? (
                  <InfoRow label="Ghi chú" value={app.notes.trim()} />
                ) : null}
              </View>
            </View>

            {app.status === 'rejected' ? (
              <View className="bg-surface border border-danger/30 rounded-2xl p-4 gap-1.5">
                <Text className="font-display font-bold text-xs text-danger-strong">
                  Lý do từ chối
                </Text>
                <Text className="font-body text-xs text-fg leading-5">
                  {formatApplicationRejectionReason(app.reasonCode)}
                </Text>
              </View>
            ) : null}

            {item.contractId ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (item.contractId) {
                    router.push(
                      `/contracts/${encodeURIComponent(item.contractId)}` as Href
                    )
                  }
                }}
                className="min-h-[44px] items-center justify-center rounded-xl bg-primary px-4 py-3 active:opacity-85"
              >
                <Text className="font-semibold text-xs text-on-primary">
                  {getContractActionLabel(
                    item.contractStatus,
                    state.roleTab,
                    item.signedByTenant
                  )}
                </Text>
              </Pressable>
            ) : null}

            {state.roleTab === 'landlord' && app.status === 'pending' ? (
              <View className="bg-surface border border-border rounded-2xl p-5 gap-3">
                <Text className="font-display font-bold text-sm text-fg">
                  Phản hồi hồ sơ thuê
                </Text>
                <View className="gap-1.5">
                  <Text className="font-semibold text-xs text-fg">
                    Lý do duyệt hoặc từ chối
                  </Text>
                  <TextInput
                    value={reason}
                    onChangeText={setReason}
                    accessibilityLabel="Lý do duyệt hoặc từ chối"
                    placeholder="Nhập lý do duyệt hoặc từ chối..."
                    placeholderTextColor={themeColors.subtle}
                    multiline
                    className="min-h-[84px] rounded-xl border border-border bg-surface-muted/30 px-3 py-2.5 text-xs text-fg"
                  />
                </View>
                <View className="flex-row gap-2.5">
                  <Pressable
                    accessibilityRole="button"
                    disabled={savingAppId === app._id}
                    onPress={() => respond(app._id, 'rejected', reason)}
                    className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-border bg-surface px-4 py-2.5 active:bg-surface-muted"
                  >
                    <Text className="font-semibold text-xs text-fg">
                      Từ chối
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={savingAppId === app._id}
                    onPress={() => respond(app._id, 'accepted', reason)}
                    className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-primary px-4 py-2.5 active:opacity-85"
                  >
                    <Text className="font-semibold text-xs text-on-primary">
                      Chấp nhận
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </Screen>
  )
}
