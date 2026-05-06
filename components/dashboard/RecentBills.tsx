import Link from 'next/link'
import type { BillSummary } from '@/lib/data/types'
import { Badge } from '@/components/ui/Badge'

interface RecentBillsProps {
  bills: BillSummary[]
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function RecentBills({ bills }: RecentBillsProps) {
  if (bills.length === 0) {
    return (
      <section aria-labelledby="recent-bills-heading">
        <h2
          id="recent-bills-heading"
          className="mb-4 text-lg font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Recently Filed Bills
        </h2>
        <p className="text-sm text-ink-muted">No bills have been filed yet.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="recent-bills-heading">
      <h2
        id="recent-bills-heading"
        className="mb-4 text-lg font-semibold text-ink"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        Recently Filed Bills
      </h2>
      <div className="border border-border" style={{ borderRadius: '2px' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: '#f7f7f5', borderBottom: '1px solid #d4d4d4' }}>
              <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Short Title</th>
              <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Primary Author</th>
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
                <td className="px-4 py-2.5">
                  <Link
                    href={`/bills/${bill.id}`}
                    className="text-accent underline-offset-2 hover:underline"
                  >
                    {bill.shortTitle}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-ink-muted">{bill.primaryAuthor}</td>
                <td className="px-4 py-2.5">
                  <Badge status={bill.status} />
                </td>
                <td className="px-4 py-2.5 text-ink-muted">{formatDate(bill.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
