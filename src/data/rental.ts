import type { Booking, UserProfile } from '@/domain/types'

/** Hồ sơ mặc định trước khi đăng nhập; không phải dữ liệu người dùng thật. */
export const profile: UserProfile = {
  id: 'user-mock-123',
  fullName: 'Nguyễn Minh Anh',
  email: 'minhanh@example.com',
  phone: '0912 345 678',
  kycStatus: 'verified',
}

/** Danh sách lịch hẹn ban đầu; được thay bằng dữ liệu từ API sau khi đồng bộ. */
export const bookings: Booking[] = []
