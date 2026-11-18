export const env = {
  kycDemoMaintenanceMode:
    process.env.EXPO_PUBLIC_KYC_DEMO_MAINTENANCE_MODE === 'true',
  /** Địa chỉ website, dùng để mở các trang web từ đường dẫn tương đối của backend. */
  webUrl: process.env.EXPO_PUBLIC_WEB_URL ?? '',
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? '',
} as const
