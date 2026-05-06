import type { UserRole, Bill } from '@/lib/data/types'

export type Permission =
  | 'bill:create'
  | 'bill:edit:own'
  | 'bill:status:change'
  | 'profile:read:own'
  | 'profile:edit:own'

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  senator: [
    'bill:create',
    'bill:edit:own',
    'bill:status:change',
    'profile:read:own',
    'profile:edit:own',
  ],
  secretary: [
    'bill:status:change',
    'profile:read:own',
    'profile:edit:own',
  ],
}

export function resolvePermissions(roles: UserRole[]): Set<Permission> {
  const permissions = new Set<Permission>()
  for (const role of roles) {
    const rolePerms = ROLE_PERMISSIONS[role] ?? []
    for (const perm of rolePerms) {
      permissions.add(perm)
    }
  }
  return permissions
}

export function isAuthor(email: string, bill: Bill): boolean {
  return bill.primaryAuthor === email || bill.coAuthors.includes(email)
}
