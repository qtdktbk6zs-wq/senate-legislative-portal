'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Bill } from '@/lib/data/types'
import { FINALIZED_STATUSES, MAX_EDIT_COUNT } from '@/lib/data/types'
import { BillStatusBadge } from './BillStatusBadge'
import { StatusChangeControl } from './StatusChangeControl'

interface BillDetailProps {
  bill: Bill
  isAuthor: boolean
  canChangeStatus: boolean
  isAdmin: boolean
  authorNames: Record<string, string>
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border py-4 last:border-b-0">
      <dt className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="text-sm text-ink">{children}</dd>
    </div>
  )
}

export function BillDetail({ bill: initialBill, isAuthor, canChangeStatus, isAdmin, authorNames }: BillDetailProps) {
  const [bill, setBill] = useState(initialBill)

  const primaryName = authorNames[bill.primaryAuthor] ?? bill.primaryAuthor
  const coAuthorNames = bill.coAuthors.map((e) => authorNames[e] ?? e)
  const isFinalized = FINALIZED_STATUSES.includes(bill.status)
  const isProposal = bill.status === 'Proposal'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-xs text-ink-muted">USG 3rd Congress</p>
          <h1
            className="text-2xl font-semibold text-ink"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {bill.shortTitle}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Filed {formatDate(bill.submittedAt)}
          </p>
        </div>
        <BillStatusBadge status={bill.status} className="mt-1 flex-shrink-0" />
      </div>

      {/* Admin panel */}
      {isAdmin && (
        <div
          className="border px-5 py-4 space-y-3"
          style={{
            borderColor: '#1a3a5c',
            backgroundColor: '#f0f4f8',
            borderRadius: '2px',
          }}
        >
          <p
            className="text-sm font-semibold text-accent"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Administrator Panel
          </p>
          <p className="text-xs text-ink-muted">
            You are logged in as the portal administrator. You may advance this bill from Proposal to First Reading and manage all status transitions.
          </p>
          {!isFinalized && (
            <StatusChangeControl
              billId={bill.id}
              currentStatus={bill.status}
              isAdmin={true}
              onStatusChanged={(newStatus) =>
                setBill((prev) => ({ ...prev, status: newStatus }))
              }
            />
          )}
        </div>
      )}

      {/* Proposal phase notice for non-admins */}
      {isProposal && !isAdmin && (
        <div
          className="border px-4 py-3 text-sm"
          style={{
            borderColor: '#d4d4d4',
            backgroundColor: '#f7f7f5',
            color: '#6b6b6b',
            borderRadius: '2px',
          }}
        >
          This bill is currently in the Proposal stage. It will be advanced to First Reading by the portal administrator when the session begins.
        </div>
      )}

      {/* Edit count warning */}
      {isAuthor && !isFinalized && (
        <div>
          {bill.editCount >= MAX_EDIT_COUNT ? (
            <div
              className="border px-4 py-3 text-sm"
              style={{
                borderColor: '#c9a0a0',
                backgroundColor: '#fdf2f2',
                color: '#7a1a1a',
                borderRadius: '2px',
              }}
            >
              This bill has reached the maximum number of edits and can no longer be modified.
            </div>
          ) : bill.editCount === MAX_EDIT_COUNT - 1 ? (
            <div
              className="border px-4 py-3 text-sm"
              style={{
                borderColor: '#d4a800',
                backgroundColor: '#fef9ec',
                color: '#7a4f00',
                borderRadius: '2px',
              }}
            >
              Warning: One edit remaining before this bill becomes immutable.
            </div>
          ) : null}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2">
          <div className="border border-border" style={{ borderRadius: '2px' }}>
            <dl className="px-6">
              <Field label="Committee Referred To">{bill.committee}</Field>
              <Field label="Keypoints">
                <pre className="whitespace-pre-wrap font-sans text-sm text-ink">{bill.keypoints}</pre>
              </Field>
              {bill.insights && (
                <Field label="Insights">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-ink">{bill.insights}</pre>
                </Field>
              )}
              {bill.pdfLink && (
                <Field label="Full Text (PDF)">
                  <a
                    href={bill.pdfLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline-offset-2 hover:underline"
                  >
                    View PDF Document ↗
                  </a>
                </Field>
              )}
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Authors */}
          <div className="border border-border p-5" style={{ borderRadius: '2px' }}>
            <h2
              className="mb-3 text-sm font-semibold text-ink"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Authors
            </h2>
            <p className="text-sm text-ink">{primaryName}</p>
            <p className="text-xs text-ink-muted">Primary Author</p>
            {coAuthorNames.length > 0 && (
              <div className="mt-3 space-y-1">
                {coAuthorNames.map((name, i) => (
                  <div key={i}>
                    <p className="text-sm text-ink">{name}</p>
                    <p className="text-xs text-ink-muted">Co-Author</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Edit count */}
          <div className="border border-border p-5" style={{ borderRadius: '2px' }}>
            <h2
              className="mb-2 text-sm font-semibold text-ink"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Edit History
            </h2>
            <p className="text-sm text-ink">
              {bill.editCount} of {MAX_EDIT_COUNT} edits used
            </p>
            {isAuthor && !isFinalized && bill.editCount < MAX_EDIT_COUNT && (
              <Link
                href={`/bills/${bill.id}/edit`}
                className="mt-3 block text-sm text-accent underline-offset-2 hover:underline"
              >
                Edit this bill
              </Link>
            )}
          </div>

          {/* Status change for non-admin senators/secretaries (only when not in Proposal) */}
          {canChangeStatus && !isAdmin && !isProposal && (
            <div className="border border-border p-5" style={{ borderRadius: '2px' }}>
              <h2
                className="mb-3 text-sm font-semibold text-ink"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Legislative Status
              </h2>
              <StatusChangeControl
                billId={bill.id}
                currentStatus={bill.status}
                isAdmin={false}
                onStatusChanged={(newStatus) =>
                  setBill((prev) => ({ ...prev, status: newStatus }))
                }
              />
            </div>
          )}

          {/* Last status update */}
          <div className="text-xs text-ink-muted">
            <p>Last status update: {formatDate(bill.statusUpdatedAt)}</p>
            <p>Updated by: {authorNames[bill.statusUpdatedBy] ?? bill.statusUpdatedBy}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
