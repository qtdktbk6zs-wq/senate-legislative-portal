'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface ProfileFormProps {
  email: string
  initialFirstName: string
  initialLastName: string
}

export function ProfileForm({ email, initialFirstName, initialLastName }: ProfileFormProps) {
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; general?: string }>({})
  const [success, setSuccess] = useState(false)

  const isIncomplete = !initialFirstName || !initialLastName

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrors({})
    setSuccess(false)

    try {
      const res = await fetch(`/api/senators/${encodeURIComponent(email)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 422 && data.issues) {
          const fieldErrors: { firstName?: string; lastName?: string } = {}
          for (const issue of data.issues as { field: string; message: string }[]) {
            if (issue.field === 'firstName') fieldErrors.firstName = issue.message
            if (issue.field === 'lastName') fieldErrors.lastName = issue.message
          }
          setErrors(fieldErrors)
        } else {
          setErrors({ general: data.error ?? 'An error occurred. Please try again.' })
        }
        return
      }

      setSuccess(true)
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
          My Profile
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Update your name as it will appear in the portal.
        </p>
      </div>

      {isIncomplete && (
        <div
          className="border px-4 py-3 text-sm"
          style={{
            borderColor: '#d4a800',
            backgroundColor: '#fef9ec',
            color: '#7a4f00',
            borderRadius: '2px',
          }}
        >
          Please complete your profile by entering your first and last name before using the portal.
        </div>
      )}

      {success && (
        <div
          className="border px-4 py-3 text-sm"
          style={{
            borderColor: '#a3c4b0',
            backgroundColor: '#f0faf4',
            color: '#1a4731',
            borderRadius: '2px',
          }}
          role="status"
        >
          Profile updated successfully.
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

      <div className="max-w-md space-y-6">
        {/* Email — read-only */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-ink">Email Address</label>
          <div
            className="border border-border bg-surface px-3 py-2 text-sm text-ink-muted"
            style={{ borderRadius: '2px' }}
          >
            {email}
          </div>
          <p className="text-xs text-ink-muted">
            Your email address is managed by Cloudflare Access and cannot be changed here.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="First Name"
            required
            value={firstName}
            onChange={(e) => { setFirstName(e.target.value); setSuccess(false) }}
            error={errors.firstName}
            disabled={loading}
            placeholder="e.g. Jane"
          />

          <Input
            label="Last Name"
            required
            value={lastName}
            onChange={(e) => { setLastName(e.target.value); setSuccess(false) }}
            error={errors.lastName}
            disabled={loading}
            placeholder="e.g. Doe"
          />

          <div className="pt-2">
            <Button type="submit" loading={loading} disabled={loading}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
