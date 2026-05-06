import { headers } from 'next/headers'
import Link from 'next/link'
import { getDataStore } from '@/lib/data'
import { BillCard } from '@/components/bills/BillCard'

interface BillsPageProps {
  searchParams: Promise<{ page?: string }>
}

export default async function BillsPage({ searchParams }: BillsPageProps) {
  const { page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1', 10) || 1)
  const pageSize = 20

  const store = getDataStore()
  // Fetch all bills to sort oldest-first for numbering, then paginate
  const { bills: allBills, total } = await store.listBills({ page: 1, pageSize: 10000 })
  const totalPages = Math.ceil(total / pageSize)

  // Sort oldest first (ascending submittedAt) for consistent numbering
  const sorted = [...allBills].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
  const startIdx = (page - 1) * pageSize
  const bills = sorted.slice(startIdx, startIdx + pageSize)

  // Resolve author names
  const senators = await store.listSenators()
  const authorNames: Record<string, string> = {}
  for (const senator of senators) {
    if (senator.firstName || senator.lastName) {
      authorNames[senator.email] = `${senator.firstName} ${senator.lastName}`.trim()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-semibold text-ink"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Bills — USG 3rd Congress
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {total} bill{total !== 1 ? 's' : ''} in the legislative register
          </p>
        </div>
        <Link
          href="/bills/new"
          className="inline-flex items-center bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          style={{ borderRadius: '2px' }}
        >
          File a New Bill
        </Link>
      </div>

      {bills.length === 0 ? (
        <p className="text-sm text-ink-muted">No bills have been filed yet.</p>
      ) : (
        <div className="border border-border" style={{ borderRadius: '2px' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: '#f7f7f5', borderBottom: '1px solid #d4d4d4' }}>
                <th className="px-4 py-2.5 text-left font-medium text-ink-muted w-12">#</th>
                <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Short Title</th>
                <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Author(s)</th>
                <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Status</th>
                <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Filed</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill, idx) => (
                <tr
                  key={bill.id}
                  style={{
                    backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f7f7f5',
                    borderBottom: idx < bills.length - 1 ? '1px solid #d4d4d4' : undefined,
                  }}
                >
                  <td className="px-4 py-3 align-top text-sm text-ink-muted font-medium">
                    {startIdx + idx + 1}
                  </td>
                  <BillCard bill={bill} authorNames={authorNames} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center gap-2 text-sm">
          {page > 1 && (
            <Link
              href={`/bills?page=${page - 1}`}
              className="border border-border px-3 py-1.5 text-ink hover:bg-surface transition-colors"
              style={{ borderRadius: '2px' }}
            >
              ← Previous
            </Link>
          )}
          <span className="text-ink-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={`/bills?page=${page + 1}`}
              className="border border-border px-3 py-1.5 text-ink hover:bg-surface transition-colors"
              style={{ borderRadius: '2px' }}
            >
              Next →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
