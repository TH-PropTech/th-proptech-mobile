import type { PropertyDetail, UserProfile } from '@/domain/types'

export function isListingOwner(
  property: Pick<PropertyDetail, 'landlord'>,
  user: Pick<UserProfile, 'id'>
): boolean {
  return Boolean(user.id && property.landlord?.id === user.id)
}
