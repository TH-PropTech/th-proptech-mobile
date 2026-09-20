// Người dùng nhập giá theo "triệu/tháng"; backend (và form web) lưu VND.
const VND_PER_MILLION = 1_000_000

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
}

export function buildListingPayload<T extends ListingFormFields>(
  formData: T,
  uploadedUrls: string[]
): Omit<T, 'priceMonthly' | 'area' | 'bedrooms' | 'bathrooms'> & {
  priceMonthly: number
  area: number
  bedrooms: number
  bathrooms: number
  gallery: string[]
} {
  return {
    ...formData,
    address: formData.address || formData.street,
    location:
      formData.location ||
      `${formData.street}, ${formData.ward}, ${formData.district}, ${formData.city}`,
    priceMonthly: Math.round(Number(formData.priceMonthly) * VND_PER_MILLION),
    area: Number(formData.area),
    bedrooms: Number(formData.bedrooms),
    bathrooms: Number(formData.bathrooms),
    gallery: uploadedUrls,
  }
}
