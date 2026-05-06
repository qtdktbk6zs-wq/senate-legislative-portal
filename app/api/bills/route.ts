import { NextRequest } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { resolvePermissions } from '@/lib/auth/permissions'
import { createBillSchema } from '@/lib/validation/billSchema'
import { ok, created, forbidden, validationError, serverError } from '@/lib/api/response'
import type { Bill } from '@/lib/data/types'

export async function GET(req: NextRequest) {
  try {
    const store = getDataStore()
    const page = parseInt(req.nextUrl.searchParams.get('page') ?? '1', 10)
    const pageSize = parseInt(req.nextUrl.searchParams.get('pageSize') ?? '20', 10)
    const result = await store.listBills({ page: isNaN(page) ? 1 : page, pageSize: isNaN(pageSize) ? 20 : pageSize })
    return ok({ ...result, page, pageSize })
  } catch (err) {
    console.error('[GET /api/bills]', err)
    return serverError()
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = getSession(req.headers)
    if (!session) return forbidden('Unauthorized')

    const store = getDataStore()
    const roles = await store.getUserRoles(session.email)
    const permissions = resolvePermissions(roles)

    if (!permissions.has('bill:create')) {
      return forbidden('You do not have permission to create bills.')
    }

    const body = await req.json()
    const parsed = createBillSchema.safeParse(body)
    if (!parsed.success) return validationError(parsed.error)

    const now = new Date().toISOString()
    const bill: Bill = {
      id: uuidv4(),
      shortTitle: parsed.data.shortTitle,
      committee: parsed.data.committee,
      keypoints: parsed.data.keypoints,
      insights: parsed.data.insights,
      pdfLink: parsed.data.pdfLink || undefined,
      primaryAuthor: session.email,
      coAuthors: parsed.data.coAuthors ?? [],
      status: 'Proposal',
      editCount: 0,
      submittedAt: now,
      statusUpdatedAt: now,
      statusUpdatedBy: session.email,
    }

    await store.createBill(bill)
    return created({ bill })
  } catch (err) {
    console.error('[POST /api/bills]', err)
    return serverError()
  }
}
