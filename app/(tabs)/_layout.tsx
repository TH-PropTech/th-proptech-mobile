import { Pressable, View } from 'react-native'
import { Tabs, usePathname, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const tabIcons = {
  index: ['home-outline', 'home'],
  explore: ['search-outline', 'search'],
  community: ['chatbubbles-outline', 'chatbubbles'],
  journey: ['receipt-outline', 'receipt'],
  assistant: ['sparkles-outline', 'sparkles'],
  profile: ['person-outline', 'person'],
} as const

export default function TabLayout(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const pathname = usePathname()

  const isAssistantActive = pathname.includes('/assistant')

  return (
    <View className="flex-1">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#C65A3A',
          tabBarInactiveTintColor: '#7A6A61',
          tabBarLabelStyle: {
            fontFamily: 'BeVietnamPro_600SemiBold',
            fontSize: 10,
          },
          tabBarStyle: {
            height: insets.bottom > 0 ? 52 + insets.bottom : 62,
            paddingBottom: insets.bottom > 0 ? insets.bottom - 4 : 8,
            paddingTop: 8,
            backgroundColor: '#FFFDF9',
            borderTopColor: '#E3D8D0',
          },
        }}
      >
        {Object.entries(tabIcons).map(([name, icons]) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              ...(name === 'assistant' ? { href: null } : {}),
              title:
                name === 'index'
                  ? 'Trang chủ'
                  : name === 'explore'
                    ? 'Khám phá'
                    : name === 'community'
                      ? 'Cộng đồng'
                      : name === 'journey'
                        ? 'Hồ sơ thuê'
                        : name === 'assistant'
                          ? 'Trợ lý AI'
                          : 'Cá nhân',
              tabBarIcon: ({ color, focused, size }) => (
                <Ionicons
                  name={focused ? icons[1] : icons[0]}
                  color={color}
                  size={size}
                />
              ),
            }}
          />
        ))}
      </Tabs>

      {!isAssistantActive && (
        <Pressable
          onPress={() => router.push('/(tabs)/assistant')}
          className="absolute right-5 rounded-full bg-primary items-center justify-center shadow-lg active:opacity-90 z-50"
          style={{
            width: 52,
            height: 52,
            bottom: insets.bottom > 0 ? insets.bottom + 65 : 75,
            shadowColor: '#C65A3A',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <Ionicons name="chatbubble-ellipses" size={24} color="#FFFDF9" />
        </Pressable>
      )}
    </View>
  )
}
