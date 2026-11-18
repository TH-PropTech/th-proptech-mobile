import { Pressable, Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { getConditionLabel } from './move-out-state'
import {
  EMPTY_ITEM,
  MOVE_OUT_MAX_ITEMS,
  type MoveOutExtraDraft,
  type MoveOutItemCondition,
  type MoveOutItemDraft,
} from './move-out-record-state'

const CONDITIONS: readonly MoveOutItemCondition[] = [
  'good',
  'damaged',
  'missing',
]

interface MoveOutExtraFieldsProps {
  draft: MoveOutExtraDraft
  error: string | null
  disabled: boolean
  onChange: (draft: MoveOutExtraDraft) => void
}

/** Ngày trả nhà và danh mục thiết bị, nội thất khi trả; đi kèm form chỉ số điện nước. */
export function MoveOutExtraFields({
  draft,
  error,
  disabled,
  onChange,
}: MoveOutExtraFieldsProps): React.ReactElement {
  const setItem = (index: number, patch: Partial<MoveOutItemDraft>): void =>
    onChange({
      ...draft,
      items: draft.items.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    })

  return (
    <View className="gap-3">
      <TextField
        label="Ngày trả nhà (năm-tháng-ngày)"
        value={draft.handedBackAt}
        autoCapitalize="none"
        onChangeText={handedBackAt => onChange({ ...draft, handedBackAt })}
      />
      <Text className="text-xs font-bold text-fg">
        Danh mục thiết bị, nội thất
      </Text>
      {draft.items.length === 0 ? (
        <Text className="text-xs text-muted">
          Chưa có dòng nào. Thêm từng thiết bị, nội thất khi nhận lại nhà.
        </Text>
      ) : null}
      {draft.items.map((item, index) => (
        <View key={index} className="gap-2 rounded-xl border border-border p-3">
          <TextField
            label="Tên thiết bị"
            value={item.name}
            maxLength={200}
            onChangeText={name => setItem(index, { name })}
          />
          <TextField
            label="Số lượng"
            keyboardType="number-pad"
            value={item.quantity}
            onChangeText={quantity =>
              setItem(index, { quantity: quantity.replace(/\D/g, '') })
            }
          />
          <View className="flex-row flex-wrap gap-2">
            {CONDITIONS.map(condition => {
              const selected = item.condition === condition
              return (
                <Pressable
                  key={condition}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => setItem(index, { condition })}
                  className={`min-h-11 justify-center rounded-full border px-4 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface-muted'}`}
                >
                  <Text className="text-xs font-semibold text-fg">
                    {getConditionLabel(condition)}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          <TextField
            label="Ghi chú"
            value={item.note}
            maxLength={500}
            onChangeText={note => setItem(index, { note })}
          />
          <Button
            variant="ghost"
            disabled={disabled}
            accessibilityLabel={`Xóa dòng ${index + 1}`}
            onPress={() =>
              onChange({
                ...draft,
                items: draft.items.filter((_, i) => i !== index),
              })
            }
          >
            Xóa dòng này
          </Button>
        </View>
      ))}
      {draft.items.length < MOVE_OUT_MAX_ITEMS ? (
        <Button
          variant="secondary"
          disabled={disabled}
          onPress={() =>
            onChange({ ...draft, items: [...draft.items, { ...EMPTY_ITEM }] })
          }
        >
          Thêm thiết bị
        </Button>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
