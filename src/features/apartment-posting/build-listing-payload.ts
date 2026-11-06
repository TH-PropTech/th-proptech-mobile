import {
  ensureRentalPackagesFallback,
  toApiPackages,
  type RentalPackageDraft,
} from './rental-packages'

// Người dùng nhập giá bằng VND đầy đủ (chuỗi chữ số), khớp backend.
interface ListingFormFields {
  city: string
  district: string
  ward: string
  street: string
  address: string
  location: string
  priceMonthly: string
  area: string
  bedrooms: string
  bathrooms: string
  maxOccupants?: string
  ownershipCertificate?: string
  rentalPackages?: RentalPackageDraft[]
}

type ListingPayload<T> = Omit<
  T,
  | 'priceMonthly'
  | 'area'
  | 'bedrooms'
  | 'bathrooms'
  | 'maxOccupants'
  | 'rentalPackages'
  | 'ownershipCertificate'
> & {
  ownershipCertificate?: string
  maxOccupants?: number
  priceMonthly: number
  area: number
  bedrooms: number
  bathrooms: number
  gallery: string[]
  rentalPackages: Record<string, unknown>[]
}

export function buildListingPayload<T extends ListingFormFields>(
  formData: T,
  uploadedUrls: string[]
): ListingPayload<T> {
  const priceMonthly = Number(formData.priceMonthly)
  const { ownershipCertificate, rentalPackages, maxOccupants, ...rest } =
    formData
  const certificate = ownershipCertificate?.trim()
  // Để trống thì không gửi (theo cấu hình luồng thuê của chủ nhà), như web.
  const occupants = maxOccupants?.trim() ? Number(maxOccupants) : undefined
  return {
    ...rest,
    address: formData.address || formData.street,
    location:
      formData.location ||
      `${formData.street}, ${formData.ward}, ${formData.district}, ${formData.city}`,
    priceMonthly,
    ...(certificate ? { ownershipCertificate: certificate } : {}),
    ...(occupants !== undefined ? { maxOccupants: occupants } : {}),
    area: Number(formData.area),
    bedrooms: Number(formData.bedrooms),
    bathrooms: Number(formData.bathrooms),
    gallery: uploadedUrls,
    // Không chọn gói nào thì tạo gói chuẩn 12 tháng từ giá thuê của tin, như web.
    rentalPackages: toApiPackages(
      ensureRentalPackagesFallback(priceMonthly, rentalPackages)
    ),
  } as ListingPayload<T>
}
