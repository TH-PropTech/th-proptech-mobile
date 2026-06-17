import React from 'react'
import { View, Text } from 'react-native'

export function PropertyReviews(): React.ReactElement {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-display font-bold text-base text-fg">
          Đánh giá khách thuê
        </Text>
        <Text className="font-bold text-[10px] text-success bg-success/10 px-2 py-0.5 rounded-full">
          98% Tín nhiệm
        </Text>
      </View>
      <View className="bg-surface border border-border rounded-2xl p-4 gap-4">
        {[
          {
            name: 'Trần Minh H.',
            date: '15/05/2026',
            stars: '5.0 sao',
            content:
              'Căn hộ rất sạch sẽ, đúng như hình ảnh thực tế trên app. Chủ nhà nhiệt tình hỗ trợ và ký kết hợp đồng rất nhanh chóng.',
          },
          {
            name: 'Nguyễn Quốc T.',
            date: '28/04/2026',
            stars: '4.5 sao',
            content:
              'Không gian yên tĩnh, dịch vụ quản lý tòa nhà tốt. Các hóa đơn thanh toán đều rõ ràng trên lịch sử blockchain.',
          },
        ].map((rev, idx) => (
          <View
            key={idx}
            className={`${
              idx > 0 ? 'border-t border-border/40 pt-3' : ''
            } gap-1`}
          >
            <View className="flex-row justify-between items-center">
              <Text className="font-bold text-xs text-fg">{rev.name}</Text>
              <Text className="text-[10px] text-muted">{rev.date}</Text>
            </View>
            <Text className="text-xs text-amber-500 font-bold">
              {rev.stars}
            </Text>
            <Text className="text-xs text-muted leading-5">{rev.content}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
