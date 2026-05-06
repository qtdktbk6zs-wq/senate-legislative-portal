import { NextResponse } from 'next/server'
import type { ZodError } from 'zod'

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status })
}

export function created<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 })
}

export function notFound(message = 'Not found'): NextResponse {
  return NextResponse.json({ error: message }, { status: 404 })
}

export function forbidden(message = 'Forbidden'): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 })
}

export function conflict(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 409 })
}

export function serverError(message = 'Internal server error'): NextResponse {
  return NextResponse.json({ error: message }, { status: 500 })
}

export function validationError(error: ZodError): NextResponse {
  const issues = Object.entries(error.flatten().fieldErrors).flatMap(
    ([field, messages]) =>
      ((messages as string[] | undefined) ?? []).map((message: string) => ({ field, message }))
  )
  return NextResponse.json(
    { error: 'Validation failed.', issues },
    { status: 422 }
  )
}
