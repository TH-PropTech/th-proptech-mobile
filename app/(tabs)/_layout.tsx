import { LayoutAnimation, Pressable, Text, View } from 'react-native'
import { Tabs, usePathname, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const PRIMARY = '#C65A3A'
const INACTIVE = '#7A6A61'
const BAR_HEIGHT = 60

const tabs = {
  index: { title: 'Trang chủ', icons: ['home-outline', 'home'] },
  explore: { title: 'Khám phá', icons: ['search-outline', 'search'] },
  community: {
    title: 'Cộng đồng',
    icons: ['chatbubbles-outline', 'chatbubbles'],
  },
  journey: { title: 'Hồ sơ thuê', icons: ['receipt-outline', 'receipt'] },
  profile: { title: 'Cá nhân', icons: ['person-outline', 'person'] },
  assistant: { title: 'Trợ lý AI', icons: ['sparkles-outline', 'sparkles'] },
} as const

type TabName = keyof typeof tabs

interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] }
  navigation: {
    emit: (event: {
      type: 'tabPress'
      target: string
      canPreventDefault: true
    }) => { defaultPrevented: boolean }
    navigate: (name: string) => void
  }
}

function TabBar({ state, navigation }: TabBarProps): React.ReactElement {
  const insets = useSafeAreaInsets()
  const focusedKey = state.routes[state.index]?.key

  return (
    <View
      className="flex-row bg-[#FFFDF9]"
      style={{
        height: BAR_HEIGHT + insets.bottom,
        paddingBottom: insets.bottom,
      }}
    >
      {state.routes
        .filter(route => route.name !== 'assistant')
        .map(route => {
          const tab = tabs[route.name as TabName]
          const focused = route.key === focusedKey
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={tab.title}
              accessibilityState={{ selected: focused }}
              className="flex-1 items-center justify-center"
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
                if (focused || event.defaultPrevented) return
                Haptics.selectionAsync()
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut
                )
                navigation.navigate(route.name)
              }}
            >
              <View
                className="items-center justify-center rounded-full"
                style={{ width: 56, height: 30 }}
              >
                <Ionicons
                  name={focused ? tab.icons[1] : tab.icons[0]}
                  size={22}
                  color={focused ? PRIMARY : INACTIVE}
                />
              </View>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: focused
                    ? 'BeVietnamPro_700Bold'
                    : 'BeVietnamPro_500Medium',
                  fontSize: 11,
                  marginTop: 2,
                  color: focused ? PRIMARY : INACTIVE,
                }}
              >
                {tab.title}
              </Text>
            </Pressable>
          )
        })}
    </View>
  )
}

export default function TabLayout(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const pathname = usePathname()

  const isAssistantActive = pathname.includes('/assistant')

  return (
    <View className="flex-1">
      <Tabs
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        tabBar={props => <TabBar {...(props as any)} />}
        screenOptions={{ headerShown: false }}
      >
        {(Object.keys(tabs) as TabName[]).map(name => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: tabs[name].title,
              ...(name === 'assistant' ? { href: null } : {}),
            }}
          />
        ))}
      </Tabs>

      {!isAssistantActive && (
        <Pressable
          onPress={() => router.push('/(tabs)/assistant')}
          accessibilityRole="button"
          accessibilityLabel="Trợ lý AI"
          className="absolute right-5 rounded-full bg-primary items-center justify-center active:opacity-90 z-50"
          style={{
            width: 52,
            height: 52,
            bottom: BAR_HEIGHT + insets.bottom + 14,
            shadowColor: PRIMARY,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <Ionicons name="sparkles" size={24} color="#FFFDF9" />
        </Pressable>
      )}
    </View>
  )
}
