import type { BillStatus } from '@/lib/data/types'
import { BILL_STATUSES } from '@/lib/data/types'
import { Badge } from '@/components/ui/Badge'

interface StatusSummaryProps {
  counts: Record<BillStatus, number>
}

export function StatusSummary({ counts }: StatusSummaryProps) {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)

  return (
    <section aria-labelledby="status-summary-heading">
      <h2
        id="status-summary-heading"
        className="mb-4 text-lg font-semibold text-ink"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        Legislative Status Overview
      </h2>
      <div className="border border-border" style={{ borderRadius: '2px' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: '#f7f7f5', borderBottom: '1px solid #d4d4d4' }}>
              <th className="px-4 py-2.5 text-left font-medium text-ink-muted">Status</th>
              <th className="px-4 py-2.5 text-right font-medium text-ink-muted">Bills</th>
            </tr>
          </thead>
          <tbody>
            {BILL_STATUSES.map((status, idx) => (
              <tr
                key={status}
                style={{
                  backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f7f7f5',
                  borderBottom: idx < BILL_STATUSES.length - 1 ? '1px solid #d4d4d4' : undefined,
                }}
              >
                <td className="px-4 py-2.5">
                  <Badge status={status} />
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-ink">
                  {counts[status] ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '1px solid #d4d4d4', backgroundColor: '#f7f7f5' }}>
              <td className="px-4 py-2.5 text-sm font-medium text-ink-muted">Total</td>
              <td className="px-4 py-2.5 text-right font-semibold text-ink">{total}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
