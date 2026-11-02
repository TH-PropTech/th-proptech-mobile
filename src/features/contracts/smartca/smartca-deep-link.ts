import type { SmartCaNativeModule } from './smartca-native-adapter'

/**
 * Chỉ mở app VNPT SmartCA, không đính kèm giao dịch (tránh app báo invalid
 * api khi clientId không khớp). Người dùng tự duyệt hoặc từ chối trong app,
 * còn app này đối soát khi quay lại foreground.
 */
export const SMARTCA_APP_LINK = 'vnptsmartca://smartca.vnpt.vn/'

export function createSmartCaDeepLinkModule(
  openUrl: (url: string) => Promise<unknown>
): SmartCaNativeModule {
  return {
    async open(): Promise<void> {
      try {
        await openUrl(SMARTCA_APP_LINK)
      } catch {
        throw Object.assign(new Error('VNPT SmartCA is not installed'), {
          code: 'SMARTCA_NOT_INSTALLED',
        })
      }
    },
  }
}
