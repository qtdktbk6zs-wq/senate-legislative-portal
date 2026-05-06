// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import os from 'os'
import fs from 'fs/promises'
import path from 'path'
import { LocalJsonStore } from '@/lib/data/LocalJsonStore'
import { createBillSchema } from '@/lib/validation/billSchema'
import { isAuthor } from '@/lib/auth/permissions'
import type { Bill } from '@/lib/data/types'
import { FINALIZED_STATUSES, MAX_EDIT_COUNT } from '@/lib/data/types'

let counter = 0
function uniqueDir() {
  return path.join(os.tmpdir(), `bills-prop-test-${Date.now()}-${++counter}`)
}

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: `bill-${Math.random().toString(36).slice(2)}`,
    shortTitle: 'Test Bill',
    committee: 'Test Committee',
    keypoints: 'Key points',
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

/**
 * Property 7: Bill creation validation rejects missing mandatory fields
 * Validates: Requirements 3.3, 3.5
 */
describe('Property 7: Bill creation validation rejects missing mandatory fields', () => {
  it('rejects payloads with missing or empty required fields', () => {
    fc.assert(
      fc.property(
        fc.record({
          shortTitle: fc.oneof(fc.constant(''), fc.constant(undefined)),
          committee: fc.string({ minLength: 1 }),
          keypoints: fc.string({ minLength: 1 }),
        }),
        (payload) => {
          const result = createBillSchema.safeParse(payload)
          expect(result.success).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 8: PDF link validation rejects malformed URLs
 * Validates: Requirements 3.6, 3.7
 */
describe('Property 8: PDF link validation rejects malformed URLs', () => {
  it('rejects non-URL strings as pdfLink', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter(
          (s) => {
            try { new URL(s); return false } catch { return true }
          }
        ).filter((s) => s !== ''),
        (badUrl) => {
          const result = createBillSchema.safeParse({
            shortTitle: 'Title',
            committee: 'Committee',
            keypoints: 'Points',
            pdfLink: badUrl,
          })
          expect(result.success).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 9: Bill creation round-trip preserves all fields
 * Validates: Requirements 3.2, 3.8, 3.9
 */
describe('Property 9: Bill creation round-trip preserves all fields', () => {
  let dataDir: string
  let store: LocalJsonStore

  beforeEach(() => { dataDir = uniqueDir(); store = new LocalJsonStore(dataDir) })
  afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }) })

  it('created bill has correct initial state', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          shortTitle: fc.string({ minLength: 1 }),
          committee: fc.string({ minLength: 1 }),
          keypoints: fc.string({ minLength: 1 }),
        }),
        async (input) => {
          const now = new Date().toISOString()
          const bill = makeBill({
            ...input,
            status: 'First Reading',
            editCount: 0,
            submittedAt: now,
          })
          await store.createBill(bill)
          const fetched = await store.getBill(bill.id)
          expect(fetched).not.toBeNull()
          expect(fetched!.shortTitle).toBe(input.shortTitle)
          expect(fetched!.committee).toBe(input.committee)
          expect(fetched!.keypoints).toBe(input.keypoints)
          expect(fetched!.status).toBe('First Reading')
          expect(fetched!.editCount).toBe(0)
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 10: Bill edit authorization — only authors may edit
 * Validates: Requirements 3.10, 13.5
 */
describe('Property 10: Bill edit authorization — only authors may edit', () => {
  it('isAuthor returns false for non-authors and true for authors', () => {
    fc.assert(
      fc.property(
        fc.emailAddress(),
        fc.emailAddress(),
        fc.array(fc.emailAddress(), { minLength: 0, maxLength: 3 }),
        (primaryAuthor, nonAuthor, coAuthors) => {
          fc.pre(nonAuthor !== primaryAuthor && !coAuthors.includes(nonAuthor))
          const bill = makeBill({ primaryAuthor, coAuthors })
          expect(isAuthor(nonAuthor, bill)).toBe(false)
          expect(isAuthor(primaryAuthor, bill)).toBe(true)
          for (const co of coAuthors) {
            expect(isAuthor(co, bill)).toBe(true)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 13: Finalized bills reject further status changes
 * Validates: Requirements 5.1, 5.4
 */
describe('Property 13: Finalized bills reject further status changes', () => {
  const dirs: string[] = []

  afterEach(async () => {
    for (const d of dirs) {
      await fs.rm(d, { recursive: true, force: true })
    }
    dirs.length = 0
  })

  it('updateBillStatus throws for finalized bills', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...FINALIZED_STATUSES),
        async (finalStatus) => {
          // Use a fresh store per iteration to avoid poisoned write queues
          const dataDir = uniqueDir()
          dirs.push(dataDir)
          const store = new LocalJsonStore(dataDir)

          const bill = makeBill({ status: finalStatus })
          await store.createBill(bill)
          let threw = false
          try {
            await store.updateBillStatus(bill.id, 'First Reading', 'actor@student.hau.edu.ph')
          } catch {
            threw = true
          }
          expect(threw).toBe(true)
          // Status must remain unchanged
          const unchanged = await store.getBill(bill.id)
          expect(unchanged!.status).toBe(finalStatus)
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 19: Edit count increments monotonically
 * Validates: Requirements 12.1, 12.2
 */
describe('Property 19: Edit count increments monotonically', () => {
  let dataDir: string
  let store: LocalJsonStore

  beforeEach(() => { dataDir = uniqueDir(); store = new LocalJsonStore(dataDir) })
  afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }) })

  it('editCount equals K after K valid edits', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: MAX_EDIT_COUNT }),
        async (k) => {
          const bill = makeBill({ editCount: 0 })
          await store.createBill(bill)
          for (let i = 0; i < k; i++) {
            await store.updateBill(bill.id, { shortTitle: `Edit ${i}` })
          }
          const updated = await store.getBill(bill.id)
          expect(updated!.editCount).toBe(k)
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 20: Edit limit enforcement
 * Validates: Requirements 12.5
 */
describe('Property 20: Edit limit enforcement', () => {
  const dirs: string[] = []

  afterEach(async () => {
    for (const d of dirs) {
      await fs.rm(d, { recursive: true, force: true })
    }
    dirs.length = 0
  })

  it('rejects edits when editCount is MAX_EDIT_COUNT', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        async (newTitle) => {
          // Use a fresh store per iteration to avoid poisoned write queues
          const dataDir = uniqueDir()
          dirs.push(dataDir)
          const store = new LocalJsonStore(dataDir)

          const bill = makeBill({ editCount: MAX_EDIT_COUNT })
          await store.createBill(bill)
          let threw = false
          try {
            await store.updateBill(bill.id, { shortTitle: newTitle })
          } catch {
            threw = true
          }
          expect(threw).toBe(true)
          const unchanged = await store.getBill(bill.id)
          expect(unchanged!.editCount).toBe(MAX_EDIT_COUNT)
          expect(unchanged!.shortTitle).toBe(bill.shortTitle)
        }
      ),
      { numRuns: 100 }
    )
  })
})
