import { describe, expect, it } from 'vitest'
import {
  daysUntil,
  earliestUnilateralDate,
  formatTerminationDate,
  getTerminationModeLabel,
  getTerminationResponseLabel,
  getTerminationRoleLabel,
  getTerminationStatusLabel,
  resolveGroundDisplay,
  TERMINATION_NO_GROUND_CODE,
  toDateInputValue,
} from './termination-labels'

describe('termination-labels', () => {
  it('translates all contract termination statuses into Vietnamese', () => {
    expect(getTerminationStatusLabel('pending-counterparty')).toBe(
      'Chờ bên còn lại phản hồi'
    )
    expect(getTerminationStatusLabel('accepted')).toBe(
      'Đã đồng ý, chờ tới ngày chấm dứt'
    )
    expect(getTerminationStatusLabel('rejected')).toBe('Bị từ chối')
    expect(getTerminationStatusLabel('cancelled')).toBe('Đã hủy')
    expect(getTerminationStatusLabel('delivered')).toBe(
      'Đã gửi thông báo, chờ tới ngày chấm dứt'
    )
    expect(getTerminationStatusLabel('effective')).toBe('Đã chấm dứt')
    expect(getTerminationStatusLabel('custom_unknown_status')).toBe(
      'Custom unknown status'
    )
  })

  it('translates modes and responses', () => {
    expect(getTerminationModeLabel('agreement')).toBe('Thỏa thuận chấm dứt')
    expect(getTerminationModeLabel('unilateral')).toBe(
      'Thông báo đơn phương chấm dứt'
    )
    expect(getTerminationResponseLabel('accepted')).toBe('Đã đồng ý')
    expect(getTerminationResponseLabel('rejected')).toBe('Đã từ chối')
    expect(getTerminationResponseLabel('acknowledged')).toBe(
      'Đã nhận thông báo'
    )
    expect(getTerminationResponseLabel('objection')).toBe('Đã phản đối')
  })

  it('translates roles to Vietnamese correctly', () => {
    expect(getTerminationRoleLabel('tenant')).toBe('Khách thuê')
    expect(getTerminationRoleLabel('landlord')).toBe('Chủ nhà')
  })

  it('formats dates and calculates notice days', () => {
    const fixedNow = new Date(2026, 10, 8) // 2026-11-08
    expect(toDateInputValue(fixedNow)).toBe('2026-11-08')
    expect(earliestUnilateralDate(fixedNow, 30)).toBe('2026-12-08')
    expect(earliestUnilateralDate(fixedNow, 15)).toBe('2026-12-08') // enforce min 30
    expect(earliestUnilateralDate(fixedNow, 45)).toBe('2026-12-23')

    expect(daysUntil('2026-11-18', fixedNow)).toBe(10)
    expect(daysUntil('2026-11-08', fixedNow)).toBe(0)
    expect(daysUntil('2026-11-01', fixedNow)).toBe(0)
    expect(formatTerminationDate('2026-12-08')).toBe('08/12/2026')
  })

  it('resolves ground display without leaking raw codes', () => {
    const grounds = [
      {
        code: 'LNO_172_3_A',
        citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
        description: 'Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng',
      },
    ]

    const noGround = resolveGroundDisplay(TERMINATION_NO_GROUND_CODE, grounds)
    expect(noGround.citation).toContain('Bộ luật Dân sự 2015')
    expect(noGround.description).toContain('Không nêu căn cứ luật định')

    const mutual = resolveGroundDisplay('MUTUAL', grounds)
    expect(mutual.citation).toContain('Luật Nhà ở 2023')
    expect(mutual.description).toContain('Hai bên thỏa thuận')

    const specific = resolveGroundDisplay('LNO_172_3_A', grounds)
    expect(specific.citation).toBe('Điểm a khoản 3 Điều 172 Luật Nhà ở 2023')
    expect(specific.description).toBe(
      'Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng'
    )

    const fallback = resolveGroundDisplay('UNKNOWN_GROUND_CODE', grounds)
    expect(fallback.citation).toBe('Căn cứ theo hợp đồng thuê')
    expect(fallback.description).toBe('Unknown ground code')
  })

  it('anti-leak test: never renders UPPER_SNAKE codes into user-facing copy', () => {
    const upperSnakeRegex = /[A-Z]{3,}(_[A-Z0-9]+){2,}/
    const testCodes = [
      'CONTRACT_TERMINATION_PENDING_COUNTERPARTY',
      'LNO_172_2_B',
      'LNO_172_3_A',
      'NO_STATED_GROUND',
      'CONTRACT_TERMINATION_ALREADY_OPEN',
    ]

    for (const code of testCodes) {
      const statusLabel = getTerminationStatusLabel(code)
      expect(statusLabel).not.toMatch(upperSnakeRegex)

      const modeLabel = getTerminationModeLabel(code)
      expect(modeLabel).not.toMatch(upperSnakeRegex)

      const resLabel = getTerminationResponseLabel(code)
      expect(resLabel).not.toMatch(upperSnakeRegex)

      const roleLabel = getTerminationRoleLabel(code)
      expect(roleLabel).not.toMatch(upperSnakeRegex)

      const groundDisplay = resolveGroundDisplay(code)
      expect(groundDisplay.citation).not.toMatch(upperSnakeRegex)
      expect(groundDisplay.description).not.toMatch(upperSnakeRegex)
    }
  })
})
