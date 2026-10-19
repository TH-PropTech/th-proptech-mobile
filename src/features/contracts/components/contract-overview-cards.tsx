import React from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import type {
  MobileContract,
  MobileContractFlow,
  MobileContractDeposit,
  MobileContractParty,
  MobileContractStatus,
} from '../api/contracts-api'
import type { DepositEscrowStage } from '@/features/payments/components/deposit-action-state'
import { getMobileDepositEscrowPresentation } from './contract-trust-state'
import {
  buildProgressSteps,
  resolveNextAction,
  summarizeParty,
  type ProgressState,
} from './contract-detail-state'

const STATUS_LABEL: Record<MobileContractStatus, string> = {
  draft: 'Bản nháp',
  'deposit-pending': 'Chờ đặt cọc',
  'deposit-paid': 'Đã đặt cọc',
  'awaiting-signature': 'Chờ ký',
  'fully-signed-pending-deposit': 'Đã ký, chờ cọc',
  active: 'Đang hiệu lực',
  terminated: 'Đã chấm dứt',
  cancelled: 'Đã hủy',
  completed: 'Hoàn tất',
}

const STEP_ICON: Record<ProgressState, keyof typeof Ionicons.glyphMap> = {
  done: 'checkmark-circle',
  active: 'radio-button-on',
  upcoming: 'ellipse-outline',
  blocked: 'alert-circle',
}

const STEP_COLOR: Record<ProgressState, string> = {
  done: themeColors.success,
  active: themeColors.primary,
  upcoming: themeColors.muted,
  blocked: themeColors.danger,
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} VND`
}

export function ContractSummaryCard({
  contract,
}: {
  contract: MobileContract
}): React.ReactElement {
  return (
    <Card className="gap-3">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Hợp đồng {contract.contractCode}
          </Text>
          <Text className="font-display text-base font-bold text-fg">
            {contract.propertyTitle}
          </Text>
        </View>
        <Badge variant={contract.status === 'active' ? 'success' : 'primary'}>
          {STATUS_LABEL[contract.status]}
        </Badge>
      </View>
      <View className="flex-row flex-wrap gap-3">
        <View className="min-w-[140px] flex-1 rounded-xl bg-surface-muted p-3">
          <Text className="text-xs text-muted">Tiền thuê / tháng</Text>
          <Text className="font-bold text-fg">
            {formatVnd(contract.monthlyRent)}
          </Text>
        </View>
        <View className="min-w-[140px] flex-1 rounded-xl bg-surface-muted p-3">
          <Text className="text-xs text-muted">Tiền cọc</Text>
          <Text className="font-bold text-fg">
            {formatVnd(contract.deposit)}
          </Text>
        </View>
      </View>
    </Card>
  )
}

const ESCROW_BADGE_VARIANT: Record<
  DepositEscrowStage,
  'primary' | 'warning' | 'success' | 'muted'
> = {
  held: 'primary',
  releasing: 'warning',
  released: 'success',
  refunding: 'warning',
  refunded: 'muted',
}

/** Where the deposit sits (escrow, released or refunded); hidden for legacy deposits. */
export function ContractDepositEscrowCard({
  deposit,
}: {
  deposit: MobileContractDeposit | null | undefined
}): React.ReactElement | null {
  const view = getMobileDepositEscrowPresentation(deposit)
  if (!view) return null
  return (
    <Card className="gap-2">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-row items-center gap-2">
          <Ionicons name={view.icon} size={18} color={themeColors.primary} />
          <Text className="text-sm font-bold text-fg">Tiền cọc</Text>
        </View>
        <Badge variant={ESCROW_BADGE_VARIANT[view.stage]}>{view.label}</Badge>
      </View>
      <Text className="text-xs leading-5 text-muted">{view.guidance}</Text>
    </Card>
  )
}

export function NextActionCard({
  flow,
}: {
  flow: MobileContractFlow | null | undefined
}): React.ReactElement | null {
  const view = resolveNextAction(flow)
  if (!view) return null
  const icon: keyof typeof Ionicons.glyphMap =
    view.tone === 'action'
      ? 'compass'
      : view.tone === 'done'
        ? 'checkmark-circle'
        : 'time'
  return (
    <View
      accessibilityLiveRegion="polite"
      className={
        view.tone === 'action'
          ? 'flex-row gap-3 rounded-2xl border border-primary bg-primary-soft p-4'
          : 'flex-row gap-3 rounded-2xl border border-border bg-surface-muted p-4'
      }
    >
      <Ionicons name={icon} size={20} color={themeColors.primary} />
      <View className="flex-1 gap-0.5">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-muted">
          Việc cần làm tiếp theo
        </Text>
        <Text className="text-sm font-bold text-fg">{view.title}</Text>
        <Text className="text-xs leading-5 text-muted">{view.detail}</Text>
      </View>
    </View>
  )
}

export function ContractProgressCard({
  contract,
  strategy,
}: {
  contract: MobileContract
  strategy?: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
}): React.ReactElement {
  const steps = buildProgressSteps({
    status: contract.status,
    signedByBoth: contract.signedByTenant && contract.signedByLandlord,
    flow: contract.flow ?? null,
    ...(strategy ? { strategy } : {}),
  })
  return (
    <Card className="gap-1">
      <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
        Tiến trình hợp đồng
      </Text>
      {steps.map((step, index) => (
        <View key={step.key} className="flex-row gap-3">
          <View className="items-center">
            <Ionicons
              name={STEP_ICON[step.state]}
              size={20}
              color={STEP_COLOR[step.state]}
            />
            {index < steps.length - 1 ? (
              <View className="my-1 w-0.5 flex-1 bg-border" />
            ) : null}
          </View>
          <View className="flex-1 pb-4">
            <Text
              className={
                step.state === 'active'
                  ? 'text-sm font-bold text-primary'
                  : step.state === 'blocked'
                    ? 'text-sm font-bold text-danger'
                    : step.state === 'done'
                      ? 'text-sm font-bold text-fg'
                      : 'text-sm font-semibold text-muted'
              }
            >
              {step.title}
            </Text>
            <Text className="text-xs leading-5 text-muted">
              {step.description}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  )
}

function PartyCard({
  party,
  isCurrentUser,
}: {
  party: MobileContractParty
  isCurrentUser: boolean
}): React.ReactElement {
  const summary = summarizeParty(party)
  return (
    <Card className="min-w-[240px] flex-1 gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-xs font-bold uppercase tracking-wider text-fg">
          {summary.roleLabel}
        </Text>
        {isCurrentUser ? <Badge variant="primary">Bạn</Badge> : null}
      </View>
      <Text className="text-sm font-semibold text-fg">{party.name}</Text>
      <View className="flex-row items-center gap-1.5">
        <Ionicons
          name={summary.signed ? 'shield-checkmark' : 'time-outline'}
          size={14}
          color={summary.signed ? themeColors.success : themeColors.muted}
        />
        <Text
          className={
            summary.signed
              ? 'text-xs font-bold text-success'
              : 'text-xs text-muted'
          }
        >
          {summary.signStatus}
        </Text>
      </View>
      {summary.method ? (
        <Text className="text-[11px] text-muted">
          Phương thức: {summary.method}
        </Text>
      ) : null}
      {summary.certificate ? (
        <Text className="font-mono text-[11px] text-muted">
          Chứng thư: {summary.certificate}
        </Text>
      ) : null}
      {party.signedAt ? (
        <Text className="text-[11px] text-muted">
          Ký lúc {new Date(party.signedAt).toLocaleString('vi-VN')}
        </Text>
      ) : null}
    </Card>
  )
}

/** Hai thẻ nằm cạnh nhau khi đủ rộng (máy tính bảng), xếp dọc trên điện thoại. */
export function ContractPartiesCard({
  tenant,
  landlord,
  currentUserId,
}: {
  tenant: MobileContractParty
  landlord: MobileContractParty
  currentUserId?: string | undefined
}): React.ReactElement {
  return (
    <View className="flex-row flex-wrap gap-3">
      <PartyCard
        party={tenant}
        isCurrentUser={Boolean(currentUserId) && tenant.id === currentUserId}
      />
      <PartyCard
        party={landlord}
        isCurrentUser={Boolean(currentUserId) && landlord.id === currentUserId}
      />
    </View>
  )
}
