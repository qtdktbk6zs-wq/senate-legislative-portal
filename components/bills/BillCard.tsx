import Link from 'next/link'
import type { BillSummary } from '@/lib/data/types'
import { BillStatusBadge } from './BillStatusBadge'

interface BillCardProps {
  bill: BillSummary
  authorNames?: Record<string, string> // email → display name
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// Renders <td> cells only — must be placed inside a <tr> by the parent.
export function BillCard({ bill, authorNames = {} }: BillCardProps) {
  const primaryName = authorNames[bill.primaryAuthor] ?? bill.primaryAuthor
  const coAuthorNames = bill.coAuthors.map((e) => authorNames[e] ?? e)

  return (
    <>
      <td className="px-4 py-3 align-top">
        <Link
          href={`/bills/${bill.id}`}
          className="text-sm font-medium text-accent underline-offset-2 hover:underline"
        >
          {bill.shortTitle}
        </Link>
        <p className="mt-0.5 text-xs text-ink-muted">{bill.committee}</p>
      </td>
      <td className="px-4 py-3 align-top text-sm text-ink-muted">
        <span>{primaryName}</span>
        {coAuthorNames.length > 0 && (
          <span className="block text-xs text-ink-muted">
            + {coAuthorNames.join(', ')}
          </span>
        )}
      </td>
      <td className="px-4 py-3 align-top">
        <BillStatusBadge status={bill.status} />
      </td>
      <td className="px-4 py-3 align-top text-sm text-ink-muted">
        {formatDate(bill.submittedAt)}
      </td>
    </>
  )
}
