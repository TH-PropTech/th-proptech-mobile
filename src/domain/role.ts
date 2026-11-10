export type AppRole = 'tenant' | 'landlord'

interface RoleSource {
  userType?: string | null
  roles?: readonly string[] | null
}

const LANDLORD_ALIASES = new Set(['landlord', 'owner', 'host'])
const TENANT_ALIASES = new Set(['tenant', 'renter', 'user', 'customer'])

/** Roles the authenticated account really has. Empty source defaults to tenant. */
export function getAvailableRoles(user?: RoleSource | null): AppRole[] {
  const raw = [user?.userType, ...(user?.roles ?? [])]
  const found = new Set<AppRole>()
  for (const item of raw) {
    const value = item?.trim().toLowerCase()
    if (!value) continue
    if (LANDLORD_ALIASES.has(value)) found.add('landlord')
    else if (TENANT_ALIASES.has(value)) found.add('tenant')
  }
  if (found.size === 0) return ['tenant']
  return (['tenant', 'landlord'] as const).filter(r => found.has(r))
}

export function getDefaultRole(user?: RoleSource | null): AppRole {
  return getAvailableRoles(user)[0] ?? 'tenant'
}

export function canSwitchRole(user?: RoleSource | null): boolean {
  return getAvailableRoles(user).length > 1
}

/** Clamp a requested role to one the account actually holds. */
export function resolveRole(
  requested: AppRole,
  user?: RoleSource | null
): AppRole {
  const roles = getAvailableRoles(user)
  return roles.includes(requested) ? requested : (roles[0] ?? 'tenant')
}
