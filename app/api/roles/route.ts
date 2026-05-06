import { NextRequest } from 'next/server'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { resolvePermissions } from '@/lib/auth/permissions'
import { ok, forbidden, serverError } from '@/lib/api/response'

export async function GET(req: NextRequest) {
  try {
    const session = getSession(req.headers)
    if (!session) return forbidden('Unauthorized')

    const store = getDataStore()
    const roles = await store.getUserRoles(session.email)
    const permissions = resolvePermissions(roles)

    // Only secretaries can list all roles
    if (!roles.includes('secretary')) {
      return forbidden('You do not have permission to view roles.')
    }

    const allRoles = await store.listRoles()
    return ok({ roles: allRoles })
  } catch (err) {
    console.error('[GET /api/roles]', err)
    return serverError()
  }
}
