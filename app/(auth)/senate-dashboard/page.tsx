import Link from 'next/link'
import { getDataStore } from '@/lib/data'
import { StatusSummary } from '@/components/dashboard/StatusSummary'
import { RecentBills } from '@/components/dashboard/RecentBills'
import type { BillStatus, BillSummary } from '@/lib/data/types'
import { BILL_STATUSES } from '@/lib/data/types'

export default async function SenateDashboardPage() {
  const store = getDataStore()
  const { bills } = await store.listBills({ page: 1, pageSize: 1000 })

  // Compute status counts
  const counts = Object.fromEntries(
    BILL_STATUSES.map((s) => [s, 0])
  ) as Record<BillStatus, number>

  for (const bill of bills) {
    counts[bill.status] = (counts[bill.status] ?? 0) + 1
  }

  // Five most recent bills by submittedAt descending
  const recentBills: BillSummary[] = [...bills]
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(0, 5)

  return (
    <div className="space-y-10">
      <div>
        <h1
          className="mb-1 text-2xl font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Senate Dashboard
        </h1>
        <p className="text-sm text-ink-muted">
          University Senate — Holy Angel University Student Government · USG 3rd Congress
        </p>
      </div>

      {/* Navigation cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { href: '/bills', label: 'View All Bills', description: 'Browse the full legislative register.' },
          { href: '/bills/new', label: 'File a New Bill', description: 'Submit a new bill proposal.' },
          { href: '/profile', label: 'My Profile', description: 'Update your name and details.' },
        ].map(({ href, label, description }) => (
          <Link
            key={href}
            href={href}
            className="block border border-border bg-white p-5 hover:bg-surface transition-colors"
            style={{ borderRadius: '2px' }}
          >
            <p className="text-sm font-medium text-accent">{label}</p>
            <p className="mt-1 text-xs text-ink-muted">{description}</p>
          </Link>
        ))}
      </div>

      <StatusSummary counts={counts} />
      <RecentBills bills={recentBills} />
    </div>
  )
}
