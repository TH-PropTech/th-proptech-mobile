import React, { useCallback, useEffect, useState } from 'react'
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { themeColors } from '@/shared/config/theme'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import {
  getMobileContractLegalSources,
  getMobilePublicServiceChecklist,
  type MobileLegalSource,
  type MobilePublicServiceChecklist,
} from '../api/public-service-api'
import {
  CHECKLIST_ITEM_LABEL,
  CHECKLIST_STATUS,
  DEFAULT_DISCLAIMER,
  isSafeExternalUrl,
  splitLegalSources,
} from './public-service-state'

function openExternal(url: string | undefined): void {
  if (isSafeExternalUrl(url)) void Linking.openURL(url)
}

function SectionTitle({ children }: { children: string }): React.ReactElement {
  return (
    <Text className="text-xs font-bold uppercase tracking-wider text-primary">
      {children}
    </Text>
  )
}

function SourceDetailModal({
  source,
  contractCode,
  onClose,
}: {
  source: MobileLegalSource | null
  contractCode?: string | undefined
  onClose: () => void
}): React.ReactElement {
  return (
    <Modal
      visible={source !== null}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-row items-start justify-between gap-3 border-b border-border px-5 py-4">
          <View className="flex-1 gap-0.5">
            <Text className="font-mono text-[11px] font-bold text-primary">
              {source?.code}
            </Text>
            <Text className="font-display text-base font-bold text-fg">
              {source?.title}
            </Text>
            {source?.subtitle ? (
              <Text className="text-xs text-muted">{source.subtitle}</Text>
            ) : null}
            {contractCode ? (
              <Text className="text-[11px] text-muted">
                Áp dụng cho hợp đồng {contractCode}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center"
          >
            <Ionicons name="close" size={22} color={themeColors.fg} />
          </Pressable>
        </View>
        {source ? (
          <ScrollView
            contentContainerStyle={{
              gap: 16,
              padding: 20,
              paddingBottom: 48,
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
            }}
          >
            <View className="gap-1 rounded-xl border border-border bg-surface-muted p-3">
              <Text className="text-xs text-fg">
                <Text className="font-bold">Cơ quan tiếp nhận: </Text>
                {source.agency}
              </Text>
              <Text className="text-xs text-fg">
                <Text className="font-bold">Thời hạn: </Text>
                {source.duration}
              </Text>
              <Text className="text-xs text-fg">
                <Text className="font-bold">Lệ phí: </Text>
                {source.fee}
              </Text>
            </View>

            {source.description ? (
              <View className="gap-1.5">
                <SectionTitle>Tổng quan nghiệp vụ</SectionTitle>
                <Text className="text-xs leading-5 text-muted">
                  {source.description}
                </Text>
              </View>
            ) : null}

            {source.dossierItems.length > 0 ? (
              <View className="gap-2">
                <SectionTitle>Thành phần hồ sơ cần chuẩn bị</SectionTitle>
                {source.dossierItems.map(item => (
                  <View
                    key={item.title}
                    className="rounded-xl border border-border bg-surface p-3"
                  >
                    <Text className="text-xs font-bold text-fg">
                      {item.title}
                    </Text>
                    {item.isPropTechExport ? (
                      <Text className="text-[10px] font-bold text-success">
                        Có sẵn từ TH-PropTech
                      </Text>
                    ) : null}
                    <Text className="mt-0.5 text-[11px] leading-5 text-muted">
                      {item.detail}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {source.steps.length > 0 ? (
              <View className="gap-2">
                <SectionTitle>Trình tự các bước thực hiện</SectionTitle>
                {source.steps.map(step => (
                  <View key={step.step} className="flex-row gap-3">
                    <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                      <Text className="text-[11px] font-bold text-white">
                        {step.step}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-fg">
                        {step.title}
                      </Text>
                      <Text className="text-[11px] leading-5 text-muted">
                        {step.detail}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            {source.legalGrounds.length > 0 ? (
              <View className="gap-2">
                <SectionTitle>Căn cứ pháp lý</SectionTitle>
                {source.legalGrounds.map(ground => (
                  <Pressable
                    key={`${ground.title}-${ground.article}`}
                    disabled={!isSafeExternalUrl(ground.url)}
                    onPress={() => openExternal(ground.url)}
                    className="rounded-xl border border-border bg-surface p-3"
                  >
                    <Text className="text-xs font-bold text-fg">
                      {ground.title}
                    </Text>
                    <Text className="text-[11px] text-muted">
                      {ground.article}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {source.notes.length > 0 ? (
              <View className="gap-1.5">
                <SectionTitle>Lưu ý</SectionTitle>
                {source.notes.map(note => (
                  <Text key={note} className="text-[11px] leading-5 text-muted">
                    • {note}
                  </Text>
                ))}
              </View>
            ) : null}

            {isSafeExternalUrl(source.externalUrl) ? (
              <Button
                variant="secondary"
                onPress={() => openExternal(source.externalUrl)}
              >
                Mở trên Cổng Dịch vụ công
              </Button>
            ) : null}
          </ScrollView>
        ) : null}
      </SafeAreaView>
    </Modal>
  )
}

export function PublicServicePanel({
  contractId,
  contractCode,
}: {
  contractId: string
  contractCode?: string | undefined
}): React.ReactElement {
  const [sources, setSources] = useState<MobileLegalSource[]>([])
  const [checklist, setChecklist] =
    useState<MobilePublicServiceChecklist | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<MobileLegalSource | null>(null)

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setFailed(false)
    try {
      const [nextSources, nextChecklist] = await Promise.all([
        getMobileContractLegalSources(),
        getMobilePublicServiceChecklist(contractId),
      ])
      setSources(nextSources)
      setChecklist(nextChecklist)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    void load()
  }, [load])

  const { procedures, legalTexts } = splitLegalSources(sources)

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="scale" size={16} color={themeColors.primary} />
        <Text className="flex-1 text-xs font-bold uppercase tracking-wider text-fg">
          Nguồn Dịch vụ công & Pháp lý
        </Text>
      </View>

      {loading ? <Text className="text-xs text-muted">Đang tải…</Text> : null}
      {failed ? (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            Không thể tải nguồn Dịch vụ công & Pháp lý.
          </Text>
          <Button variant="secondary" onPress={() => void load()}>
            Thử lại
          </Button>
        </View>
      ) : null}
      {!loading && !failed && sources.length === 0 ? (
        <Text className="text-xs text-muted">
          Chưa có nguồn Dịch vụ công hoặc văn bản pháp lý nào được cấu hình.
        </Text>
      ) : null}

      {procedures.length > 0 ? (
        <View className="gap-2">
          <Text className="text-[11px] font-semibold uppercase text-muted">
            Thủ tục hành chính trực tuyến
          </Text>
          {procedures.map(source => (
            <Pressable
              key={source.key}
              accessibilityRole="button"
              onPress={() => setSelected(source)}
              className="gap-1 rounded-xl border border-border bg-surface-muted p-3 active:opacity-80"
            >
              <Text className="font-mono text-[10px] font-bold text-primary">
                {source.code}
              </Text>
              <Text className="text-xs font-bold text-fg">{source.title}</Text>
              {source.subtitle ? (
                <Text className="text-[11px] text-muted">
                  {source.subtitle}
                </Text>
              ) : null}
              <Text className="mt-1 text-[11px] font-semibold text-primary">
                Xem chi tiết quy trình & hồ sơ
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {legalTexts.length > 0 ? (
        <View className="gap-1.5 border-t border-border pt-3">
          <Text className="text-[11px] font-semibold uppercase text-muted">
            Căn cứ pháp luật Việt Nam
          </Text>
          {legalTexts.map(source => (
            <Pressable
              key={source.key}
              accessibilityRole="button"
              onPress={() => setSelected(source)}
              className="min-h-11 justify-center"
            >
              <Text className="text-xs text-fg underline">
                {source.title} ({source.code})
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {checklist ? (
        <View className="gap-2 border-t border-border pt-3">
          <Text className="text-[11px] font-semibold uppercase text-muted">
            Giấy tờ cần chuẩn bị cho tạm trú
          </Text>
          {checklist.items.map(item => {
            const status = CHECKLIST_STATUS[item.status]
            return (
              <View
                key={item.id}
                className="flex-row items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted p-2.5"
              >
                <Text className="flex-1 text-xs font-medium text-fg">
                  {CHECKLIST_ITEM_LABEL[item.id]}
                </Text>
                <Badge variant={status.tone}>{status.label}</Badge>
              </View>
            )
          })}
        </View>
      ) : null}

      <View className="flex-row items-start gap-2 rounded-lg border border-border bg-surface-muted p-3">
        <Ionicons name="warning" size={16} color={themeColors.danger} />
        <Text className="flex-1 text-[11px] leading-5 text-muted">
          {checklist?.disclaimer ?? DEFAULT_DISCLAIMER}
        </Text>
      </View>

      <SourceDetailModal
        source={selected}
        contractCode={contractCode}
        onClose={() => setSelected(null)}
      />
    </Card>
  )
}
