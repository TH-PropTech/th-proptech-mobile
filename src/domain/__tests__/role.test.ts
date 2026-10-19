import { describe, expect, it } from 'vitest'
import {
  canSwitchRole,
  getAvailableRoles,
  getDefaultRole,
  resolveRole,
} from '../role'

describe('role helper', () => {
  it('defaults to tenant with no data', () => {
    expect(getAvailableRoles(undefined)).toEqual(['tenant'])
    expect(getDefaultRole({})).toBe('tenant')
  })
  it('landlord-only locks to landlord', () => {
    const u = { role: 'LANDLORD' }
    expect(getDefaultRole(u)).toBe('landlord')
    expect(canSwitchRole(u)).toBe(false)
    expect(resolveRole('tenant', u)).toBe('landlord')
  })
  it('both roles allow switching', () => {
    const u = { role: 'tenant', roles: ['landlord'] }
    expect(canSwitchRole(u)).toBe(true)
    expect(resolveRole('landlord', u)).toBe('landlord')
  })
  it('tenant cannot become landlord', () => {
    expect(resolveRole('landlord', { role: 'tenant' })).toBe('tenant')
  })
})
