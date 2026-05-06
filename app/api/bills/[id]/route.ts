import { NextRequest } from 'next/server'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { resolvePermissions, isAuthor } from '@/lib/auth/permissions'
import { updateBillSchema } from '@/lib/validation/billSchema'
import { ok, notFound, forbidden, conflict, validationError, serverError } from '@/lib/api/response'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const store = getDataStore()
    const bill = await store.getBill(id)
    if (!bill) return notFound('Bill not found.')
    return ok({ bill })
  } catch (err) {
    console.error('[GET /api/bills/[id]]', err)
    return serverError()
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = getSession(req.headers)
    if (!session) return forbidden('Unauthorized')

    const store = getDataStore()
    const roles = await store.getUserRoles(session.email)
    const permissions = resolvePermissions(roles)

    if (!permissions.has('bill:edit:own')) {
      return forbidden('You do not have permission to edit bills.')
    }

    const bill = await store.getBill(id)
    if (!bill) return notFound('Bill not found.')

    if (!isAuthor(session.email, bill)) {
      return forbidden('You are not an author of this bill.')
    }

    if (bill.editCount >= 3) {
      return conflict('Edit limit reached. This bill has been edited the maximum number of times.')
    }

    const body = await req.json()
    const parsed = updateBillSchema.safeParse(body)
    if (!parsed.success) return validationError(parsed.error)

    const updated = await store.updateBill(id, {
      ...parsed.data,
      pdfLink: parsed.data.pdfLink === '' ? undefined : parsed.data.pdfLink,
    })
    return ok({ bill: updated })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    if (message.includes('Edit limit')) return conflict(message)
    console.error('[PATCH /api/bills/[id]]', err)
    return serverError()
  }
}
