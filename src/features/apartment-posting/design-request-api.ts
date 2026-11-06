import { apiClient } from '@/shared/api/api-client'

export const DESIGN_BRIEF_MAX = 2000

export interface CreateDesignRequestInput {
  apartmentId: string
  kind: 'create'
  brief: string
}

/** Chủ nhà gửi yêu cầu dựng thiết kế 3D cho tin vừa đăng (như web: POST /design-requests). */
export function createDesignRequest(
  input: CreateDesignRequestInput
): Promise<unknown> {
  return apiClient.post<unknown>('/design-requests', input)
}

export const DESIGN_REQUEST_FAILED_MESSAGE =
  'Đã đăng tin nhưng chưa gửi được yêu cầu thiết kế 3D. Bạn có thể gửi lại trong tab Tin đăng.'

/**
 * Sau khi tạo tin: gửi yêu cầu thiết kế nếu chủ nhà bật và có mô tả.
 * Trả về true khi lỗi (để hiện cảnh báo); không bao giờ ném lỗi nên không làm hỏng việc đăng tin.
 */
export async function sendDesignRequestAfterCreate(
  apartmentId: string,
  wantsDesign: boolean,
  brief: string
): Promise<{ failed: boolean }> {
  const trimmed = brief.trim()
  if (!wantsDesign || !trimmed) return { failed: false }
  try {
    await createDesignRequest({ apartmentId, kind: 'create', brief: trimmed })
    return { failed: false }
  } catch (err: unknown) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Design request failed:', err)
    }
    return { failed: true }
  }
}
