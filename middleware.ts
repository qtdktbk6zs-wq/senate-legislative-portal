import { NextRequest, NextResponse } from 'next/server'
import { verifyCFAccessJwt } from '@/lib/auth/verifyJwt'

export const config = {
  // Exclude: static assets, images, favicon, health check, and the root landing page (/)
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|api/health).+)',
  ],
}

export async function middleware(req: NextRequest): Promise<NextResponse> {
  // Local development bypass — NEVER active in production
  if (
    process.env.BYPASS_AUTH === 'true' &&
    process.env.NODE_ENV !== 'production'
  ) {
    const mockEmail = process.env.DEV_EMAIL ?? 'dev@hausg.local'
    const res = NextResponse.next()
    res.headers.set('x-user-email', mockEmail)
    return res
  }

  const token = req.headers.get('CF-Access-Jwt-Assertion')

  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  try {
    const payload = await verifyCFAccessJwt(token)
    const res = NextResponse.next()
    res.headers.set('x-user-email', payload.email)
    return res
  } catch {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}
