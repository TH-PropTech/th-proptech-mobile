import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { ProjectDetail } from '@/domain/types'
import { Badge } from '@/shared/ui/badge'

interface ProjectCardProps {
  project: ProjectDetail
  onPress: () => void
}

export function ProjectCard({
  project,
  onPress,
}: ProjectCardProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.title}, ${project.priceRange}`}
      onPress={onPress}
      className="overflow-hidden rounded-2xl border border-border bg-surface active:opacity-90"
    >
      <Image
        source={{ uri: project.image }}
        className="h-36 w-full bg-surface-muted"
        accessibilityLabel={`Ảnh dự án ${project.title}`}
      />
      <View className="gap-3 p-4">
        <Badge variant="primary">{project.status}</Badge>
        <View>
          <Text className="font-display text-lg text-fg">{project.title}</Text>
          <Text className="mt-1 font-body text-xs text-muted">
            {project.developer} · {project.location}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="font-bold text-sm text-primary">
            {project.priceRange}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#C65A3A" />
        </View>
      </View>
    </Pressable>
  )
}
