import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { Badge } from '@/shared/ui/badge'
import { RentalBill } from './types'
import { BillReceiptSheet } from './components/bill-receipt-sheet'
import { formatDate } from '@/shared/lib/format'
import {
  filterBillsByContract,
  isBillOverdue,
  listBillContracts,
  sortBills,
  summarizeBills,
} from './lib/bills-summary'

export interface TabBillsProps {
  role: 'tenant' | 'landlord'
  bills: RentalBill[]
  firstMonthPaid: boolean
  activeContract?: { monthlyRent?: number; deposit?: number } | null
  failedContracts?: { id: string; name: string }[]
  onRetryBills?: () => void
}

const formatVnd = (amount: number): string =>
  `${amount.toLocaleString('vi-VN')} VND`

export function TabBills({
  role,
  bills,
  firstMonthPaid,
  activeContract,
  failedContracts = [],
  onRetryBills,
}: TabBillsProps): React.ReactElement {
  const [scope, setScope] = React.useState<string>('all')
  const billContracts = React.useMemo(() => listBillContracts(bills), [bills])
  const multi = role === 'tenant' && billContracts.length > 1
  const activeScope = billContracts.some(c => c.id === scope) ? scope : 'all'
  const scopedBills = React.useMemo(
    () => filterBillsByContract(bills, activeScope),
    [bills, activeScope]
  )
  const sortedBills = React.useMemo(() => sortBills(scopedBills), [scopedBills])
  const summary = React.useMemo(
    () => summarizeBills(scopedBills),
    [scopedBills]
  )
  const [receiptBill, setReceiptBill] = React.useState<RentalBill | null>(null)
  // Mã hợp đồng chỉ có nghĩa khi phạm vi đang xem là đúng một hợp đồng.
  const contractCode =
    role === 'tenant' && (!multi || activeScope !== 'all')
      ? scopedBills.find(b => b.contractCode)?.contractCode
      : undefined
  const scopeNote = [
    multi && activeScope === 'all'
      ? `Tổng của tất cả ${billContracts.length} căn`
      : '',
    failedContracts.length > 0
      ? `Chưa gồm ${failedContracts.map(c => c.name).join(', ')} (không tải được)`
      : '',
  ]
    .filter(Boolean)
    .join(' • ')

  return (
    <View className="gap-4">
      {role === 'tenant' && bills.length > 0 && (
        <View className="gap-2">
          <View className="flex-row gap-3">
            <View className="flex-1 bg-white border border-border rounded-2xl p-4 gap-1">
              <Text className="text-[11px] font-semibold uppercase text-muted">
                Cần thanh toán
              </Text>
              {summary.unpaidCount > 0 ? (
                <>
                  <Text className="font-display font-bold text-base text-fg">
                    {formatVnd(summary.unpaidTotal)}
                  </Text>
                  <Text className="text-[11px] text-muted">
                    {summary.unpaidCount} hóa đơn
                    {summary.nextDueDate
                      ? ` • Hạn ${formatDate(summary.nextDueDate)}`
                      : ''}
                  </Text>
                </>
              ) : (
                <Text className="text-xs font-medium text-fg pt-1">
                  Không có khoản cần thanh toán
                </Text>
              )}
            </View>
            <View className="flex-1 bg-white border border-border rounded-2xl p-4 gap-1">
              <Text className="text-[11px] font-semibold uppercase text-muted">
                Đã thanh toán
              </Text>
              <Text className="font-display font-bold text-base text-fg">
                {formatVnd(summary.paidTotal)}
              </Text>
              <Text className="text-[11px] text-muted">
                {summary.paidCount} hóa đơn
              </Text>
            </View>
          </View>
          {scopeNote ? (
            <Text className="text-[11px] text-muted px-1">{scopeNote}</Text>
          ) : null}
        </View>
      )}

      {role === 'tenant' && failedContracts.length > 0 && onRetryBills ? (
        <View
          accessibilityRole="alert"
          className="bg-white border border-border rounded-2xl p-3 gap-2"
        >
          <Text className="text-xs text-fg">
            Không tải được hóa đơn của{' '}
            {failedContracts.map(c => c.name).join(', ')}.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onRetryBills}
            className="self-start rounded-xl border border-border bg-surface px-4 py-2 min-h-[44px] justify-center active:bg-surface-muted"
          >
            <Text className="font-display text-xs text-fg">Thử lại</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Transactions List */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <View>
          <Text className="font-display font-bold text-sm text-fg">
            {role === 'tenant'
              ? 'Hóa đơn & thanh toán'
              : 'Khoản thu & dòng tiền'}
          </Text>
          <Text className="text-[11px] text-muted mt-0.5">
            Thanh toán được xử lý an toàn qua cổng thanh toán Ví Mộc
          </Text>
          {contractCode ? (
            <Text className="text-[11px] text-muted mt-1">
              Hợp đồng{' '}
              <Text selectable className="font-mono text-fg">
                {contractCode}
              </Text>
            </Text>
          ) : null}
        </View>

        {multi ? (
          <View
            accessibilityRole="tablist"
            className="flex-row flex-wrap gap-2"
          >
            {[{ id: 'all', name: 'Tất cả' }, ...billContracts].map(c => (
              <Pressable
                key={c.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeScope === c.id }}
                onPress={() => setScope(c.id)}
                className={`rounded-full border px-4 py-2 min-h-[44px] justify-center ${
                  activeScope === c.id
                    ? 'border-primary bg-primary'
                    : 'border-border bg-white'
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    activeScope === c.id ? 'text-white' : 'text-muted'
                  }`}
                >
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View className="gap-2.5">
          {role === 'tenant' ? (
            bills.length === 0 ? (
              <View className="py-6 border border-dashed border-border rounded-xl items-center justify-center p-3 bg-surface-muted/10">
                <Text className="text-xs text-muted">
                  Chưa có hóa đơn nào cần thanh toán
                </Text>
              </View>
            ) : (
              sortedBills.map(b => (
                <View
                  key={b.id}
                  className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50"
                >
                  <View className="flex-1 pr-2 gap-1">
                    <Text className="font-semibold text-xs text-fg">
                      {b.title}
                    </Text>
                    {multi && b.propertyName ? (
                      <Text className="text-[11px] text-muted">
                        {b.propertyName}
                      </Text>
                    ) : null}
                    <Text className="text-[11px] text-muted">
                      Hạn:{' '}
                      {b.dueDate.includes('T') || b.dueDate.includes('-')
                        ? formatDate(b.dueDate)
                        : b.dueDate}
                    </Text>
                  </View>
                  <View className="items-end gap-1.5">
                    <Text className="font-bold text-xs text-fg">
                      {b.amount.toLocaleString('vi-VN')} VND
                    </Text>
                    <Badge
                      variant={
                        b.status === 'paid'
                          ? 'success'
                          : isBillOverdue(b)
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {b.status === 'paid'
                        ? 'Đã thanh toán'
                        : isBillOverdue(b)
                          ? 'Quá hạn thanh toán'
                          : 'Chưa thanh toán'}
                    </Badge>
                    {b.status === 'paid' && b.txHash ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setReceiptBill(b)}
                        className="rounded-xl border border-border bg-surface px-4 py-2 min-h-[44px] justify-center active:bg-surface-muted"
                      >
                        <Text className="font-display text-xs text-fg">
                          Biên nhận
                        </Text>
                      </Pressable>
                    ) : null}
                    {b.status === 'unpaid' && b.contractId ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          router.push(`/contracts/${b.contractId}` as Href)
                        }
                        className="bg-primary rounded-xl px-4 py-2 min-h-[44px] justify-center active:opacity-80"
                      >
                        <Text className="font-display text-xs text-white">
                          Thanh toán
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))
            )
          ) : (
            <>
              {/* Landlord Income list */}
              {activeContract ? (
                <>
                  <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-xs text-fg">
                        Tiền cọc giữ chỗ (
                        {activeContract.deposit ? 'Đã nhận' : 'Chờ khách nộp'})
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        Đã lưu trữ an toàn, không thể chỉnh sửa
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="font-bold text-xs text-fg">
                        {(activeContract.deposit || 0).toLocaleString('vi-VN')}{' '}
                        VND
                      </Text>
                      <Badge variant="success">Đã ghi nhận</Badge>
                    </View>
                  </View>

                  <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-xs text-fg">
                        Tiền thuê nhà tháng đầu
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        {firstMonthPaid
                          ? 'Giao dịch hoàn tất'
                          : 'Đang chờ đóng'}
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="font-bold text-xs text-fg">
                        {(activeContract.monthlyRent || 0).toLocaleString(
                          'vi-VN'
                        )}{' '}
                        VND
                      </Text>
                      <Badge variant={firstMonthPaid ? 'success' : 'warning'}>
                        {firstMonthPaid ? 'Đã nhận' : 'Chờ đóng'}
                      </Badge>
                    </View>
                  </View>
                </>
              ) : (
                <View className="py-6 border border-dashed border-border rounded-xl items-center justify-center p-3 bg-surface-muted/10">
                  <Text className="text-xs text-muted">
                    Chưa có khoản thu nào phát sinh
                  </Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>
      <BillReceiptSheet
        bill={receiptBill}
        onClose={() => setReceiptBill(null)}
      />
    </View>
  )
}
