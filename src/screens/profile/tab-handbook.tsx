import React, { useState } from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  TextInput,
  TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { HANDBOOK_DATA, HandbookArticle } from './handbook-data'
import { HandbookDetailModal } from './components/handbook-detail-modal'

export function TabHandbook(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedArticle, setSelectedArticle] =
    useState<HandbookArticle | null>(null)
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null)

  const handleCategoryPress = (catId: string): void => {
    setExpandedCatId(prev => (prev === catId ? null : catId))
  }

  const filteredHandbook = HANDBOOK_DATA.map(cat => {
    const matchedArticles = cat.articles.filter(art =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    return { ...cat, articles: matchedArticles }
  }).filter(cat => cat.articles.length > 0)

  return (
    <View className="flex-1 gap-4">
      {/* Search Bar */}
      <View className="relative">
        <View className="absolute top-3.5 left-3 z-10">
          <Ionicons name="search" size={16} color="#A49389" />
        </View>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Tìm kiếm cẩm nang, quy định..."
          placeholderTextColor="#A49389"
          className="w-full bg-white border border-border rounded-xl py-2.5 pl-10 pr-4 font-body text-xs text-fg shadow-sm"
        />
        {searchQuery ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            className="absolute right-3.5 top-3.5"
          >
            <Ionicons name="close-circle" size={16} color="#A49389" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Guide Lists */}
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="gap-3">
          {filteredHandbook.map(cat => {
            const isExpanded =
              expandedCatId === cat.id || searchQuery.trim().length > 0
            return (
              <View
                key={cat.id}
                className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm"
              >
                {/* Category Header */}
                <Pressable
                  onPress={() => handleCategoryPress(cat.id)}
                  className="flex-row items-center gap-3 p-4 active:bg-surface-muted"
                >
                  <View className="h-10 w-10 rounded-xl bg-primary-soft items-center justify-center">
                    <Ionicons name={cat.icon} size={20} color="#C65A3A" />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="font-display font-bold text-sm text-fg">
                      {cat.title}
                    </Text>
                    <Text
                      className="font-body text-[10px] text-muted leading-relaxed"
                      numberOfLines={1}
                    >
                      {cat.desc}
                    </Text>
                  </View>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#7A6A61"
                  />
                </Pressable>

                {/* Sub Articles */}
                {isExpanded && (
                  <View className="border-t border-border/60 bg-surface px-4 py-2">
                    {cat.articles.map((art, idx) => (
                      <Pressable
                        key={art.id}
                        onPress={() => {
                          setSelectedArticle(art)
                        }}
                        className={`flex-row items-center justify-between py-3 ${
                          idx < cat.articles.length - 1
                            ? 'border-b border-border/40'
                            : ''
                        } active:opacity-75`}
                      >
                        <View className="flex-row items-center gap-2 flex-1 pr-4">
                          <Ionicons
                            name="document-text-outline"
                            size={14}
                            color="#7A6A61"
                          />
                          <Text
                            className="font-body text-xs text-fg font-semibold"
                            numberOfLines={1}
                          >
                            {art.title}
                          </Text>
                        </View>
                        <Ionicons
                          name="arrow-forward"
                          size={12}
                          color="#A49389"
                        />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>

      {/* Article Detail Modal */}
      <HandbookDetailModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
      />
    </View>
  )
}
