// @vitest-environment node
// Feature: senate-legislative-portal, Property 21: Permission union for dual-role users
import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { expect } from 'vitest'
import { resolvePermissions } from '@/lib/auth/permissions'
import type { UserRole } from '@/lib/data/types'

describe('Property 21: Permission union for dual-role users', () => {
  it('resolvePermissions(["senator", "secretary"]) is a superset of each individual role', () => {
    fc.assert(
      fc.property(
        fc.constant(['senator', 'secretary'] as UserRole[]),
        (roles) => {
          const dualPerms = resolvePermissions(roles)
          const senatorPerms = resolvePermissions(['senator'])
          const secretaryPerms = resolvePermissions(['secretary'])

          for (const perm of senatorPerms) {
            expect(dualPerms.has(perm)).toBe(true)
          }
          for (const perm of secretaryPerms) {
            expect(dualPerms.has(perm)).toBe(true)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
