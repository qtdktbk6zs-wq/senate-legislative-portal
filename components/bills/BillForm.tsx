'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Button } from '@/components/ui/Button'
import type { Bill } from '@/lib/data/types'
import { MAX_EDIT_COUNT } from '@/lib/data/types'

interface BillFormProps {
  mode: 'create' | 'edit'
  bill?: Bill
}

interface FieldErrors {
  shortTitle?: string
  committee?: string
  keypoints?: string
  pdfLink?: string
  coAuthors?: string
  general?: string
}

export function BillForm({ mode, bill }: BillFormProps) {
  const router = useRouter()
  const editCount = bill?.editCount ?? 0
  const isLocked = mode === 'edit' && editCount >= MAX_EDIT_COUNT

  const [shortTitle, setShortTitle] = useState(bill?.shortTitle ?? '')
  const [committee, setCommittee] = useState(bill?.committee ?? '')
  const [keypoints, setKeypoints] = useState(bill?.keypoints ?? '')
  const [insights, setInsights] = useState(bill?.insights ?? '')
  const [pdfLink, setPdfLink] = useState(bill?.pdfLink ?? '')
  const [coAuthors, setCoAuthors] = useState(bill?.coAuthors?.join(', ') ?? '')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrors({})

    const coAuthorList = coAuthors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      shortTitle,
      committee,
      keypoints,
      insights: insights || undefined,
      pdfLink: pdfLink || undefined,
      coAuthors: coAuthorList,
    }

    try {
      const url = mode === 'create' ? '/api/bills' : `/api/bills/${bill!.id}`
      const method = mode === 'create' ? 'POST' : 'PATCH'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 422 && data.issues) {
          const fieldErrors: FieldErrors = {}
          for (const issue of data.issues as { field: string; message: string }[]) {
            fieldErrors[issue.field as keyof FieldErrors] = issue.message
          }
          setErrors(fieldErrors)
        } else {
          setErrors({ general: data.error ?? 'An error occurred. Please try again.' })
        }
        return
      }

      const billId = mode === 'create' ? data.bill.id : bill!.id
      router.push(`/bills/${billId}`)
    } catch {
      setErrors({ general: 'A network error occurred. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          {mode === 'create' ? 'File a New Bill' : 'Edit Bill'}
        </h1>
        {mode === 'edit' && (
          <p className="mt-1 text-sm text-ink-muted">
            {editCount} of {MAX_EDIT_COUNT} edits used
          </p>
        )}
      </div>

      {/* Edit limit banners */}
      {mode === 'edit' && isLocked && (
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
      )}

      {mode === 'edit' && !isLocked && editCount === MAX_EDIT_COUNT - 1 && (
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
      )}

      {errors.general && (
        <div
          className="border px-4 py-3 text-sm"
          style={{
            borderColor: '#c9a0a0',
            backgroundColor: '#fdf2f2',
            color: '#7a1a1a',
            borderRadius: '2px',
          }}
          role="alert"
        >
          {errors.general}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Short Title"
          required
          value={shortTitle}
          onChange={(e) => setShortTitle(e.target.value)}
          error={errors.shortTitle}
          disabled={isLocked || loading}
          placeholder="An Act Establishing..."
        />

        <Input
          label="Committee Referred To"
          required
          value={committee}
          onChange={(e) => setCommittee(e.target.value)}
          error={errors.committee}
          disabled={isLocked || loading}
          placeholder="e.g. Committee on Finance"
        />

        <Textarea
          label="Keypoints"
          required
          value={keypoints}
          onChange={(e) => setKeypoints(e.target.value)}
          error={errors.keypoints}
          disabled={isLocked || loading}
          placeholder="List the main provisions or objectives of this bill..."
        />

        <Textarea
          label="Insights"
          value={insights}
          onChange={(e) => setInsights(e.target.value)}
          disabled={isLocked || loading}
          placeholder="Optional commentary or analysis..."
        />

        <Input
          label="PDF Link (Optional)"
          type="url"
          value={pdfLink}
          onChange={(e) => setPdfLink(e.target.value)}
          error={errors.pdfLink}
          disabled={isLocked || loading}
          placeholder="https://drive.google.com/..."
        />

        <Input
          label="Co-Authors"
          value={coAuthors}
          onChange={(e) => setCoAuthors(e.target.value)}
          error={errors.coAuthors}
          disabled={isLocked || loading}
          placeholder="senator1@student.hau.edu.ph, senator2@student.hau.edu.ph"
        />
        <p className="mt-1 text-xs text-ink-muted">
          Separate multiple co-author email addresses with commas.
        </p>

        {!isLocked && (
          <div className="flex items-center gap-3 pt-4 pb-2">
            <Button type="submit" loading={loading} disabled={loading}>
              {mode === 'create' ? 'Submit Bill Proposal' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={loading}
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
