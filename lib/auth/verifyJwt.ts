import { createRemoteJWKSet, jwtVerify } from 'jose'

export interface CFAccessPayload {
  email: string
  iss: string
  sub: string
  aud: string | string[]
  iat: number
  exp: number
}

// In-memory JWKS cache with 1-hour TTL
let jwksCache: { jwks: ReturnType<typeof createRemoteJWKSet>; cachedAt: number } | null = null
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

function getJwks(issuer: string): ReturnType<typeof createRemoteJWKSet> {
  const now = Date.now()
  if (jwksCache && now - jwksCache.cachedAt < CACHE_TTL_MS) {
    return jwksCache.jwks
  }
  const jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`))
  jwksCache = { jwks, cachedAt: now }
  return jwks
}

export async function verifyCFAccessJwt(token: string): Promise<CFAccessPayload> {
  const issuer = process.env.CF_ACCESS_ISSUER ?? 'https://sseccatoor.cloudflareaccess.com'
  const jwks = getJwks(issuer)

  const { payload } = await jwtVerify(token, jwks, {
    issuer,
  })

  if (!payload.email || typeof payload.email !== 'string') {
    throw new Error('JWT payload missing email claim')
  }

  return payload as unknown as CFAccessPayload
}

// For testing: reset the JWKS cache
export function resetJwksCache(): void {
  jwksCache = null
}
