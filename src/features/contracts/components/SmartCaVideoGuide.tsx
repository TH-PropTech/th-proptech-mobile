import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { themeColors } from '@/shared/config/theme'
import {
  buildVideoHtml,
  SMARTCA_GUIDE_VIDEOS,
  type SmartCaGuideVideo,
} from '../lib/smartca-guide-videos'

/** Thẻ video hướng dẫn ký số VNPT SmartCA; mỗi video mở trong một màn hình phát riêng. */
export function SmartCaVideoGuide(): React.ReactElement {
  const [playing, setPlaying] = useState<SmartCaGuideVideo | null>(null)

  return (
    <View className="gap-2">
      <Text className="text-xs font-bold text-fg">Video hướng dẫn ký số</Text>
      {SMARTCA_GUIDE_VIDEOS.map(video => (
        <Pressable
          key={video.id}
          accessibilityRole="button"
          accessibilityLabel={`Xem video: ${video.title}`}
          onPress={() => setPlaying(video)}
          className="min-h-12 flex-row items-center gap-3 rounded-xl border border-border bg-surface-muted px-3 py-2"
        >
          <Ionicons name="play-circle" size={28} color={themeColors.primary} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-fg">{video.title}</Text>
            <Text className="text-[11px] text-muted">{video.note}</Text>
          </View>
        </Pressable>
      ))}
      <Modal
        visible={playing !== null}
        animationType="slide"
        onRequestClose={() => setPlaying(null)}
      >
        <View className="flex-1 bg-black">
          <View className="flex-row items-center justify-between gap-3 px-4 pb-2 pt-12">
            <Text className="flex-1 text-sm font-bold text-white">
              {playing?.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng video"
              onPress={() => setPlaying(null)}
              className="h-11 w-11 items-center justify-center rounded-full bg-white/20"
            >
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </View>
          {playing ? (
            <WebView
              source={{ html: buildVideoHtml(playing.src) }}
              originWhitelist={['*']}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              style={{ flex: 1, backgroundColor: '#000' }}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  )
}
