import type { MoveOutHandover, RecordMoveOutInput } from '../api/move-out-api'
import { parseRefundDate, toDateText } from './deduction-statement-state'

export const MOVE_OUT_MAX_ITEMS = 100

export type MoveOutItemCondition = 'good' | 'damaged' | 'missing'

/** Dòng thiết bị, nội thất đang nhập: số lượng giữ dạng chuỗi để sửa từng ký tự. */
export interface MoveOutItemDraft {
  name: string
  quantity: string
  condition: MoveOutItemCondition
  note: string
}

export interface MoveOutExtraDraft {
  /** `yyyy-mm-dd`: ngày khách trả nhà. */
  handedBackAt: string
  items: MoveOutItemDraft[]
}

export const EMPTY_ITEM: MoveOutItemDraft = {
  name: '',
  quantity: '1',
  condition: 'good',
  note: '',
}

/** Bản nháp ban đầu: hôm nay và danh mục trống, hoặc điền sẵn từ biên bản đang sửa. */
export function initialExtraDraft(
  handover: MoveOutHandover | null,
  now: Date = new Date()
): MoveOutExtraDraft {
  if (!handover) return { handedBackAt: toDateText(now), items: [] }
  return {
    handedBackAt: toDateText(new Date(handover.handedBackAt)),
    items: handover.inventoryItems.map(item => ({
      name: item.name,
      quantity: String(item.quantity),
      condition: item.condition,
      note: item.note ?? '',
    })),
  }
}

export type MoveOutExtraProblem =
  | 'invalid-date'
  | 'before-move-in'
  | 'incomplete-item'
  | null

/**
 * Ngày trả nhà phải là ngày thật, không sau hôm nay và không trước ngày nhận nhà (so theo
 * ngày, như backend); mỗi món cần tên và số lượng nguyên từ 1.
 */
export function moveOutExtraProblem(
  draft: MoveOutExtraDraft,
  now: Date,
  moveInHandedOverAt?: string | null
): MoveOutExtraProblem {
  if (!parseRefundDate(draft.handedBackAt, now)) return 'invalid-date'
  if (
    moveInHandedOverAt &&
    draft.handedBackAt.trim() < toDateText(new Date(moveInHandedOverAt))
  ) {
    return 'before-move-in'
  }
  const incomplete = draft.items.some(item => {
    const quantity = Number(item.quantity)
    return !item.name.trim() || !Number.isInteger(quantity) || quantity < 1
  })
  return incomplete ? 'incomplete-item' : null
}

/** Phần ngày và danh mục của yêu cầu ghi biên bản; chỉ gọi khi `moveOutExtraProblem` trả null. */
export function toRecordExtra(
  draft: MoveOutExtraDraft,
  now: Date
): Pick<RecordMoveOutInput, 'handedBackAt' | 'inventoryItems'> {
  return {
    handedBackAt: parseRefundDate(draft.handedBackAt, now) ?? now.toISOString(),
    inventoryItems: draft.items.map(item => {
      const note = item.note.trim()
      return {
        name: item.name.trim(),
        quantity: Number(item.quantity),
        condition: item.condition,
        ...(note ? { note } : {}),
      }
    }),
  }
}
