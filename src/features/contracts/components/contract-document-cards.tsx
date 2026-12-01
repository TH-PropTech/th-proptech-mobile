import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { HelpTip } from '@/shared/ui/help-tip'
import { CONTRACT_HELP } from '../lib/contract-help'
import { parseClauseLine } from '../lib/clause-line'
import type {
  MobileContractAmendmentSummary,
  MobileContractDocument,
} from '../api/contracts-api'
import { describeAmendment, describeDocument } from './contract-detail-state'

export function ContractDocumentCard({
  document,
}: {
  document: MobileContractDocument
}): React.ReactElement {
  const [openId, setOpenId] = useState<string | null>(null)
  const view = describeDocument(document)
  const sections = document.sections ?? []
  const annexes = document.annexes ?? []
  const integrityColor =
    view.integrity.ok === true
      ? themeColors.success
      : view.integrity.ok === false
        ? themeColors.danger
        : themeColors.muted

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted">
          Nội dung hợp đồng
        </Text>
        <Badge variant={document.mode === 'locked' ? 'success' : 'muted'}>
          {view.modeLabel}
        </Badge>
      </View>
      <View className="flex-row items-center gap-1.5">
        <Ionicons name="shield-checkmark" size={14} color={integrityColor} />
        <Text className="text-xs text-fg">{view.integrity.label}</Text>
      </View>
      {view.hash ? (
        <Text className="font-mono text-[11px] text-muted">
          Mã xác thực nội dung: {view.hash}
        </Text>
      ) : null}

      {sections.map(section => {
        const open = openId === section.id
        return (
          <View key={section.id} className="rounded-xl border border-border">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => setOpenId(open ? null : section.id)}
              className="min-h-11 flex-row items-center justify-between gap-2 px-3 py-2"
            >
              <Text className="flex-1 text-sm font-semibold text-fg">
                Điều {section.number}. {section.title}
              </Text>
              <Ionicons
                name={open ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={themeColors.muted}
              />
            </Pressable>
            {open ? (
              <Text className="border-t border-border px-3 py-3 text-xs leading-5 text-muted">
                {section.content.split('\n').map((line, index) => {
                  const { text, emphasis } = parseClauseLine(line)
                  return (
                    <Text
                      key={index}
                      className={emphasis ? 'font-bold text-fg' : ''}
                    >
                      {index > 0 ? '\n' : ''}
                      {text}
                    </Text>
                  )
                })}
              </Text>
            ) : null}
          </View>
        )
      })}

      {annexes.length > 0 ? (
        <View className="gap-1.5">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted">
            Phụ lục đính kèm
          </Text>
          {annexes.map(annex => (
            <View key={annex.id} className="flex-row items-start gap-2">
              <Ionicons
                name="document-attach-outline"
                size={14}
                color={themeColors.muted}
              />
              <View className="flex-1">
                <Text className="text-xs font-semibold text-fg">
                  {annex.title}
                  {annex.required ? ' (bắt buộc)' : ''}
                </Text>
                {annex.description ? (
                  <Text className="text-[11px] text-muted">
                    {annex.description}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  )
}

export function ContractAmendmentsCard({
  items,
}: {
  items: MobileContractAmendmentSummary[] | undefined
}): React.ReactElement | null {
  if (!items?.length) return null
  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted">
          Lịch sử phụ lục
        </Text>
        <HelpTip entry={CONTRACT_HELP.amendment} />
      </View>
      {items.map(item => {
        const view = describeAmendment(item)
        return (
          <View
            key={item.id}
            className="gap-0.5 rounded-xl border border-border bg-surface-muted p-3"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-sm font-bold text-fg">{view.title}</Text>
              <Text className="text-[11px] text-muted">
                Hiệu lực{' '}
                {new Date(item.effectiveFrom).toLocaleDateString('vi-VN')}
              </Text>
            </View>
            <Text className="text-xs text-fg">{view.status}</Text>
            <Text className="text-[11px] text-muted">{view.signing}</Text>
          </View>
        )
      })}
    </Card>
  )
}
