import type { Session } from '@/lib/data/types'

export function getSession(headers: Headers): Session | null {
  const email = headers.get('x-user-email')
  if (!email) return null
  return { email }
}
