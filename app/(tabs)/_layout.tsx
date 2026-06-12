import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const tabIcons = {
  index: ['home-outline', 'home'],
  explore: ['search-outline', 'search'],
  journey: ['receipt-outline', 'receipt'],
  assistant: ['sparkles-outline', 'sparkles'],
  profile: ['person-outline', 'person'],
} as const

export default function TabLayout(): React.ReactElement {
  const insets = useSafeAreaInsets()

  return (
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
            title:
              name === 'index'
                ? 'Trang chủ'
                : name === 'explore'
                  ? 'Khám phá'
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
  )
}
