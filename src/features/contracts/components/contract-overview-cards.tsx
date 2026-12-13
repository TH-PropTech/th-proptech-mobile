import React, { useState } from 'react'
import { Pressable, Share, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { formatDate, formatDateTime, formatVnd } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import type {
  MobileContract,
  MobileContractFlow,
  MobileContractParty,
  MobileContractStatus,
} from '../api/contracts-api'
import {
  displayOrNotUpdated,
  getContractStatusLabel,
  getContractStatusTone,
} from '../lib/contract-labels'
import {
  buildProgressSteps,
  resolveNextAction,
  summarizeParty,
  type ProgressState,
} from './contract-detail-state'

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

export function shortenContractCode(code: string): string {
  const trimmed = code.trim()
  if (trimmed.length <= 14) return trimmed
  return `${trimmed.slice(0, 10)}…${trimmed.slice(-4)}`
}

export function formatValidityPeriod(
  startDate?: string | null,
  endDate?: string | null,
  status?: MobileContractStatus
): string | null {
  if (!startDate && !endDate) return null
  const startText = formatDate(startDate)
  const endText = formatDate(endDate)
  let remainingText = ''
  if (
    endDate &&
    status !== 'cancelled' &&
    status !== 'completed' &&
    status !== 'terminated'
  ) {
    const endMs = new Date(endDate).getTime()
    if (!Number.isNaN(endMs)) {
      const days = Math.ceil((endMs - Date.now()) / 86_400_000)
      if (days > 0) {
        remainingText = ` (còn ${days} ngày)`
      }
    }
  }
  return `${startText} – ${endText}${remainingText}`
}

async function copyText(value: string): Promise<void> {
  const nav = (
    globalThis as {
      navigator?: {
        clipboard?: { writeText?: (text: string) => Promise<void> }
      }
    }
  ).navigator
  if (nav?.clipboard?.writeText) {
    await nav.clipboard.writeText(value)
    return
  }
  await Share.share({ message: value })
}

export function ContractSummaryCard({
  contract,
}: {
  contract: MobileContract
}): React.ReactElement {
  const [copied, setCopied] = useState(false)
  const validity = formatValidityPeriod(
    contract.startDate,
    contract.endDate,
    contract.status
  )

  const handleCopy = (): void => {
    void copyText(contract.contractCode)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => undefined)
  }

  return (
    <Card className="gap-3">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {shortenContractCode(contract.contractCode)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sao chép mã hợp đồng"
              hitSlop={8}
              onPress={handleCopy}
              className="flex-row items-center gap-1 rounded-md px-1.5 py-0.5 active:bg-surface-muted"
            >
              <Ionicons
                name={copied ? 'checkmark-outline' : 'copy-outline'}
                size={13}
                color={copied ? themeColors.successStrong : themeColors.muted}
              />
              {copied ? (
                <Text className="text-[10px] font-semibold text-success-strong">
                  Đã chép
                </Text>
              ) : null}
            </Pressable>
          </View>
          <Text className="font-display text-base font-bold text-fg">
            {displayOrNotUpdated(contract.propertyTitle)}
          </Text>
        </View>
        <Badge variant={getContractStatusTone(contract.status)}>
          {getContractStatusLabel(contract.status)}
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
      {validity ? (
        <View className="rounded-xl bg-surface-muted px-3 py-2">
          <Text className="text-[11px] text-muted">Thời hạn hiệu lực</Text>
          <Text className="text-xs font-semibold text-fg">{validity}</Text>
        </View>
      ) : null}
    </Card>
  )
}

export function NextActionCard({
  flow,
  contractStatus,
}: {
  flow: MobileContractFlow | null | undefined
  contractStatus?: MobileContractStatus
}): React.ReactElement | null {
  const view = resolveNextAction(flow, contractStatus)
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
        <Text className="text-[11px] font-medium text-success">
          Chữ ký số hợp lệ
        </Text>
      ) : null}
      {party.signedAt ? (
        <Text className="text-[11px] text-muted">
          Ký lúc {formatDateTime(party.signedAt)}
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
