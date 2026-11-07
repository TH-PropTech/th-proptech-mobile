import type { PropertyDetail, UserProfile } from '@/domain/types'

/** Chủ nhà không được yêu thích căn hộ của chính mình. */
export function isOwnListing(
  property: Pick<PropertyDetail, 'landlord'>,
  user: Pick<UserProfile, 'id'>
): boolean {
  return Boolean(user.id) && property.landlord?.id === user.id
}
