import { NextRequest } from 'next/server'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { resolvePermissions } from '@/lib/auth/permissions'
import { billStatusSchema } from '@/lib/validation/billSchema'
import { ok, notFound, forbidden, conflict, validationError, serverError } from '@/lib/api/response'
import { FINALIZED_STATUSES, ADMIN_EMAIL } from '@/lib/data/types'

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

    if (!permissions.has('bill:status:change')) {
      return forbidden('You do not have permission to change bill status.')
    }

    const bill = await store.getBill(id)
    if (!bill) return notFound('Bill not found.')

    if (FINALIZED_STATUSES.includes(bill.status)) {
      return conflict('This bill is finalized and its status cannot be changed.')
    }

    const body = await req.json()
    const parsed = billStatusSchema.safeParse(body.status)
    if (!parsed.success) return validationError(parsed.error as import('zod').ZodError)

    const newStatus = parsed.data as import('@/lib/data/types').BillStatus

    // Only the admin can elevate a bill out of Proposal status
    if (bill.status === 'Proposal' && newStatus !== 'Proposal' && session.email !== ADMIN_EMAIL) {
      return forbidden('Only the portal administrator can advance a bill from Proposal to First Reading.')
    }

    const updated = await store.updateBillStatus(id, newStatus, session.email)
    return ok({ bill: updated })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    if (message.includes('finalized')) return conflict(message)
    console.error('[PATCH /api/bills/[id]/status]', err)
    return serverError()
  }
}
