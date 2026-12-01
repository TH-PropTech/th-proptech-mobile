import { describe, expect, it } from 'vitest'
import { getNotificationContractHref } from './notification-link'

describe('getNotificationContractHref', () => {
  it('maps a notification that carries a contract id to that contract', () => {
    expect(getNotificationContractHref({ data: { contractId: 'c1' } })).toBe(
      '/contracts/c1'
    )
  })

  it('encodes the id and ignores empty or non-string ids', () => {
    expect(getNotificationContractHref({ data: { contractId: 'a b' } })).toBe(
      '/contracts/a%20b'
    )
    expect(
      getNotificationContractHref({ data: { contractId: '  ' } })
    ).toBeNull()
    expect(getNotificationContractHref({ data: { contractId: 7 } })).toBeNull()
    expect(getNotificationContractHref({})).toBeNull()
  })
})
