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
    priceMonthly: Number(formData.priceMonthly),
    area: Number(formData.area),
    bedrooms: Number(formData.bedrooms),
    bathrooms: Number(formData.bathrooms),
    gallery: uploadedUrls,
  }
}
