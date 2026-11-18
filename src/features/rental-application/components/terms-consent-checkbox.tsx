import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { resolveWebUrl } from '@/shared/lib/web-url'
import type { MobileRentalTermsRef } from '../api/rental-application-api'

interface TermsConsentCheckboxProps {
  terms: MobileRentalTermsRef
  checked: boolean
  onToggle: () => void
}

const OPEN_FAILED_MESSAGE =
  'Không mở được trang điều khoản. Vui lòng xem điều khoản trên website.'

/** Explicit rental terms consent, matching the web apply dialog. [uc_customer_contract] */
export function TermsConsentCheckbox({
  terms,
  checked,
  onToggle,
}: TermsConsentCheckboxProps): React.JSX.Element {
  const [openFailed, setOpenFailed] = useState(false)

  const openTerms = async (): Promise<void> => {
    const target = resolveWebUrl(terms.url)
    try {
      if (!target) throw new Error('TERMS_URL_UNRESOLVED')
      await Linking.openURL(target)
      setOpenFailed(false)
    } catch {
      setOpenFailed(true)
    }
  }

  return (
    <View className="gap-1">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="Đồng ý Điều khoản dịch vụ thuê"
        accessibilityState={{ checked }}
        onPress={onToggle}
        className="min-h-11 flex-row gap-2"
      >
        <Ionicons
          name={checked ? 'checkbox' : 'square-outline'}
          size={22}
          color={themeColors.primary}
        />
        <Text className="flex-1 text-sm text-fg">
          Tôi đồng ý Điều khoản dịch vụ thuê (phiên bản {terms.version}).
        </Text>
      </Pressable>
      {terms.url ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void openTerms()}
          className="min-h-11 justify-center pl-8"
        >
          <Text className="text-sm font-semibold text-primary underline">
            Xem điều khoản
          </Text>
        </Pressable>
      ) : null}
      {openFailed ? (
        <Text accessibilityRole="alert" className="pl-8 text-xs text-danger">
          {OPEN_FAILED_MESSAGE}
        </Text>
      ) : null}
    </View>
  )
}
