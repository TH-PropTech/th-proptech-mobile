export const env = {
  kycDemoMaintenanceMode:
    process.env.EXPO_PUBLIC_KYC_DEMO_MAINTENANCE_MODE === 'true',
} as const
