import { useCallback, useState } from 'react'
import { RefreshControl, type RefreshControlProps } from 'react-native'
import { themeColors } from '@/shared/config/theme'

/** Pull-to-refresh control with the spinner shown until `load` settles (a failed load never leaves it spinning). */
export function usePullRefresh(
  load: () => Promise<unknown> | void
): React.ReactElement<RefreshControlProps> {
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = useCallback(async (): Promise<void> => {
    setRefreshing(true)
    try {
      await load()
    } catch {
      // The screen shows its own error state; the spinner must still stop.
    } finally {
      setRefreshing(false)
    }
  }, [load])

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
      tintColor={themeColors.primary}
      colors={[themeColors.primary]}
    />
  )
}
