// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { Bill, Senator } from '@/lib/data/types'
import { MAX_EDIT_COUNT } from '@/lib/data/types'

// ─── Mock @vercel/kv ─────────────────────────────────────────────────────────

const kvStore: Record<string, unknown> = {}

const mockKv = {
  get: vi.fn(async (key: string) => kvStore[key] ?? null),
  set: vi.fn(async (key: string, value: unknown) => {
    kvStore[key] = value
  }),
}

vi.mock('@vercel/kv', () => ({ kv: mockKv }))

const { VercelKVStore } = await import('@/lib/data/VercelKVStore')

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: `bill-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    shortTitle: 'An Act on Testing',
    committee: 'Committee on Testing',
    keypoints: 'Key point 1\nKey point 2',
    primaryAuthor: 'author@student.hau.edu.ph',
    coAuthors: [],
    status: 'First Reading',
    editCount: 0,
    submittedAt: new Date().toISOString(),
    statusUpdatedAt: new Date().toISOString(),
    statusUpdatedBy: 'author@student.hau.edu.ph',
    ...overrides,
  }
}

function makeSenator(overrides: Partial<Senator> = {}): Senator {
  return {
    email: `senator-${Date.now()}@student.hau.edu.ph`,
    firstName: 'Jane',
    lastName: 'Doe',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('VercelKVStore', () => {
  let store: InstanceType<typeof VercelKVStore>

  beforeEach(() => {
    // Clear the in-memory store and reset mocks
    for (const key of Object.keys(kvStore)) {
      delete kvStore[key]
    }
    mockKv.get.mockClear()
    mockKv.set.mockClear()
    store = new VercelKVStore()
  })

  // ─── Senators ───────────────────────────────────────────────────────────────

  describe('getSenator', () => {
    it('returns null for unknown email', async () => {
      const result = await store.getSenator('unknown@student.hau.edu.ph')
      expect(result).toBeNull()
    })

    it('returns senator when it exists', async () => {
      const senator = makeSenator({ email: 'known@student.hau.edu.ph' })
      kvStore['senator:known@student.hau.edu.ph'] = senator
      const result = await store.getSenator('known@student.hau.edu.ph')
      expect(result).toEqual(senator)
    })
  })

  describe('upsertSenator', () => {
    it('creates a new senator and adds to index', async () => {
      const senator = makeSenator({ email: 'new@student.hau.edu.ph' })
      await store.upsertSenator(senator)

      expect(kvStore['senator:new@student.hau.edu.ph']).toEqual(senator)
      expect(kvStore['senator:index']).toContain('new@student.hau.edu.ph')
    })

    it('updates an existing senator without duplicating index', async () => {
      const senator = makeSenator({ email: 'existing@student.hau.edu.ph' })
      await store.upsertSenator(senator)
      await store.upsertSenator({ ...senator, firstName: 'Updated' })

      const index = kvStore['senator:index'] as string[]
      expect(index.filter((e) => e === 'existing@student.hau.edu.ph')).toHaveLength(1)
      expect((kvStore['senator:existing@student.hau.edu.ph'] as Senator).firstName).toBe('Updated')
    })
  })

  describe('listSenators', () => {
    it('returns all senators from index', async () => {
      const s1 = makeSenator({ email: 'a@student.hau.edu.ph' })
      const s2 = makeSenator({ email: 'b@student.hau.edu.ph' })
      await store.upsertSenator(s1)
      await store.upsertSenator(s2)

      const result = await store.listSenators()
      expect(result).toHaveLength(2)
    })

    it('returns empty array when no senators', async () => {
      const result = await store.listSenators()
      expect(result).toEqual([])
    })
  })

  // ─── Bills ──────────────────────────────────────────────────────────────────

  describe('getBill', () => {
    it('returns null for unknown id', async () => {
      const result = await store.getBill('nonexistent')
      expect(result).toBeNull()
    })
  })

  describe('createBill / getBill', () => {
    it('round-trips a bill', async () => {
      const bill = makeBill({ id: 'kv-bill-1' })
      await store.createBill(bill)
      const result = await store.getBill('kv-bill-1')
      expect(result).toEqual(bill)
    })

    it('adds bill id to index', async () => {
      const bill = makeBill({ id: 'kv-bill-idx' })
      await store.createBill(bill)
      expect(kvStore['bill:index']).toContain('kv-bill-idx')
    })
  })

  describe('listBills', () => {
    it('returns paginated summaries', async () => {
      const bills = Array.from({ length: 25 }, (_, i) =>
        makeBill({ id: `kv-list-${i}` })
      )
      for (const bill of bills) {
        await store.createBill(bill)
      }

      const result = await store.listBills({ page: 1, pageSize: 20 })
      expect(result.bills).toHaveLength(20)
      expect(result.total).toBe(25)
    })

    it('page 2 returns remaining bills', async () => {
      const bills = Array.from({ length: 25 }, (_, i) =>
        makeBill({ id: `kv-p2-${i}` })
      )
      for (const bill of bills) {
        await store.createBill(bill)
      }

      const result = await store.listBills({ page: 2, pageSize: 20 })
      expect(result.bills).toHaveLength(5)
    })

    it('returns BillSummary (no keypoints)', async () => {
      const bill = makeBill({ id: 'kv-summary', keypoints: 'Some keypoints' })
      await store.createBill(bill)

      const result = await store.listBills()
      expect(result.bills).toHaveLength(1)
      expect((result.bills[0] as Record<string, unknown>).keypoints).toBeUndefined()
    })
  })

  describe('updateBill', () => {
    it('increments editCount and applies patch', async () => {
      const bill = makeBill({ id: 'kv-edit', editCount: 0 })
      await store.createBill(bill)

      const updated = await store.updateBill('kv-edit', { shortTitle: 'Updated' })
      expect(updated.editCount).toBe(1)
      expect(updated.shortTitle).toBe('Updated')
    })

    it('rejects when editCount is at MAX_EDIT_COUNT', async () => {
      const bill = makeBill({ id: 'kv-max-edit', editCount: MAX_EDIT_COUNT })
      await store.createBill(bill)

      await expect(store.updateBill('kv-max-edit', { shortTitle: 'New' })).rejects.toThrow()
    })

    it('throws for unknown bill id', async () => {
      await expect(store.updateBill('nonexistent', { shortTitle: 'X' })).rejects.toThrow()
    })
  })

  describe('updateBillStatus', () => {
    it('updates status and records actor', async () => {
      const bill = makeBill({ id: 'kv-status', status: 'First Reading' })
      await store.createBill(bill)

      const updated = await store.updateBillStatus('kv-status', 'Second Reading', 'actor@student.hau.edu.ph')
      expect(updated.status).toBe('Second Reading')
      expect(updated.statusUpdatedBy).toBe('actor@student.hau.edu.ph')
    })

    it('rejects finalized bills', async () => {
      const bill = makeBill({ id: 'kv-finalized', status: 'Approved' })
      await store.createBill(bill)

      await expect(
        store.updateBillStatus('kv-finalized', 'First Reading', 'actor@student.hau.edu.ph')
      ).rejects.toThrow()
    })

    it('throws for unknown bill id', async () => {
      await expect(
        store.updateBillStatus('nonexistent', 'Second Reading', 'actor@student.hau.edu.ph')
      ).rejects.toThrow()
    })
  })

  // ─── Roles ──────────────────────────────────────────────────────────────────

  describe('getUserRoles', () => {
    it('returns empty array for unknown email', async () => {
      const result = await store.getUserRoles('nobody@student.hau.edu.ph')
      expect(result).toEqual([])
    })
  })

  describe('setUserRoles / getUserRoles', () => {
    it('round-trips roles', async () => {
      await store.setUserRoles('senator@student.hau.edu.ph', ['senator'])
      const result = await store.getUserRoles('senator@student.hau.edu.ph')
      expect(result).toEqual(['senator'])
    })

    it('updates existing roles', async () => {
      await store.setUserRoles('multi@student.hau.edu.ph', ['senator'])
      await store.setUserRoles('multi@student.hau.edu.ph', ['senator', 'secretary'])
      const result = await store.getUserRoles('multi@student.hau.edu.ph')
      expect(result).toEqual(['senator', 'secretary'])
    })
  })

  describe('listRoles', () => {
    it('returns roles for all senators in index', async () => {
      const senator = makeSenator({ email: 'role-test@student.hau.edu.ph' })
      await store.upsertSenator(senator)
      await store.setUserRoles('role-test@student.hau.edu.ph', ['senator'])

      const roles = await store.listRoles()
      expect(roles.some((r) => r.email === 'role-test@student.hau.edu.ph')).toBe(true)
    })

    it('returns empty array when no senators', async () => {
      const roles = await store.listRoles()
      expect(roles).toEqual([])
    })
  })
})
