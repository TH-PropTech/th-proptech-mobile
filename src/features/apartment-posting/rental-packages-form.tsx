import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { TextField } from '@/shared/ui/text-field'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { formatVndDigits, sanitizeVndDigits } from '@/shared/lib/format'
import {
  fixedDepositWarning,
  formatVndAmount,
  packageRentWarning,
  rentWarning,
} from './rent-limits'
import {
  choosePrepaidRent,
  clampMoveOutDays,
  CUSTOM_CLAUSES_MAX_LENGTH,
  findPackage,
  getPackageProblems,
  leaseTermsProblem,
  LEASE_TERM_DEFAULTS,
  MOVE_OUT_DEFAULT_DAYS,
  MOVE_OUT_MAX_DAYS,
  MOVE_OUT_MIN_DAYS,
  maxPrepaidMonths,
  PACKAGE_DURATIONS,
  PAYMENT_CYCLES,
  patchPackage,
  resolvePrepaidMonths,
  setDepositType,
  setDepositValue,
  setPrepaidMonths,
  toggleAllowedCycle,
  togglePackage,
  toggleSettlementPolicy,
  updateSettlementPolicy,
  type PackageDuration,
  type PrepaidMode,
  type RentalPackageDraft,
} from './rental-packages'
import { UtilityRatesFields } from './utility-rates-fields'

interface RentalPackagesFormProps {
  packages: RentalPackageDraft[]
  /** Giá thuê của tin (VND), dùng làm giá khởi tạo của gói và để so sánh độ lệch. */
  baseRentVnd: number
  onChange: (packages: RentalPackageDraft[]) => void
}

const PREPAID_MODES: PrepaidMode[] = ['DEFAULT', 'NONE', 'MONTHS', 'FULL']

function prepaidLabel(mode: PrepaidMode, duration: number): string {
  switch (mode) {
    case 'DEFAULT':
      return 'Theo kỳ thanh toán mặc định'
    case 'NONE':
      return 'Chỉ đặt cọc, không trả trước tiền thuê'
    case 'MONTHS':
      return 'Trả trước một số tháng'
    case 'FULL':
      return `Trả trước toàn bộ (${duration} tháng)`
  }
}

function parseOptionalNumber(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const value = Number(raw.replace(',', '.'))
  return Number.isFinite(value) ? value : undefined
}

function Section({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <View className="gap-3 rounded-xl border border-border bg-surface-muted p-3">
      {title ? (
        <Text className="font-semibold text-xs text-fg">{title}</Text>
      ) : null}
      {children}
    </View>
  )
}

function Note({
  children,
  tone = 'muted',
}: {
  children: React.ReactNode
  tone?: 'muted' | 'warning' | 'danger'
}): React.ReactElement {
  const color =
    tone === 'danger'
      ? 'text-danger'
      : tone === 'warning'
        ? 'text-warning'
        : 'text-muted'
  return (
    <Text
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      className={`font-body text-[11px] leading-4 ${color}`}
    >
      {children}
    </Text>
  )
}

export function RentalPackagesForm({
  packages,
  baseRentVnd,
  onChange,
}: RentalPackagesFormProps): React.ReactElement {
  const hasActive = packages.some(p => p.status === 'active')

  return (
    <View className="gap-3" testID="rental-packages-form">
      <View className="gap-1">
        <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
          Gói thuê linh hoạt & Chính sách cọc (Tùy chọn)
        </Text>
        <Note>
          Chủ động thiết lập các gói thời hạn (3, 6, 12, 24 tháng) để tiếp cận
          nhiều đối tượng khách thuê hơn. Luồng thuê: ký hợp đồng số trước, sau
          đó khách đặt cọc.
        </Note>
        <Note>
          Nội dung gói được chốt vào hợp đồng ngay khi khách nộp hồ sơ. Căn chưa
          có đơn thuê: hợp đồng mới lấy theo nội dung đã cập nhật. Căn đã có đơn
          thuê: thay đổi chỉ áp dụng cho các đơn thuê sau, hợp đồng của đơn đã
          tạo giữ nguyên. Chủ nhà cần sửa thì nhân viên là người cập nhật.
        </Note>
      </View>

      {PACKAGE_DURATIONS.map(({ duration, label, badge }) => {
        const pkg = findPackage(packages, duration)
        return (
          <PackageCard
            key={duration}
            duration={duration}
            label={label}
            badge={badge}
            pkg={pkg}
            packages={packages}
            baseRentVnd={baseRentVnd}
            onChange={onChange}
          />
        )
      })}

      {!hasActive ? (
        <Section>
          <Note>
            Nếu bạn không chọn gói cụ thể, hệ thống sẽ tự động tạo một gói chuẩn
            12 tháng từ giá thuê cơ bản bên trên với chính sách cọc 1 tháng.
          </Note>
        </Section>
      ) : null}
    </View>
  )
}

interface PackageCardProps {
  duration: PackageDuration
  label: string
  badge: string | undefined
  pkg: RentalPackageDraft | undefined
  packages: RentalPackageDraft[]
  baseRentVnd: number
  onChange: (packages: RentalPackageDraft[]) => void
}

function PackageCard({
  duration,
  label,
  badge,
  pkg,
  packages,
  baseRentVnd,
  onChange,
}: PackageCardProps): React.ReactElement {
  const enabled = Boolean(pkg)

  return (
    <View
      testID={`package-card-${duration}`}
      className={`gap-3 rounded-2xl border p-4 ${
        enabled ? 'border-primary bg-primary-soft' : 'border-border bg-white'
      }`}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: enabled }}
        onPress={() =>
          onChange(togglePackage(packages, duration, !enabled, baseRentVnd))
        }
        className="min-h-11 flex-row items-center justify-between gap-2"
      >
        <View className="flex-row items-center gap-2">
          <Ionicons
            name={enabled ? 'checkbox' : 'square-outline'}
            size={20}
            color={enabled ? '#C65A3A' : '#A49389'}
          />
          <Text className="font-bold text-xs text-fg">{label}</Text>
        </View>
        {badge ? (
          <Text className="font-semibold text-[10px] text-primary">
            {badge}
          </Text>
        ) : null}
      </Pressable>

      {!enabled || !pkg ? (
        <Note>
          Bật gói này để đặt giá thuê và chính sách cọc riêng cho thời hạn{' '}
          {duration} tháng.
        </Note>
      ) : (
        <PackageDetails
          duration={duration}
          pkg={pkg}
          packages={packages}
          baseRentVnd={baseRentVnd}
          onChange={onChange}
        />
      )}
    </View>
  )
}

interface PackageDetailsProps {
  duration: PackageDuration
  pkg: RentalPackageDraft
  packages: RentalPackageDraft[]
  baseRentVnd: number
  onChange: (packages: RentalPackageDraft[]) => void
}

function PackageDetails({
  duration,
  pkg,
  packages,
  baseRentVnd,
  onChange,
}: PackageDetailsProps): React.ReactElement {
  const patch = (next: Partial<RentalPackageDraft>): void =>
    onChange(patchPackage(packages, duration, next))

  const problems = getPackageProblems(pkg)
  const rentNote =
    !problems.rent &&
    (rentWarning(pkg.monthlyRent) ??
      packageRentWarning(pkg.monthlyRent, baseRentVnd))
  const fixedDeposit =
    pkg.depositPolicy.type === 'FIXED_AMOUNT' ? pkg.depositPolicy.amount : null
  const depositNote =
    fixedDeposit !== null && !problems.deposit
      ? fixedDepositWarning(fixedDeposit, pkg.monthlyRent)
      : null
  const depositVnd =
    pkg.depositPolicy.type === 'MONTHS_OF_RENT'
      ? pkg.monthlyRent * pkg.depositPolicy.months
      : pkg.depositPolicy.amount
  const depositLabel =
    pkg.depositPolicy.type === 'MONTHS_OF_RENT'
      ? `${formatVndAmount(depositVnd)} (${pkg.depositPolicy.months} tháng)`
      : `${formatVndAmount(depositVnd)} (Cố định)`
  const prepaidMonths = resolvePrepaidMonths(pkg.prepaidRent, duration) ?? 0
  const settlement = pkg.settlementPolicy
  const termsProblem = leaseTermsProblem(pkg)
  const clauses = pkg.customClauses ?? ''

  return (
    <View className="gap-3">
      {/* Giá thuê */}
      <View className="gap-1">
        <TextField
          label="Giá thuê (VNĐ/tháng) *"
          placeholder="Ví dụ: 12.500.000"
          keyboardType="numeric"
          testID={`price-input-${duration}`}
          value={formatVndDigits(
            pkg.monthlyRent > 0 ? String(pkg.monthlyRent) : ''
          )}
          onChangeText={text =>
            patch({ monthlyRent: Number(sanitizeVndDigits(text)) || 0 })
          }
          error={problems.rent ?? undefined}
        />
        <Note>= {formatVndAmount(pkg.monthlyRent)}/tháng</Note>
        {rentNote ? <Note tone="warning">{rentNote}</Note> : null}
      </View>

      {/* Tiền cọc */}
      <View className="gap-2">
        <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
          Kiểu tiền cọc
        </Text>
        <View className="flex-row flex-wrap gap-2">
          <ChoiceChip
            label="Theo tháng tiền nhà"
            selected={pkg.depositPolicy.type === 'MONTHS_OF_RENT'}
            onPress={() =>
              onChange(setDepositType(packages, duration, 'MONTHS_OF_RENT'))
            }
          />
          <ChoiceChip
            label="Số tiền cố định"
            selected={pkg.depositPolicy.type === 'FIXED_AMOUNT'}
            onPress={() =>
              onChange(setDepositType(packages, duration, 'FIXED_AMOUNT'))
            }
          />
        </View>
        {pkg.depositPolicy.type === 'MONTHS_OF_RENT' ? (
          <TextField
            label="Số tháng cọc"
            keyboardType="numeric"
            testID={`deposit-val-${duration}`}
            value={String(pkg.depositPolicy.months)}
            onChangeText={text =>
              onChange(
                setDepositValue(
                  packages,
                  duration,
                  parseOptionalNumber(text) ?? 1
                )
              )
            }
            error={problems.deposit ?? undefined}
          />
        ) : (
          <TextField
            label="Tiền cọc (VNĐ)"
            placeholder="Ví dụ: 20.000.000"
            keyboardType="numeric"
            testID={`deposit-val-${duration}`}
            value={formatVndDigits(String(pkg.depositPolicy.amount))}
            onChangeText={text =>
              onChange(
                setDepositValue(
                  packages,
                  duration,
                  Number(sanitizeVndDigits(text)) || 1
                )
              )
            }
            error={problems.deposit ?? undefined}
          />
        )}
        <View className="flex-row items-center gap-1">
          <Ionicons name="shield-checkmark-outline" size={14} color="#4F7A5A" />
          <Text className="flex-1 font-body text-[11px] text-muted">
            Cọc ước tính:{' '}
            <Text className="font-bold text-fg">{depositLabel}</Text>
          </Text>
        </View>
        {depositNote ? <Note tone="warning">{depositNote}</Note> : null}
      </View>

      {/* Tiền thuê trả trước */}
      <Section title="Tiền thuê trả trước khi nhận nhà">
        <Note>
          Quyết định số tiền khách trả khi nhận nhà, ghi vào lịch thanh toán và
          phần tóm tắt hợp đồng.
        </Note>
        <View className="gap-2" testID={`prepaid-rent-${duration}`}>
          {PREPAID_MODES.map(mode => {
            const current = pkg.prepaidRent?.type ?? 'DEFAULT'
            return (
              <Pressable
                key={mode}
                accessibilityRole="radio"
                accessibilityState={{ selected: current === mode }}
                onPress={() =>
                  onChange(choosePrepaidRent(packages, duration, mode))
                }
                className="min-h-9 flex-row items-center gap-2"
              >
                <Ionicons
                  name={
                    current === mode ? 'radio-button-on' : 'radio-button-off'
                  }
                  size={18}
                  color={current === mode ? '#C65A3A' : '#A49389'}
                />
                <Text
                  className={`font-body text-xs ${
                    current === mode ? 'text-fg' : 'text-muted'
                  }`}
                >
                  {prepaidLabel(mode, duration)}
                </Text>
              </Pressable>
            )
          })}
        </View>
        {pkg.prepaidRent?.type === 'MONTHS' ? (
          <TextField
            label={`Số tháng trả trước (tối đa ${maxPrepaidMonths(duration)})`}
            keyboardType="numeric"
            testID={`prepaid-months-${duration}`}
            value={String(pkg.prepaidRent.months)}
            onChangeText={text =>
              onChange(
                setPrepaidMonths(
                  packages,
                  duration,
                  parseOptionalNumber(text) ?? 1
                )
              )
            }
          />
        ) : null}
        {pkg.prepaidRent ? (
          <Note>
            {prepaidMonths === 0
              ? `Khách trả khi nhận nhà: ${formatVndAmount(depositVnd)} (chỉ cọc).`
              : `Khách trả khi nhận nhà: ${formatVndAmount(depositVnd)} cọc + ${formatVndAmount(pkg.monthlyRent * prepaidMonths)} tiền thuê (${prepaidMonths} tháng) = ${formatVndAmount(depositVnd + pkg.monthlyRent * prepaidMonths)}.`}
            {pkg.prepaidRent.type !== 'NONE' && !settlement
              ? ' Bật "Quyết toán nhận nhà" bên dưới để thu khoản này cùng lúc nhận nhà.'
              : ''}
            {pkg.prepaidRent.type === 'NONE'
              ? ' Hãy ghi rõ trong hợp đồng thời điểm thu tiền thuê tháng đầu.'
              : ' Hãy quy định rõ việc hoàn lại hoặc khấu trừ khi chấm dứt hợp đồng sớm.'}
          </Note>
        ) : (
          <Note>
            Chưa chọn: áp dụng kỳ thanh toán đầu theo quy tắc hiện tại.
          </Note>
        )}
      </Section>

      {/* Quyết toán nhận nhà */}
      <Section>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: Boolean(settlement) }}
          testID={`settlement-policy-${duration}`}
          onPress={() =>
            onChange(toggleSettlementPolicy(packages, duration, !settlement))
          }
          className="min-h-9 flex-row items-center gap-2"
        >
          <Ionicons
            name={settlement ? 'checkbox' : 'square-outline'}
            size={18}
            color={settlement ? '#C65A3A' : '#A49389'}
          />
          <Text className="flex-1 font-semibold text-xs text-fg">
            Quyết toán nhận nhà và chọn chu kỳ thanh toán
          </Text>
        </Pressable>
        {settlement ? (
          <View className="gap-3">
            <View className="gap-2">
              <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
                Chu kỳ cho phép
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {PAYMENT_CYCLES.map(cycle => (
                  <ChoiceChip
                    key={cycle}
                    label={`${cycle} tháng`}
                    selected={settlement.allowedPaymentCycles.includes(cycle)}
                    onPress={() =>
                      onChange(
                        updateSettlementPolicy(packages, duration, policy =>
                          toggleAllowedCycle(
                            policy,
                            cycle,
                            !policy.allowedPaymentCycles.includes(cycle)
                          )
                        )
                      )
                    }
                  />
                ))}
              </View>
            </View>
            <View className="gap-2">
              <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
                Chu kỳ mặc định
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {settlement.allowedPaymentCycles.map(cycle => (
                  <ChoiceChip
                    key={cycle}
                    label={`${cycle} tháng`}
                    selected={settlement.defaultPaymentCycle === cycle}
                    onPress={() =>
                      onChange(
                        updateSettlementPolicy(packages, duration, policy => ({
                          ...policy,
                          defaultPaymentCycle: cycle,
                        }))
                      )
                    }
                  />
                ))}
              </View>
            </View>
            <TextField
              label="Cọc giữ chỗ (% cọc bảo đảm)"
              keyboardType="numeric"
              value={String(
                settlement.holdingDeposit?.type === 'PERCENT_OF_SECURITY'
                  ? settlement.holdingDeposit.percent
                  : 30
              )}
              onChangeText={text =>
                onChange(
                  updateSettlementPolicy(packages, duration, policy => ({
                    ...policy,
                    holdingDeposit: {
                      type: 'PERCENT_OF_SECURITY',
                      percent: Math.min(
                        100,
                        Math.max(1, Math.round(Number(text)) || 1)
                      ),
                    },
                  }))
                )
              }
            />
            <TextField
              label="Hạn thanh toán trước ngày nhận nhà (ngày)"
              keyboardType="numeric"
              value={String(settlement.firstPaymentDueOffsetDays)}
              onChangeText={text =>
                onChange(
                  updateSettlementPolicy(packages, duration, policy => ({
                    ...policy,
                    firstPaymentDueOffsetDays: Math.min(
                      15,
                      Math.max(0, Math.round(Number(text)) || 0)
                    ),
                  }))
                )
              }
            />
            <Note>
              Kỳ đầu:{' '}
              {formatVndAmount(
                pkg.monthlyRent *
                  (pkg.prepaidRent
                    ? prepaidMonths
                    : settlement.defaultPaymentCycle)
              )}{' '}
              thuê + bù cọc được tính khi gửi hồ sơ.
            </Note>
          </View>
        ) : null}
      </Section>

      {/* Số ngày phản hồi khi trả nhà */}
      <Section>
        <TextField
          label="Số ngày khách có để phản hồi khi trả nhà"
          keyboardType="numeric"
          testID={`move-out-response-days-${duration}`}
          value={String(
            pkg.moveOutPolicy?.responseDays ?? MOVE_OUT_DEFAULT_DAYS
          )}
          onChangeText={text =>
            patch({
              moveOutPolicy: {
                responseDays: clampMoveOutDays(Number(text)),
              },
            })
          }
          hint={`Từ ${MOVE_OUT_MIN_DAYS} đến ${MOVE_OUT_MAX_DAYS} ngày, tính cả ngày nghỉ.`}
        />
        <Note>
          Khi khách trả nhà, bạn lập biên bản trả nhà rồi bảng khấu trừ cọc.
          Khách có số ngày này để đồng ý hoặc phản đối. Nếu khách không phản hồi
          trong hạn, nội dung được xem là đã đồng ý. Số ngày được ghi vào điều
          Bàn giao và hoàn trả nhà ở thuê của hợp đồng (khoản 3 và 4).
        </Note>
      </Section>

      {/* Điều khoản hợp đồng do chủ nhà đặt */}
      <Section title="Điều khoản hợp đồng do bạn đặt">
        <TextField
          label="Ngày thanh toán hằng tháng"
          keyboardType="numeric"
          placeholder={String(LEASE_TERM_DEFAULTS.paymentDay)}
          testID={`payment-day-${duration}`}
          value={pkg.paymentDay !== undefined ? String(pkg.paymentDay) : ''}
          onChangeText={text =>
            patch({ paymentDay: parseOptionalNumber(text) })
          }
        />
        <TextField
          label="Lãi phạt chậm đóng (%/năm)"
          keyboardType="decimal-pad"
          placeholder={String(LEASE_TERM_DEFAULTS.latePenaltyRate)}
          testID={`late-penalty-rate-${duration}`}
          value={
            pkg.latePenaltyRate !== undefined ? String(pkg.latePenaltyRate) : ''
          }
          onChangeText={text =>
            patch({ latePenaltyRate: parseOptionalNumber(text) })
          }
        />
        <TextField
          label="Báo trước khi chấm dứt (ngày)"
          keyboardType="numeric"
          placeholder={String(LEASE_TERM_DEFAULTS.terminationNoticeDays)}
          testID={`termination-notice-days-${duration}`}
          value={
            pkg.terminationNoticeDays !== undefined
              ? String(pkg.terminationNoticeDays)
              : ''
          }
          onChangeText={text =>
            patch({ terminationNoticeDays: parseOptionalNumber(text) })
          }
        />
        <UtilityRatesFields
          duration={duration}
          rates={pkg.utilityRates}
          onChange={utilityRates => patch({ utilityRates })}
        />
        <TextField
          label="Điều khoản riêng của chủ nhà"
          placeholder="Ví dụ: không nuôi thú cưng, giờ yên tĩnh 22:00 đến 06:00."
          multiline
          numberOfLines={3}
          maxLength={CUSTOM_CLAUSES_MAX_LENGTH}
          testID={`custom-clauses-${duration}`}
          value={clauses}
          onChangeText={text => patch({ customClauses: text })}
        />
        {termsProblem ? <Note tone="danger">{termsProblem}</Note> : null}
        <Note>
          Còn {CUSTOM_CLAUSES_MAX_LENGTH - clauses.length} ký tự. Nội dung này
          hiện thành phụ lục riêng của hợp đồng, không thay đổi 12 điều bắt
          buộc, và khách xem được trước khi nộp hồ sơ. Để trống nếu không cần.
        </Note>
      </Section>
    </View>
  )
}
