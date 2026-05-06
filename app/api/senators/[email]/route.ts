import { NextRequest } from 'next/server'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { updateProfileSchema } from '@/lib/validation/profileSchema'
import { ok, notFound, forbidden, validationError, serverError } from '@/lib/api/response'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ email: string }> }
) {
  try {
    const { email } = await params
    const session = getSession(_req.headers)
    if (!session) return forbidden('Unauthorized')

    // Senators can only read their own profile
    if (session.email !== decodeURIComponent(email)) {
      return forbidden('You may only access your own profile.')
    }

    const store = getDataStore()
    const senator = await store.getSenator(session.email)
    if (!senator) return notFound('Senator profile not found.')
    return ok({ senator })
  } catch (err) {
    console.error('[GET /api/senators/[email]]', err)
    return serverError()
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ email: string }> }
) {
  try {
    const { email } = await params
    const session = getSession(req.headers)
    if (!session) return forbidden('Unauthorized')

    // Senators can only edit their own profile
    if (session.email !== decodeURIComponent(email)) {
      return forbidden('You may only edit your own profile.')
    }

    const body = await req.json()
    const parsed = updateProfileSchema.safeParse(body)
    if (!parsed.success) return validationError(parsed.error)

    const store = getDataStore()
    const existing = await store.getSenator(session.email)
    const now = new Date().toISOString()

    const updated = {
      email: session.email,
      firstName: parsed.data.firstName.trim(),
      lastName: parsed.data.lastName.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    await store.upsertSenator(updated)
    return ok({ senator: updated })
  } catch (err) {
    console.error('[PATCH /api/senators/[email]]', err)
    return serverError()
  }
}
