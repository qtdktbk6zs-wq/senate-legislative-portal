'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import type { BillStatus } from '@/lib/data/types'
import { BILL_STATUSES, FINALIZED_STATUSES } from '@/lib/data/types'

interface StatusChangeControlProps {
  billId: string
  currentStatus: BillStatus
  isAdmin: boolean
  onStatusChanged: (newStatus: BillStatus) => void
}

export function StatusChangeControl({
  billId,
  currentStatus,
  isAdmin,
  onStatusChanged,
}: StatusChangeControlProps) {
  const [selected, setSelected] = useState<BillStatus>(currentStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const isFinalized = FINALIZED_STATUSES.includes(currentStatus)

  if (isFinalized) {
    return (
      <p className="text-sm text-ink-muted italic">
        This bill is finalized. No further status changes are permitted.
      </p>
    )
  }

  // Non-admins cannot see Proposal as an option to set (they can't go back to it either)
  const availableStatuses = isAdmin
    ? BILL_STATUSES
    : BILL_STATUSES.filter((s) => s !== 'Proposal')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selected === currentStatus) return
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const res = await fetch(`/api/bills/${billId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selected }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'An error occurred.')
      } else {
        setSuccess(true)
        onStatusChanged(selected)
      }
    } catch {
      setError('A network error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="status-select" className="text-sm font-medium text-ink">
          Update Status
        </label>
        <select
          id="status-select"
          value={selected}
          onChange={(e) => { setSelected(e.target.value as BillStatus); setSuccess(false) }}
          className="border border-border bg-white px-3 py-2 text-sm text-ink focus:border-border-strong focus:outline focus:outline-2 focus:outline-accent"
          style={{ borderRadius: '2px' }}
          disabled={loading}
        >
          {availableStatuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-xs text-error">{error}</p>
      )}
      {success && (
        <p role="status" className="text-xs text-success">Status updated successfully.</p>
      )}

      <Button
        type="submit"
        variant="secondary"
        loading={loading}
        disabled={selected === currentStatus || loading}
      >
        Update Status
      </Button>
    </form>
  )
}
