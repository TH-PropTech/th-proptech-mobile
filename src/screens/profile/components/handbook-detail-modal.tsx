import React, { useState, useEffect, useRef } from 'react'
import { ScrollView, Text, View, Modal, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Speech from 'expo-speech'
import * as SecureStore from 'expo-secure-store'
import { HandbookArticle } from '../handbook-data'
import { AiMascot } from './ai-mascot'

interface HandbookDetailModalProps {
  article: HandbookArticle | null
  onClose: () => void
}

export function HandbookDetailModal({
  article,
  onClose,
}: HandbookDetailModalProps): React.ReactElement {
  const [fontScale, setFontScale] = useState<'normal' | 'medium' | 'large'>(
    'normal'
  )
  const [isAudioPlaying, setIsAudioPlaying] = useState(false)
  const [activeParagraphIndex, setActiveParagraphIndex] = useState<
    number | null
  >(null)

  const isSpeakingRef = useRef(false)
  const [speechRate, setSpeechRate] = useState<'slow' | 'medium' | 'fast'>(
    'medium'
  )

  const [mascotArmState, setMascotArmState] = useState<
    'idle' | 'greeting' | 'pointing' | 'thinking' | 'celebrating'
  >('idle')
  const [mascotEmotion, setMascotEmotion] = useState<
    'neutral' | 'confused' | 'excited' | 'sleepy'
  >('neutral')
  const [mascotMouth, setMascotMouth] = useState<
    'line' | 'smile' | 'open-o' | 'worried'
  >('line')

  // Bookmark / Resume states & refs
  const scrollViewRef = useRef<ScrollView>(null)
  const paragraphLayouts = useRef<Record<number, number>>({})
  const [bookmarkedIndex, setBookmarkedIndex] = useState<number | null>(null)
  const [hasSavedResume, setHasSavedResume] = useState(false)
  const [resumeIndex, setResumeIndex] = useState<number | null>(null)
  const [mascotText, setMascotText] = useState(
    'Chào bạn! Nhấn nút loa để tôi đọc cẩm nang và hướng dẫn trực quan cho bạn nhé.'
  )

  // Reset audio states and layout refs when article changes
  useEffect(() => {
    Speech.stop()
    setIsAudioPlaying(false)
    isSpeakingRef.current = false
    setActiveParagraphIndex(null)
    paragraphLayouts.current = {}
  }, [article])

  const getGreeting = (): string => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12)
      return 'Chào buổi sáng! Mình sẵn sàng hướng dẫn bạn nhé.'
    if (hour >= 12 && hour < 18)
      return 'Chào buổi chiều! Cùng tiếp tục quy trình thuê nhà nào.'
    if (hour >= 18 && hour < 22)
      return 'Chào buổi tối! Bạn cần mình hỗ trợ gì không?'
    return 'Khuya rồi! Bạn làm việc khuya thật siêng năng. Mình ở đây hỗ trợ bạn.'
  }

  // Welcome mascot animation on article load
  useEffect(() => {
    if (article) {
      const greeting = getGreeting()
      setMascotText(greeting)
      setMascotArmState('greeting')
      setMascotEmotion('excited')
      setMascotMouth('smile')
      const timer = setTimeout(() => {
        setMascotArmState('idle')
        setMascotEmotion('neutral')
        setMascotMouth('line')
        setMascotText(
          'Chào bạn! Nhấn nút loa để tôi đọc cẩm nang và hướng dẫn trực quan cho bạn nhé.'
        )
      }, 4000)
      return () => clearTimeout(timer)
    }
  }, [article])

  // Load bookmark on article load
  useEffect(() => {
    const loadBookmark = async () => {
      if (!article) return
      try {
        const saved = await SecureStore.getItemAsync('handbook_bookmark')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && parsed.articleId === article.id) {
            setBookmarkedIndex(parsed.paragraphIndex)
            setHasSavedResume(true)
            setResumeIndex(parsed.paragraphIndex)
          } else {
            setBookmarkedIndex(null)
            setHasSavedResume(false)
            setResumeIndex(null)
          }
        } else {
          setBookmarkedIndex(null)
          setHasSavedResume(false)
          setResumeIndex(null)
        }
      } catch {
        setBookmarkedIndex(null)
        setHasSavedResume(false)
        setResumeIndex(null)
      }
    }
    loadBookmark()
  }, [article])

  // Talking mouth animation loop
  useEffect(() => {
    let talkInterval: NodeJS.Timeout
    if (isAudioPlaying) {
      talkInterval = setInterval(() => {
        setMascotMouth(prev => {
          if (prev === 'line') return 'open-o'
          if (prev === 'open-o') return 'smile'
          return 'line'
        })
      }, 200)
    } else {
      setMascotMouth('line')
    }
    return () => clearInterval(talkInterval)
  }, [isAudioPlaying])

  // Adjust mascot arm/emotion based on active paragraph
  useEffect(() => {
    if (isAudioPlaying && activeParagraphIndex !== null && article) {
      const currentPara = article.content[activeParagraphIndex] || ''
      const isNote = currentPara.startsWith('Lưu ý quan trọng:')
      if (isNote) {
        setMascotArmState('pointing')
        setMascotEmotion('excited')
      } else {
        setMascotArmState('pointing')
        setMascotEmotion('neutral')
      }
    } else if (!isAudioPlaying) {
      setMascotArmState('idle')
      setMascotEmotion('neutral')
    }
  }, [activeParagraphIndex, isAudioPlaying, article])

  // Toggle bookmark function
  const handleToggleBookmark = async (index: number) => {
    if (!article) return
    try {
      if (bookmarkedIndex === index) {
        await SecureStore.deleteItemAsync('handbook_bookmark')
        setBookmarkedIndex(null)
        setHasSavedResume(false)
        setResumeIndex(null)
      } else {
        const bookmarkData = {
          articleId: article.id,
          paragraphIndex: index,
          title: article.title,
        }
        await SecureStore.setItemAsync(
          'handbook_bookmark',
          JSON.stringify(bookmarkData)
        )
        setBookmarkedIndex(index)
        setMascotArmState('celebrating')
        setMascotEmotion('excited')
        setMascotMouth('smile')
        setTimeout(() => {
          setMascotArmState('idle')
          setMascotEmotion('neutral')
          setMascotMouth('line')
        }, 1500)
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err)
    }
  }

  // Resume reading function
  const handleResumeReading = (index: number) => {
    setHasSavedResume(false)
    setActiveParagraphIndex(index)
    const yOffset = paragraphLayouts.current[index] || 0
    scrollViewRef.current?.scrollTo({
      y: Math.max(0, yOffset - 40),
      animated: true,
    })
    isSpeakingRef.current = true
    setIsAudioPlaying(true)
    speakParagraph(index)
  }

  // Dismiss resume banner
  const handleDismissResume = () => {
    setHasSavedResume(false)
  }

  // Annotation Keyword click
  const handleKeywordPress = (keyword: string) => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true })
    setMascotArmState('pointing')
    setMascotEmotion('excited')
    setMascotMouth('open-o')
    setTimeout(() => {
      setMascotArmState('idle')
      setMascotEmotion('neutral')
      setMascotMouth('line')
    }, 2500)
  }

  // Annotated Text parser helper
  const KEYWORDS = ['chữ ký số', 'smart contract', 'eKYC', 'ekyc']
  const renderAnnotatedText = (text: string, styleClass: string) => {
    const regex = new RegExp(`(${KEYWORDS.join('|')})`, 'gi')
    const parts = text.split(regex)

    return (
      <Text className={styleClass}>
        {parts.map((part, i) => {
          const isKeyword = KEYWORDS.some(
            k => k.toLowerCase() === part.toLowerCase()
          )
          if (isKeyword) {
            return (
              <Text
                key={i}
                onPress={() => handleKeywordPress(part)}
                className="text-primary font-bold underline decoration-primary"
              >
                {part}
              </Text>
            )
          }
          return <Text key={i}>{part}</Text>
        })}
      </Text>
    )
  }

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

  // Recursive speech to read paragraph-by-paragraph and highlight active paragraph
  const speakParagraph = (index: number) => {
    if (!article) return

    if (index >= article.content.length) {
      setIsAudioPlaying(false)
      isSpeakingRef.current = false
      setActiveParagraphIndex(null)
      // Celebrate completion!
      setMascotArmState('celebrating')
      setMascotEmotion('excited')
      setMascotMouth('smile')
      setTimeout(() => {
        setMascotArmState('idle')
        setMascotEmotion('neutral')
        setMascotMouth('line')
      }, 3000)
      return
    }

    setActiveParagraphIndex(index)

    // Calculate progress percent
    const progress = Math.round(((index + 1) / article.content.length) * 100)

    // Trigger celebrations based on milestone reached
    if (progress >= 25 && progress < 50) {
      setMascotEmotion('excited')
      setTimeout(() => setMascotEmotion('neutral'), 2000)
    } else if (progress >= 50 && progress < 75) {
      setMascotArmState('celebrating')
      setMascotMouth('smile')
      setTimeout(() => {
        setMascotArmState('pointing')
        setMascotMouth('line')
      }, 1500)
    }

    const prefix = index === 0 ? `${article.title}. ` : ''
    const paragraphText = article.content[index]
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
    } else if (article) {
      setIsAudioPlaying(true)
      isSpeakingRef.current = true
      speakParagraph(0)
    }
  }

  // Typography Scaling Helpers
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
              <Text className="text-[10px] font-bold text-primary">Ví Mộc</Text>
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

  const handleModalClose = (): void => {
    Speech.stop()
    onClose()
  }

  return (
    <Modal
      visible={!!article}
      animationType="slide"
      transparent
      onRequestClose={handleModalClose}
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
          <View className="gap-3 border-b border-border/60 pb-3">
            <View className="flex-row items-start justify-between gap-2">
              <Text
                className="font-display font-bold text-base text-fg flex-1 leading-6"
                numberOfLines={2}
              >
                {article?.title}
              </Text>
              <View className="flex-row items-center gap-1.5">
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isAudioPlaying ? 'Dừng đọc' : 'Đọc cẩm nang'
                  }
                  onPress={handleToggleAudio}
                  className={`h-10 w-10 items-center justify-center rounded-xl border ${
                    isAudioPlaying
                      ? 'bg-danger border-danger'
                      : 'bg-primary-soft border-primary/20'
                  }`}
                >
                  <Ionicons
                    name={isAudioPlaying ? 'stop' : 'volume-high'}
                    size={18}
                    color={isAudioPlaying ? '#FFFFFF' : '#C65A3A'}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Đóng cẩm nang"
                  onPress={handleModalClose}
                  className="h-10 w-10 items-center justify-center rounded-xl bg-surface-muted border border-border"
                >
                  <Ionicons name="close" size={20} color="#7A6A61" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Accessibility controls */}
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              {/* Font Size adjustment Segmented Control */}
              <View className="flex-row items-center bg-primary-soft/60 border border-primary/10 rounded-xl p-1">
                <Text className="text-[10px] font-bold text-primary/70 px-1.5 uppercase tracking-wide">
                  Cỡ chữ
                </Text>
                <View className="flex-row items-center bg-white/60 rounded-lg p-0.5">
                  <TouchableOpacity
                    onPress={() => setFontScale('normal')}
                    className={`h-7 px-2.5 items-center justify-center rounded-md ${
                      fontScale === 'normal'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${fontScale === 'normal' ? 'text-white' : 'text-primary'}`}
                    >
                      Nhỏ
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFontScale('medium')}
                    className={`h-7 px-2.5 items-center justify-center rounded-md ${
                      fontScale === 'medium'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${fontScale === 'medium' ? 'text-white' : 'text-primary'}`}
                    >
                      Vừa
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFontScale('large')}
                    className={`h-7 px-2.5 items-center justify-center rounded-md ${
                      fontScale === 'large'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${fontScale === 'large' ? 'text-white' : 'text-primary'}`}
                    >
                      To
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Speech Rate adjustment Segmented Control */}
              <View className="flex-row items-center bg-primary-soft/60 border border-primary/10 rounded-xl p-1">
                <Text className="text-[10px] font-bold text-primary/70 px-1.5 uppercase tracking-wide">
                  Giọng
                </Text>
                <View className="flex-row items-center bg-white/60 rounded-lg p-0.5">
                  <TouchableOpacity
                    onPress={() => setSpeechRate('slow')}
                    className={`h-7 px-2 items-center justify-center rounded-md ${
                      speechRate === 'slow'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${speechRate === 'slow' ? 'text-white' : 'text-primary'}`}
                    >
                      Chậm
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setSpeechRate('medium')}
                    className={`h-7 px-2 items-center justify-center rounded-md ${
                      speechRate === 'medium'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${speechRate === 'medium' ? 'text-white' : 'text-primary'}`}
                    >
                      Vừa
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setSpeechRate('fast')}
                    className={`h-7 px-2 items-center justify-center rounded-md ${
                      speechRate === 'fast'
                        ? 'bg-primary shadow-sm'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${speechRate === 'fast' ? 'text-white' : 'text-primary'}`}
                    >
                      Nhanh
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* Simulated TTS Playback Banner */}
          {isAudioPlaying && (
            <View className="bg-red-50 border border-red-200 rounded-xl p-3 flex-row items-center gap-3">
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

          {/* AI Mascot Panel */}
          <View className="flex-col gap-2 bg-primary-soft/45 border border-primary/10 rounded-2xl p-3">
            <View className="flex-row items-center gap-3">
              <AiMascot
                armState={mascotArmState}
                emotion={mascotEmotion}
                mouthShape={mascotMouth}
                scrollProgress={
                  article && activeParagraphIndex !== null
                    ? Math.round(
                        ((activeParagraphIndex + 1) / article.content.length) *
                          100
                      )
                    : 0
                }
                style={{ width: 44, height: 50 }}
              />
              <View className="flex-1">
                <Text className="text-[9px] font-display font-bold text-primary uppercase tracking-wider">
                  Trợ lý hướng dẫn AI
                </Text>
                <Text className="text-[11px] font-body text-fg leading-relaxed">
                  {isAudioPlaying
                    ? `Đang đọc thuyết minh cẩm nang: "${article?.title}"`
                    : mascotText}
                </Text>
              </View>
            </View>

            {hasSavedResume && resumeIndex !== null && (
              <View className="bg-white/80 border border-primary/20 rounded-xl p-2 mt-1 flex-row items-center justify-between">
                <Text className="text-[10px] text-fg font-medium flex-1 mr-2">
                  📍 Bạn đang đọc dở ở đoạn {resumeIndex + 1}. Đọc tiếp chứ?
                </Text>
                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() => handleResumeReading(resumeIndex)}
                    className="bg-primary px-2.5 py-1 rounded-md"
                  >
                    <Text className="text-[9px] font-bold text-white">
                      Đọc tiếp
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleDismissResume}
                    className="border border-slate-300 px-2 py-1 rounded-md bg-white"
                  >
                    <Text className="text-[9px] font-bold text-slate-500">
                      Bỏ qua
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Modal Content */}
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            className="flex-1 mt-1"
          >
            <View
              className={`pb-6 ${fontScale === 'normal' ? 'gap-3.5' : fontScale === 'medium' ? 'gap-4' : 'gap-5'}`}
            >
              {/* Render the Mini UI preview corresponding to the current article */}
              {article && renderMiniUiPreview(article.id)}

              {article?.content.map((paragraph, index) => {
                const isNote = paragraph.startsWith('Lưu ý quan trọng:')
                const isActive = activeParagraphIndex === index

                if (isNote) {
                  const cleanedText = paragraph
                    .replace('Lưu ý quan trọng:', '')
                    .trim()
                  return (
                    <View
                      key={index}
                      onLayout={e => {
                        paragraphLayouts.current[index] = e.nativeEvent.layout.y
                      }}
                      className={`border p-4 rounded-xl mt-2 flex-row items-start justify-between gap-2 ${
                        isActive
                          ? 'bg-primary/10 border-primary shadow-sm'
                          : 'bg-primary-soft/40 border-primary/20'
                      }`}
                    >
                      <View className="flex-1">
                        <Text className={getNoteStyle()}>
                          Lưu ý quan trọng:
                        </Text>
                        {renderAnnotatedText(cleanedText, getBodyStyle())}
                      </View>
                      <TouchableOpacity
                        onPress={() => handleToggleBookmark(index)}
                        className="p-1"
                      >
                        <Ionicons
                          name={
                            bookmarkedIndex === index
                              ? 'bookmark'
                              : 'bookmark-outline'
                          }
                          size={14}
                          color={
                            bookmarkedIndex === index ? '#C65A3A' : '#A8968A'
                          }
                        />
                      </TouchableOpacity>
                    </View>
                  )
                }
                return (
                  <View
                    key={index}
                    onLayout={e => {
                      paragraphLayouts.current[index] = e.nativeEvent.layout.y
                    }}
                    className={`p-3 rounded-xl border flex-row items-start justify-between gap-2 ${
                      isActive
                        ? 'bg-primary-soft/30 border-primary/40 shadow-sm'
                        : 'bg-transparent border-transparent'
                    }`}
                  >
                    <View className="flex-1">
                      {renderAnnotatedText(paragraph, getBodyStyle())}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleToggleBookmark(index)}
                      className="p-1"
                    >
                      <Ionicons
                        name={
                          bookmarkedIndex === index
                            ? 'bookmark'
                            : 'bookmark-outline'
                        }
                        size={14}
                        color={
                          bookmarkedIndex === index ? '#C65A3A' : '#A8968A'
                        }
                      />
                    </TouchableOpacity>
                  </View>
                )
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
