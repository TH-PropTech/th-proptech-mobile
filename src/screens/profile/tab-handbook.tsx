import React, { useState, useEffect } from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  TextInput,
  Modal,
  TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Speech from 'expo-speech'
import { HANDBOOK_DATA, HandbookArticle } from './handbook-data'

export function TabHandbook(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedArticle, setSelectedArticle] =
    useState<HandbookArticle | null>(null)
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null)

  // Accessibility States
  const [fontScale, setFontScale] = useState<'normal' | 'medium' | 'large'>(
    'normal'
  )
  const [isAudioPlaying, setIsAudioPlaying] = useState(false)
  const [activeParagraphIndex, setActiveParagraphIndex] = useState<
    number | null
  >(null)
  const isSpeakingRef = React.useRef(false)
  const [speechRate, setSpeechRate] = useState<'slow' | 'medium' | 'fast'>(
    'medium'
  )

  // Reset audio states when active article changes
  useEffect(() => {
    Speech.stop()
    setIsAudioPlaying(false)
    isSpeakingRef.current = false
    setActiveParagraphIndex(null)
  }, [selectedArticle])

  // Instantly apply rate change when speaking on mobile
  useEffect(() => {
    if (isSpeakingRef.current && activeParagraphIndex !== null) {
      Speech.stop()
      speakParagraph(activeParagraphIndex)
    }
  }, [speechRate])

  // Stop TTS when component unmounts
  useEffect(() => {
    return () => {
      Speech.stop()
    }
  }, [])

  const handleCategoryPress = (catId: string): void => {
    setExpandedCatId(prev => (prev === catId ? null : catId))
  }

  // Recursive speech to read paragraph-by-paragraph and highlight active paragraph
  const speakParagraph = (index: number) => {
    if (!selectedArticle) return

    if (index >= selectedArticle.content.length) {
      setIsAudioPlaying(false)
      isSpeakingRef.current = false
      setActiveParagraphIndex(null)
      return
    }

    setActiveParagraphIndex(index)

    const prefix = index === 0 ? `${selectedArticle.title}. ` : ''
    const paragraphText = selectedArticle.content[index]
    const textToRead = `${prefix}${paragraphText}`

    const rateVal =
      speechRate === 'slow' ? 0.85 : speechRate === 'medium' ? 1.0 : 1.25

    Speech.speak(textToRead, {
      language: 'vi-VN',
      rate: rateVal,
      onDone: () => {
        setTimeout(() => {
          if (isSpeakingRef.current) {
            speakParagraph(index + 1)
          }
        }, 1000) // 1 second break between paragraphs
      },
      onStopped: () => {
        setIsAudioPlaying(false)
        isSpeakingRef.current = false
        setActiveParagraphIndex(null)
      },
      onError: () => {
        setIsAudioPlaying(false)
        isSpeakingRef.current = false
        setActiveParagraphIndex(null)
      },
    })
  }

  // Active Native Text-To-Speech Playback using the system's default Vietnamese voice
  const handleToggleAudio = (): void => {
    if (isAudioPlaying) {
      Speech.stop()
      setIsAudioPlaying(false)
      isSpeakingRef.current = false
      setActiveParagraphIndex(null)
    } else if (selectedArticle) {
      setIsAudioPlaying(true)
      isSpeakingRef.current = true
      speakParagraph(0)
    }
  }

  const filteredHandbook = HANDBOOK_DATA.map(cat => {
    const matchedArticles = cat.articles.filter(art =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    return { ...cat, articles: matchedArticles }
  }).filter(cat => cat.articles.length > 0)

  // Typography Scaling Helper
  const getBodyStyle = (): string => {
    if (fontScale === 'medium') return 'text-sm text-fg leading-6'
    if (fontScale === 'large') return 'text-base text-fg leading-7 font-medium'
    return 'text-xs text-fg leading-5'
  }

  const getNoteStyle = (): string => {
    if (fontScale === 'medium')
      return 'text-sm text-primary leading-6 font-bold'
    if (fontScale === 'large')
      return 'text-base text-primary leading-7 font-extrabold'
    return 'text-xs text-primary leading-5 font-bold'
  }

  // Draw Mobile Mini UI Previews using standard React Native Views
  const renderMiniUiPreview = (id: string) => {
    switch (id) {
      case 'smart-contract':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG NÚT KÝ SỐ HỢP ĐỒNG
            </Text>
            <View className="bg-white border border-slate-200 rounded-lg p-3 w-full flex-row justify-between items-center shadow-sm">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="document-text" size={16} color="#C65A3A" />
                <Text className="text-[11px] font-bold text-slate-800">
                  Hợp đồng thuê 2PN
                </Text>
              </View>
              <View className="bg-primary px-3 py-1.5 rounded-lg">
                <Text className="text-[10px] font-bold text-white">
                  Ký Hợp Đồng
                </Text>
              </View>
            </View>
          </View>
        )
      case 'ai-recommender':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG GỢI Ý ĐỘ TƯƠNG THÍCH
            </Text>
            <View className="bg-white border border-slate-200 rounded-lg p-2.5 w-full flex-row justify-between items-center shadow-sm">
              <Text className="text-[11px] font-bold text-slate-700">
                Căn hộ Landmark 81
              </Text>
              <View className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                <Text className="text-[9px] font-bold text-amber-700">
                  Match 98%
                </Text>
              </View>
            </View>
          </View>
        )
      case 'payment-guide':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG QUÉT MÃ QR THANH TOÁN
            </Text>
            <View className="bg-white border border-slate-200 rounded-lg p-3 w-full items-center shadow-sm gap-2">
              <View className="h-14 w-14 border-2 border-slate-300 bg-slate-100 items-center justify-center rounded">
                <Ionicons name="qr-code-outline" size={32} color="#1E293B" />
              </View>
              <Text className="text-[10px] font-bold text-primary">
                Techcombank Ký Quỹ
              </Text>
            </View>
          </View>
        )
      case 'blockchain-invoice':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG TRA CỨU BLOCKCHAIN (TXID)
            </Text>
            <View className="bg-slate-900 border border-slate-800 rounded-lg p-3 w-full shadow-sm">
              <Text className="text-[8px] font-mono text-emerald-400 break-all mb-1">
                TxID: 0x8a92b21c456df21a8bd33...
              </Text>
              <View className="flex-row justify-between items-center">
                <Text className="text-[8px] text-slate-400">Trạng thái:</Text>
                <Text className="text-[8px] font-bold text-emerald-400">
                  ĐÃ XÁC MINH SỔ CÁI
                </Text>
              </View>
            </View>
          </View>
        )
      case 'post-mobile':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG KHUNG CHỤP ẢNH CỦA APP
            </Text>
            <View className="h-20 w-full border-2 border-dashed border-primary rounded-lg items-center justify-center bg-slate-950 relative overflow-hidden">
              <Ionicons name="camera" size={24} color="#C65A3A" />
              <View className="absolute bottom-1 right-2">
                <Text className="text-[6.5px] font-bold text-primary">
                  GPS ACTIVE
                </Text>
              </View>
            </View>
          </View>
        )
      case 'vrtour-guide':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG DI CHUYỂN TRONG PHÒNG 3D
            </Text>
            <View className="h-16 w-full rounded-lg bg-slate-200 border border-slate-300 items-center justify-center relative">
              <Ionicons
                name="refresh-circle-outline"
                size={28}
                color="#7A6A61"
                className="animate-spin"
              />
              <View className="absolute bottom-2 left-2 flex-row items-center gap-1">
                <View className="h-2 w-2 rounded-full bg-primary" />
                <Text className="text-[8px] font-bold text-slate-700">
                  Điểm di chuyển
                </Text>
              </View>
            </View>
          </View>
        )
      case 'kyc-info':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG XÁC THỰC KHUÔN MẶT
            </Text>
            <View className="h-20 w-32 border-2 border-primary rounded-full items-center justify-center bg-slate-900 relative overflow-hidden">
              <View className="h-16 w-16 rounded-full border border-dashed border-emerald-400 items-center justify-center">
                <Ionicons name="person" size={24} color="#34D399" />
              </View>
              <View className="absolute bottom-1 bg-emerald-500/20 px-1.5 py-0.5 rounded">
                <Text className="text-[7px] font-bold text-emerald-400">
                  QUAY ĐẦU CHẬM
                </Text>
              </View>
            </View>
          </View>
        )
      case 'fabric-ca-cert':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG MÃ PIN CHỮ KÝ SỐ
            </Text>
            <View className="bg-white border border-slate-200 rounded-lg p-2.5 w-full items-center shadow-sm">
              <Text className="text-[11px] font-bold text-slate-700 mb-2">
                Nhập mã PIN 6 số của bạn
              </Text>
              <View className="flex-row gap-1.5">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <View
                    key={i}
                    className="h-6 w-6 border border-slate-300 rounded bg-slate-100 items-center justify-center"
                  >
                    <Text className="text-xs font-bold text-slate-800">•</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )
      case 'policy-privacy':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG DỮ LIỆU ĐƯỢC MÃ HÓA
            </Text>
            <View className="bg-slate-950 rounded-lg p-3 w-full flex-row items-center gap-2">
              <Ionicons name="lock-closed" size={18} color="#C65A3A" />
              <Text
                className="text-[8px] font-mono text-slate-400 flex-1"
                numberOfLines={2}
              >
                AES-256: 8f2b3f1e9c7d4a5b6e...
              </Text>
            </View>
          </View>
        )
      case 'policy-blacklist':
        return (
          <View className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2 items-center">
            <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
              MÔ PHỎNG NÚT BÁO CÁO CỜ ĐỎ
            </Text>
            <View className="bg-white border border-slate-200 rounded-lg p-2 w-full flex-row justify-between items-center shadow-sm">
              <Text className="text-[10px] font-bold text-slate-800">
                Tin đăng này có gì sai?
              </Text>
              <View className="bg-red-500 px-2 py-1 rounded flex-row items-center gap-1">
                <Ionicons name="flag" size={10} color="white" />
                <Text className="text-[8px] font-bold text-white">Báo Cáo</Text>
              </View>
            </View>
          </View>
        )
      default:
        return null
    }
  }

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
                          setIsAudioPlaying(false)
                          Speech.stop()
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
      <Modal
        visible={!!selectedArticle}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setSelectedArticle(null)
          setIsAudioPlaying(false)
          Speech.stop()
        }}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View
            className={`bg-white rounded-t-3xl h-[85%] shadow-lg ${
              fontScale === 'normal'
                ? 'p-5 gap-3.5'
                : fontScale === 'medium'
                  ? 'p-6 gap-4'
                  : 'p-7 gap-5'
            }`}
          >
            {/* Modal Header */}
            <View className="flex-row items-center justify-between border-b border-border/60 pb-3 flex-wrap gap-2">
              <Text
                className="font-display font-bold text-sm text-fg flex-1 mr-2"
                numberOfLines={1}
              >
                {selectedArticle?.title}
              </Text>

              {/* Accessibility controls */}
              <View className="flex-row flex-wrap items-center gap-2 max-w-[70%] justify-end">
                {/* Font Size adjustment Segmented Control */}
                <View className="flex-row items-center bg-primary-soft/60 border border-primary/10 rounded-xl p-1 select-none">
                  <Text className="text-[10px] font-bold text-primary/60 px-2 uppercase tracking-wider">
                    Cỡ chữ
                  </Text>
                  <View className="flex-row items-center bg-white/50 rounded-lg p-0.5">
                    <TouchableOpacity
                      onPress={() => setFontScale('normal')}
                      className={`h-7 px-3.5 items-center justify-center rounded-md ${
                        fontScale === 'normal'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[10.5px] font-bold ${
                          fontScale === 'normal' ? 'text-white' : 'text-primary'
                        }`}
                      >
                        Nhỏ
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setFontScale('medium')}
                      className={`h-7 px-3.5 items-center justify-center rounded-md ${
                        fontScale === 'medium'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[11.5px] font-bold ${
                          fontScale === 'medium' ? 'text-white' : 'text-primary'
                        }`}
                      >
                        Vừa
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setFontScale('large')}
                      className={`h-7 px-3.5 items-center justify-center rounded-md ${
                        fontScale === 'large'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[12.5px] font-bold ${
                          fontScale === 'large' ? 'text-white' : 'text-primary'
                        }`}
                      >
                        To
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Speech Rate adjustment Segmented Control */}
                <View className="flex-row items-center bg-primary-soft/60 border border-primary/10 rounded-xl p-1 select-none">
                  <Text className="text-[10px] font-bold text-primary/60 px-2 uppercase tracking-wider">
                    Giọng đọc
                  </Text>
                  <View className="flex-row items-center bg-white/50 rounded-lg p-0.5">
                    <TouchableOpacity
                      onPress={() => setSpeechRate('slow')}
                      className={`h-7 px-3 items-center justify-center rounded-md ${
                        speechRate === 'slow'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[10.5px] font-bold ${
                          speechRate === 'slow' ? 'text-white' : 'text-primary'
                        }`}
                      >
                        Chậm
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setSpeechRate('medium')}
                      className={`h-7 px-3 items-center justify-center rounded-md ${
                        speechRate === 'medium'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[10.5px] font-bold ${
                          speechRate === 'medium'
                            ? 'text-white'
                            : 'text-primary'
                        }`}
                      >
                        Vừa
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setSpeechRate('fast')}
                      className={`h-7 px-3 items-center justify-center rounded-md ${
                        speechRate === 'fast'
                          ? 'bg-primary shadow-sm'
                          : 'bg-transparent'
                      }`}
                    >
                      <Text
                        className={`text-[10.5px] font-bold ${
                          speechRate === 'fast' ? 'text-white' : 'text-primary'
                        }`}
                      >
                        Nhanh
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* TTS audio playback simulation */}
                <TouchableOpacity
                  onPress={handleToggleAudio}
                  className={`h-8 w-8 items-center justify-center rounded-lg border ${
                    isAudioPlaying
                      ? 'bg-red-500 border-red-500'
                      : 'bg-primary-soft border-primary/20'
                  }`}
                >
                  <Ionicons
                    name={isAudioPlaying ? 'stop' : 'volume-high'}
                    size={15}
                    color={isAudioPlaying ? '#FFFFFF' : '#C65A3A'}
                  />
                </TouchableOpacity>

                {/* Close modal */}
                <TouchableOpacity
                  onPress={() => {
                    setSelectedArticle(null)
                    setIsAudioPlaying(false)
                    Speech.stop()
                  }}
                  className="ml-1"
                >
                  <Ionicons name="close" size={22} color="#7A6A61" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Simulated TTS Playback Banner */}
            {isAudioPlaying && (
              <View className="bg-red-50 border border-red-200 rounded-xl p-3 flex-row items-center gap-3 animate-pulse">
                <Ionicons name="radio-outline" size={20} color="#D64545" />
                <View className="flex-1">
                  <Text className="text-[10px] font-bold text-red-800">
                    HƯỚNG DẪN GIỌNG NÓI ĐANG PHÁT...
                  </Text>
                  <Text className="text-[9px] text-red-700 leading-relaxed font-semibold">
                    Hãy điều chỉnh âm lượng điện thoại để nghe thuyết minh nội
                    dung bài viết cẩm nang này.
                  </Text>
                </View>
              </View>
            )}

            {/* Modal Content */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              className="flex-1 mt-1"
            >
              <View
                className={`pb-6 ${
                  fontScale === 'normal'
                    ? 'gap-3.5'
                    : fontScale === 'medium'
                      ? 'gap-4'
                      : 'gap-5'
                }`}
              >
                {/* Render the Mini UI preview corresponding to the current article */}
                {selectedArticle && renderMiniUiPreview(selectedArticle.id)}

                {selectedArticle?.content.map((paragraph, index) => {
                  const isNote = paragraph.startsWith('Lưu ý quan trọng:')
                  const isActive = activeParagraphIndex === index

                  if (isNote) {
                    return (
                      <View
                        key={index}
                        className={`border p-4 rounded-xl mt-2 transition-all duration-300 ${
                          isActive
                            ? 'bg-primary/10 border-primary shadow-sm'
                            : 'bg-primary-soft/40 border-primary/20'
                        }`}
                      >
                        <Text className={getNoteStyle()}>
                          Lưu ý quan trọng:
                        </Text>
                        <Text className={getBodyStyle()}>
                          {paragraph.replace('Lưu ý quan trọng:', '').trim()}
                        </Text>
                      </View>
                    )
                  }
                  return (
                    <View
                      key={index}
                      className={`p-3 rounded-xl border transition-all duration-300 ${
                        isActive
                          ? 'bg-primary-soft/30 border-primary/40 shadow-sm'
                          : 'bg-transparent border-transparent'
                      }`}
                    >
                      <Text className={getBodyStyle()}>{paragraph}</Text>
                    </View>
                  )
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}
