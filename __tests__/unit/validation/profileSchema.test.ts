// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { updateProfileSchema } from '@/lib/validation/profileSchema'

describe('updateProfileSchema', () => {
  it('accepts valid first and last names', () => {
    const result = updateProfileSchema.safeParse({ firstName: 'Jane', lastName: 'Doe' })
    expect(result.success).toBe(true)
  })

  it('rejects empty firstName', () => {
    const result = updateProfileSchema.safeParse({ firstName: '', lastName: 'Doe' })
    expect(result.success).toBe(false)
  })

  it('rejects empty lastName', () => {
    const result = updateProfileSchema.safeParse({ firstName: 'Jane', lastName: '' })
    expect(result.success).toBe(false)
  })

  it('rejects whitespace-only firstName', () => {
    const result = updateProfileSchema.safeParse({ firstName: '   ', lastName: 'Doe' })
    expect(result.success).toBe(false)
  })

  it('rejects whitespace-only lastName', () => {
    const result = updateProfileSchema.safeParse({ firstName: 'Jane', lastName: '   ' })
    expect(result.success).toBe(false)
  })

  it('rejects missing firstName', () => {
    const result = updateProfileSchema.safeParse({ lastName: 'Doe' })
    expect(result.success).toBe(false)
  })

  it('rejects missing lastName', () => {
    const result = updateProfileSchema.safeParse({ firstName: 'Jane' })
    expect(result.success).toBe(false)
  })
})
