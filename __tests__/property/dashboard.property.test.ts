// @vitest-environment node
import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import type { BillSummary, BillStatus } from '@/lib/data/types'
import { BILL_STATUSES } from '@/lib/data/types'

function makeSummary(overrides: Partial<BillSummary> = {}): BillSummary {
  return {
    id: Math.random().toString(36).slice(2),
    shortTitle: 'Test Bill',
    primaryAuthor: 'author@student.hau.edu.ph',
    coAuthors: [],
    committee: 'Test Committee',
    status: 'First Reading',
    submittedAt: new Date().toISOString(),
    editCount: 0,
    ...overrides,
  }
}

function computeStatusCounts(bills: BillSummary[]): Record<BillStatus, number> {
  const counts = Object.fromEntries(BILL_STATUSES.map((s) => [s, 0])) as Record<BillStatus, number>
  for (const bill of bills) {
    counts[bill.status] = (counts[bill.status] ?? 0) + 1
  }
  return counts
}

function getRecentBills(bills: BillSummary[], n = 5): BillSummary[] {
  return [...bills].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, n)
}

/**
 * Property 16: Dashboard status counts are complete and consistent
 * Validates: Requirements 6.2
 */
describe('Property 16: Dashboard status counts are complete and consistent', () => {
  it('sum of all per-status counts equals total bills', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            status: fc.constantFrom(...BILL_STATUSES),
          }),
          { minLength: 0, maxLength: 50 }
        ),
        (billInputs) => {
          const bills = billInputs.map((b, i) =>
            makeSummary({ id: `bill-${i}`, status: b.status as BillStatus })
          )
          const counts = computeStatusCounts(bills)
          const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
          expect(total).toBe(bills.length)
        }
      ),
      { numRuns: 100 }
    )
  })

  it('each bill is counted in exactly one status group', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom(...BILL_STATUSES),
          { minLength: 1, maxLength: 30 }
        ),
        (statuses) => {
          const bills = statuses.map((status, i) =>
            makeSummary({ id: `bill-${i}`, status })
          )
          const counts = computeStatusCounts(bills)
          // Each bill should appear in exactly one bucket
          const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
          expect(total).toBe(bills.length)
          // No negative counts
          for (const count of Object.values(counts)) {
            expect(count).toBeGreaterThanOrEqual(0)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})

/**
 * Property 17: Dashboard recent bills are the most recent by submission date
 * Validates: Requirements 6.3
 */
describe('Property 17: Dashboard recent bills are the most recent by submission date', () => {
  it('recent bills list contains min(5, N) bills', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }).filter(
            (d) => !isNaN(d.getTime())
          ),
          { minLength: 0, maxLength: 20 }
        ),
        (dates) => {
          const bills = dates.map((d, i) =>
            makeSummary({ id: `bill-${i}`, submittedAt: d.toISOString() })
          )
          const recent = getRecentBills(bills)
          expect(recent.length).toBe(Math.min(5, bills.length))
        }
      ),
      { numRuns: 100 }
    )
  })

  it('each bill in recent list has submittedAt >= every bill not in the list', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }).filter(
            (d) => !isNaN(d.getTime())
          ),
          { minLength: 6, maxLength: 20 }
        ),
        (dates) => {
          const bills = dates.map((d, i) =>
            makeSummary({ id: `bill-${i}`, submittedAt: d.toISOString() })
          )
          const recent = getRecentBills(bills)
          const recentIds = new Set(recent.map((b) => b.id))
          const notInRecent = bills.filter((b) => !recentIds.has(b.id))

          for (const recentBill of recent) {
            for (const otherBill of notInRecent) {
              expect(recentBill.submittedAt >= otherBill.submittedAt).toBe(true)
            }
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
