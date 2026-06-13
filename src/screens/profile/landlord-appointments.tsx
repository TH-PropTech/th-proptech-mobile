import React, { useState } from 'react'
import { View, Text, Pressable, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'

interface Appointment {
  id: string
  candidateName: string
  candidateCredit: string
  dateTime: string
  status: 'pending' | 'approved' | 'rejected'
}

export function LandlordAppointments(): React.ReactElement {
  const [appointments, setAppointments] = useState<Appointment[]>([
    {
      id: 'app-1',
      candidateName: 'Trần Văn B',
      candidateCredit: '790/850',
      dateTime: '13/06/2026 09:30',
      status: 'pending',
    },
    {
      id: 'app-2',
      candidateName: 'Phạm Thị C',
      candidateCredit: '810/850',
      dateTime: '14/06/2026 15:00',
      status: 'pending',
    },
  ])

  const handleApprove = (id: string, name: string): void => {
    setAppointments(prev =>
      prev.map(app => (app.id === id ? { ...app, status: 'approved' } : app))
    )
    Alert.alert(
      'Thành công',
      `Đã phê duyệt lịch hẹn xem nhà với ${name}. Hệ thống đã gửi tin nhắn xác nhận cho khách thuê.`
    )
  }

  const handleReject = (id: string, name: string): void => {
    setAppointments(prev =>
      prev.map(app => (app.id === id ? { ...app, status: 'rejected' } : app))
    )
    Alert.alert('Từ chối', `Đã từ chối lịch hẹn xem nhà với ${name}.`)
  }

  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3">
      <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
        <Ionicons name="calendar" size={16} color="#C65A3A" />
        <Text className="font-display text-xs font-bold text-fg">
          Yêu cầu lịch hẹn xem nhà chờ duyệt
        </Text>
      </View>

      <View className="gap-3">
        {appointments.map(app => (
          <View
            key={app.id}
            className="border border-border/50 rounded-xl p-3 bg-surface/40 gap-2.5"
          >
            <View className="flex-row justify-between items-start">
              <View className="gap-0.5">
                <Text className="font-display font-bold text-xs text-fg">
                  {app.candidateName}
                </Text>
                <Text className="text-[10px] text-muted font-medium">
                  Thời gian: {app.dateTime}
                </Text>
                <Text className="text-[9px] text-primary font-bold mt-0.5 uppercase tracking-wider">
                  Tín dụng: {app.candidateCredit}
                </Text>
              </View>

              <Badge
                variant="muted"
                className={`py-0.5 ${
                  app.status === 'approved'
                    ? 'bg-success-soft text-success border-success/20'
                    : app.status === 'rejected'
                      ? 'bg-danger-soft text-danger border-danger/20'
                      : 'bg-warning-soft text-warning border-warning/20'
                }`}
              >
                {app.status === 'approved'
                  ? 'Đã duyệt'
                  : app.status === 'rejected'
                    ? 'Đã từ chối'
                    : 'Chờ duyệt'}
              </Badge>
            </View>

            {app.status === 'pending' && (
              <View className="flex-row gap-2 border-t border-border/40 pt-2.5">
                <Pressable
                  onPress={() => handleReject(app.id, app.candidateName)}
                  className="bg-surface border border-border rounded-lg py-1.5 flex-1 items-center active:bg-surface-muted"
                >
                  <Text className="font-bold text-[10px] text-fg">Từ chối</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleApprove(app.id, app.candidateName)}
                  className="bg-primary rounded-lg py-1.5 flex-1 items-center active:opacity-80"
                >
                  <Text className="font-bold text-[10px] text-white">
                    Duyệt lịch
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  )
}
