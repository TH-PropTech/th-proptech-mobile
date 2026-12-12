import type { RentalBill } from '../types'

export interface BillsSummary {
  unpaidTotal: number
  unpaidCount: number
  /** Hạn gần nhất (ISO) trong các hóa đơn chưa trả có ngày cụ thể; null nếu không có. */
  nextDueDate: string | null
  paidTotal: number
  paidCount: number
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/

function dueTime(bill: RentalBill): number {
  if (!ISO_DATE.test(bill.dueDate)) return Number.POSITIVE_INFINITY
  const t = Date.parse(bill.dueDate)
  return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t
}

/** Chưa trả trước đã trả; chưa trả theo hạn tăng dần, hạn dạng văn bản xếp sau ngày cụ thể. */
export function sortBills(bills: readonly RentalBill[]): RentalBill[] {
  return bills
    .map((bill, index) => ({ bill, index }))
    .sort((a, b) => {
      const unpaidA = a.bill.status === 'unpaid'
      const unpaidB = b.bill.status === 'unpaid'
      if (unpaidA !== unpaidB) return unpaidA ? -1 : 1
      if (unpaidA) {
        const diff = dueTime(a.bill) - dueTime(b.bill)
        if (diff !== 0 && !Number.isNaN(diff)) return diff
      }
      return a.index - b.index
    })
    .map(({ bill }) => bill)
}

export function summarizeBills(bills: readonly RentalBill[]): BillsSummary {
  const unpaid = bills.filter(b => b.status === 'unpaid')
  const paid = bills.filter(b => b.status === 'paid')
  const dated = unpaid.filter(b => Number.isFinite(dueTime(b)))
  const next = [...dated].sort((a, b) => dueTime(a) - dueTime(b))[0]
  return {
    unpaidTotal: unpaid.reduce((sum, b) => sum + b.amount, 0),
    unpaidCount: unpaid.length,
    nextDueDate: next ? next.dueDate : null,
    paidTotal: paid.reduce((sum, b) => sum + b.amount, 0),
    paidCount: paid.length,
  }
}

/** Quá hạn = chưa trả và hạn là ngày cụ thể đã qua (trước 00:00 hôm nay). */
export function isBillOverdue(
  bill: RentalBill,
  now: Date = new Date()
): boolean {
  if (bill.status !== 'unpaid' || !ISO_DATE.test(bill.dueDate)) return false
  const due = Date.parse(bill.dueDate)
  if (Number.isNaN(due)) return false
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  return due < startOfToday.getTime()
}
