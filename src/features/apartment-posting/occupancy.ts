/** Phản chiếu frontend/src/features/apartment-posting/model/occupancy.ts. */
export const REFERENCE_AREA_PER_PERSON = 8
export const MAX_OCCUPANTS_LIMIT = 20
const MAX_PEOPLE_PER_BEDROOM = 2

export const MAX_OCCUPANTS_ERROR = 'Số người ở tối đa phải từ 1 đến 20.'

export const RESIDENCE_AREA_NOTE =
  'Mức 8 m² sàn mỗi người là điều kiện của đăng ký thường trú tại chỗ ở thuê, mượn (Điều 20 khoản 3 điểm b Luật Cư trú 2020). Thủ tục đăng ký tạm trú trên Cổng Dịch vụ công của Bộ Công an không có điều kiện diện tích tối thiểu. Số người ở tối đa do Chủ nhà đặt cho căn hộ; mức 8 m² chỉ để tham khảo.'

/** Nhỏ hơn giữa diện tích / 8 m² và 2 người mỗi phòng ngủ, tối thiểu 1; null khi thiếu dữ liệu. */
export function suggestMaxOccupants(
  area: number,
  bedrooms: number
): number | null {
  if (!Number.isFinite(area) || area <= 0) return null
  if (!Number.isFinite(bedrooms) || bedrooms < 0) return null
  const suggested = Math.min(
    Math.floor(area / REFERENCE_AREA_PER_PERSON),
    MAX_PEOPLE_PER_BEDROOM * bedrooms
  )
  return Math.min(Math.max(suggested, 1), MAX_OCCUPANTS_LIMIT)
}

/** Để trống là hợp lệ (theo cấu hình luồng thuê); nhập thì phải là số nguyên 1–20. */
export function maxOccupantsError(raw: string): string | null {
  if (raw.trim() === '') return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= 1 && value <= MAX_OCCUPANTS_LIMIT
    ? null
    : MAX_OCCUPANTS_ERROR
}
