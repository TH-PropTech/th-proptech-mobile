export const APPLICATIONS_PAGE_SIZE = 3

export interface Page<T> {
  items: T[]
  page: number
  totalPages: number
}

/** Cắt danh sách theo trang (từ 1); trang ngoài khoảng được kéo về trang hợp lệ gần nhất. */
export function paginate<T>(
  list: readonly T[],
  page: number,
  pageSize: number = APPLICATIONS_PAGE_SIZE
): Page<T> {
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(Math.max(1, page), totalPages)
  const start = (current - 1) * pageSize
  return {
    items: list.slice(start, start + pageSize),
    page: current,
    totalPages,
  }
}
