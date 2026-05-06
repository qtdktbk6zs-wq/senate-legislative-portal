// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { resolvePermissions, isAuthor } from '@/lib/auth/permissions'
import type { Bill } from '@/lib/data/types'

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'test-bill',
    shortTitle: 'Test Bill',
    committee: 'Test Committee',
    keypoints: 'Test keypoints',
    primaryAuthor: 'primary@student.hau.edu.ph',
    coAuthors: ['coauthor@student.hau.edu.ph'],
    status: 'First Reading',
    editCount: 0,
    submittedAt: new Date().toISOString(),
    statusUpdatedAt: new Date().toISOString(),
    statusUpdatedBy: 'primary@student.hau.edu.ph',
    ...overrides,
  }
}

describe('resolvePermissions', () => {
  it('senator has bill:create permission', () => {
    const perms = resolvePermissions(['senator'])
    expect(perms.has('bill:create')).toBe(true)
  })

  it('senator has bill:edit:own permission', () => {
    const perms = resolvePermissions(['senator'])
    expect(perms.has('bill:edit:own')).toBe(true)
  })

  it('senator has bill:status:change permission', () => {
    const perms = resolvePermissions(['senator'])
    expect(perms.has('bill:status:change')).toBe(true)
  })

  it('secretary does NOT have bill:create permission', () => {
    const perms = resolvePermissions(['secretary'])
    expect(perms.has('bill:create')).toBe(false)
  })

  it('secretary does NOT have bill:edit:own permission', () => {
    const perms = resolvePermissions(['secretary'])
    expect(perms.has('bill:edit:own')).toBe(false)
  })

  it('secretary has bill:status:change permission', () => {
    const perms = resolvePermissions(['secretary'])
    expect(perms.has('bill:status:change')).toBe(true)
  })

  it('dual-role user has union of permissions', () => {
    const senatorPerms = resolvePermissions(['senator'])
    const secretaryPerms = resolvePermissions(['secretary'])
    const dualPerms = resolvePermissions(['senator', 'secretary'])

    for (const perm of senatorPerms) {
      expect(dualPerms.has(perm)).toBe(true)
    }
    for (const perm of secretaryPerms) {
      expect(dualPerms.has(perm)).toBe(true)
    }
  })

  it('empty roles returns empty permission set', () => {
    const perms = resolvePermissions([])
    expect(perms.size).toBe(0)
  })
})

describe('isAuthor', () => {
  it('returns true for primary author', () => {
    const bill = makeBill({ primaryAuthor: 'primary@student.hau.edu.ph' })
    expect(isAuthor('primary@student.hau.edu.ph', bill)).toBe(true)
  })

  it('returns true for co-author', () => {
    const bill = makeBill({ coAuthors: ['coauthor@student.hau.edu.ph'] })
    expect(isAuthor('coauthor@student.hau.edu.ph', bill)).toBe(true)
  })

  it('returns false for non-author', () => {
    const bill = makeBill({
      primaryAuthor: 'primary@student.hau.edu.ph',
      coAuthors: ['coauthor@student.hau.edu.ph'],
    })
    expect(isAuthor('other@student.hau.edu.ph', bill)).toBe(false)
  })

  it('returns false for empty coAuthors and non-primary', () => {
    const bill = makeBill({ primaryAuthor: 'primary@student.hau.edu.ph', coAuthors: [] })
    expect(isAuthor('other@student.hau.edu.ph', bill)).toBe(false)
  })
})
