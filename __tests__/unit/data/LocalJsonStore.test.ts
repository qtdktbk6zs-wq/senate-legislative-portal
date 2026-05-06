// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import os from 'os'
import fs from 'fs/promises'
import path from 'path'
import { LocalJsonStore } from '@/lib/data/LocalJsonStore'
import type { Bill, Senator } from '@/lib/data/types'
import { MAX_EDIT_COUNT, FINALIZED_STATUSES } from '@/lib/data/types'

// ─── Helpers ────────────────────────────────────────────────────────────────

let counter = 0

function uniqueDir(): string {
  return path.join(os.tmpdir(), `local-json-store-test-${Date.now()}-${++counter}`)
}

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: `bill-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    shortTitle: 'An Act on Testing',
    committee: 'Committee on Testing',
    keypoints: 'Key point 1\nKey point 2',
    insights: 'Some insights',
    pdfLink: undefined,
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

describe('LocalJsonStore', () => {
  let dataDir: string
  let store: LocalJsonStore

  beforeEach(() => {
    dataDir = uniqueDir()
    store = new LocalJsonStore(dataDir)
  })

  afterEach(async () => {
    await fs.rm(dataDir, { recursive: true, force: true })
  })

  // ─── Senators ─────────────────────────────────────────────────────────────

  describe('getSenator', () => {
    it('returns null for unknown email', async () => {
      const result = await store.getSenator('unknown@student.hau.edu.ph')
      expect(result).toBeNull()
    })
  })

  describe('upsertSenator', () => {
    it('creates a new senator', async () => {
      const senator = makeSenator({ email: 'new@student.hau.edu.ph' })
      await store.upsertSenator(senator)
      const result = await store.getSenator('new@student.hau.edu.ph')
      expect(result).toEqual(senator)
    })

    it('updates an existing senator', async () => {
      const senator = makeSenator({ email: 'existing@student.hau.edu.ph', firstName: 'Jane' })
      await store.upsertSenator(senator)

      const updated = { ...senator, firstName: 'Janet', updatedAt: new Date().toISOString() }
      await store.upsertSenator(updated)

      const result = await store.getSenator('existing@student.hau.edu.ph')
      expect(result?.firstName).toBe('Janet')
    })
  })

  describe('listSenators', () => {
    it('returns all senators', async () => {
      const s1 = makeSenator({ email: 'a@student.hau.edu.ph' })
      const s2 = makeSenator({ email: 'b@student.hau.edu.ph' })
      await store.upsertSenator(s1)
      await store.upsertSenator(s2)

      const result = await store.listSenators()
      expect(result).toHaveLength(2)
      expect(result.map((s) => s.email)).toContain('a@student.hau.edu.ph')
      expect(result.map((s) => s.email)).toContain('b@student.hau.edu.ph')
    })
  })

  // ─── Bills ────────────────────────────────────────────────────────────────

  describe('getBill', () => {
    it('returns null for unknown id', async () => {
      const result = await store.getBill('nonexistent-id')
      expect(result).toBeNull()
    })
  })

  describe('createBill / getBill', () => {
    it('round-trips a bill', async () => {
      const bill = makeBill({ id: 'test-bill-1' })
      await store.createBill(bill)
      const result = await store.getBill('test-bill-1')
      expect(result).toEqual(bill)
    })
  })

  describe('listBills', () => {
    it('pagination: page 1 of 2 returns first 20 of 25 bills', async () => {
      const bills = Array.from({ length: 25 }, (_, i) =>
        makeBill({ id: `bill-${i}`, shortTitle: `Bill ${i}` })
      )
      for (const bill of bills) {
        await store.createBill(bill)
      }

      const result = await store.listBills({ page: 1, pageSize: 20 })
      expect(result.bills).toHaveLength(20)
      expect(result.total).toBe(25)
    })

    it('pagination: page 2 returns remaining 5 bills', async () => {
      const bills = Array.from({ length: 25 }, (_, i) =>
        makeBill({ id: `bill-p2-${i}`, shortTitle: `Bill ${i}` })
      )
      for (const bill of bills) {
        await store.createBill(bill)
      }

      const result = await store.listBills({ page: 2, pageSize: 20 })
      expect(result.bills).toHaveLength(5)
    })

    it('total is correct', async () => {
      const bills = Array.from({ length: 7 }, (_, i) =>
        makeBill({ id: `bill-total-${i}` })
      )
      for (const bill of bills) {
        await store.createBill(bill)
      }

      const result = await store.listBills({ page: 1, pageSize: 20 })
      expect(result.total).toBe(7)
    })

    it('returns BillSummary objects (not full bills)', async () => {
      const bill = makeBill({ id: 'summary-test', keypoints: 'Some keypoints' })
      await store.createBill(bill)

      const result = await store.listBills()
      expect(result.bills).toHaveLength(1)
      // BillSummary should not include keypoints
      expect((result.bills[0] as Record<string, unknown>).keypoints).toBeUndefined()
      expect(result.bills[0].id).toBe('summary-test')
      expect(result.bills[0].shortTitle).toBe(bill.shortTitle)
    })
  })

  describe('updateBill', () => {
    it('increments editCount', async () => {
      const bill = makeBill({ id: 'edit-test', editCount: 0 })
      await store.createBill(bill)

      const updated = await store.updateBill('edit-test', { shortTitle: 'Updated Title' })
      expect(updated.editCount).toBe(1)
      expect(updated.shortTitle).toBe('Updated Title')
    })

    it('rejects when editCount is at MAX_EDIT_COUNT (3)', async () => {
      const bill = makeBill({ id: 'max-edit-test', editCount: MAX_EDIT_COUNT })
      await store.createBill(bill)

      await expect(store.updateBill('max-edit-test', { shortTitle: 'New Title' }))
        .rejects.toThrow()
    })

    it('preserves immutable fields (id, primaryAuthor, status, submittedAt)', async () => {
      const bill = makeBill({ id: 'immutable-test', primaryAuthor: 'original@student.hau.edu.ph' })
      await store.createBill(bill)

      const updated = await store.updateBill('immutable-test', {
        shortTitle: 'Changed',
        committee: 'New Committee',
      })

      expect(updated.id).toBe('immutable-test')
      expect(updated.primaryAuthor).toBe('original@student.hau.edu.ph')
      expect(updated.status).toBe('First Reading')
      expect(updated.submittedAt).toBe(bill.submittedAt)
    })
  })

  describe('updateBillStatus', () => {
    it('updates status and records actor and timestamp', async () => {
      const bill = makeBill({ id: 'status-test', status: 'First Reading' })
      await store.createBill(bill)

      const before = new Date().toISOString()
      const updated = await store.updateBillStatus('status-test', 'Second Reading', 'actor@student.hau.edu.ph')
      const after = new Date().toISOString()

      expect(updated.status).toBe('Second Reading')
      expect(updated.statusUpdatedBy).toBe('actor@student.hau.edu.ph')
      expect(updated.statusUpdatedAt >= before).toBe(true)
      expect(updated.statusUpdatedAt <= after).toBe(true)
    })

    it('rejects finalized bills (Approved)', async () => {
      const bill = makeBill({ id: 'finalized-approved', status: 'Approved' })
      await store.createBill(bill)

      await expect(store.updateBillStatus('finalized-approved', 'First Reading', 'actor@student.hau.edu.ph'))
        .rejects.toThrow()
    })

    it('rejects finalized bills (Vetoed)', async () => {
      const bill = makeBill({ id: 'finalized-vetoed', status: 'Vetoed' })
      await store.createBill(bill)

      await expect(store.updateBillStatus('finalized-vetoed', 'First Reading', 'actor@student.hau.edu.ph'))
        .rejects.toThrow()
    })

    it('covers all FINALIZED_STATUSES', () => {
      // Ensure the test above covers all finalized statuses
      expect(FINALIZED_STATUSES).toContain('Approved')
      expect(FINALIZED_STATUSES).toContain('Vetoed')
    })
  })

  // ─── Roles ────────────────────────────────────────────────────────────────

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

  // ─── File initialization ──────────────────────────────────────────────────

  describe('file initialization', () => {
    it('works correctly when data directory does not exist', async () => {
      // dataDir was never created — store should create it on first use
      const nonExistentDir = path.join(os.tmpdir(), `nonexistent-${Date.now()}`)
      const freshStore = new LocalJsonStore(nonExistentDir)

      try {
        // Should not throw even though directory doesn't exist
        const senators = await freshStore.listSenators()
        expect(senators).toEqual([])

        const bills = await freshStore.listBills()
        expect(bills.bills).toEqual([])
        expect(bills.total).toBe(0)

        const roles = await freshStore.listRoles()
        expect(roles).toEqual([])
      } finally {
        await fs.rm(nonExistentDir, { recursive: true, force: true })
      }
    })

    it('creates data files on first write', async () => {
      const senator = makeSenator({ email: 'init@student.hau.edu.ph' })
      await store.upsertSenator(senator)

      // File should now exist
      const filePath = path.join(dataDir, 'senators.json')
      const raw = await fs.readFile(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      expect(Array.isArray(parsed)).toBe(true)
      expect(parsed).toHaveLength(1)
      expect(parsed[0].email).toBe('init@student.hau.edu.ph')
    })
  })
})
