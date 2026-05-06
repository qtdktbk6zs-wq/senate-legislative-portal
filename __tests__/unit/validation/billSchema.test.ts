// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createBillSchema, updateBillSchema, billStatusSchema } from '@/lib/validation/billSchema'

describe('createBillSchema', () => {
  it('accepts a valid full payload', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'An Act on Student Welfare',
      committee: 'Committee on Finance',
      keypoints: 'Point 1\nPoint 2',
      insights: 'Some insights',
      pdfLink: 'https://example.com/bill.pdf',
      coAuthors: ['senator@student.hau.edu.ph'],
    })
    expect(result.success).toBe(true)
  })

  it('accepts a payload without optional fields', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'An Act on Student Welfare',
      committee: 'Committee on Finance',
      keypoints: 'Point 1',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing shortTitle', () => {
    const result = createBillSchema.safeParse({
      committee: 'Committee on Finance',
      keypoints: 'Point 1',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty shortTitle', () => {
    const result = createBillSchema.safeParse({
      shortTitle: '',
      committee: 'Committee on Finance',
      keypoints: 'Point 1',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing committee', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'Title',
      keypoints: 'Point 1',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing keypoints', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'Title',
      committee: 'Committee',
    })
    expect(result.success).toBe(false)
  })

  it('rejects a malformed pdfLink', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'Title',
      committee: 'Committee',
      keypoints: 'Points',
      pdfLink: 'not-a-url',
    })
    expect(result.success).toBe(false)
  })

  it('accepts an empty string pdfLink', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'Title',
      committee: 'Committee',
      keypoints: 'Points',
      pdfLink: '',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid coAuthor email format', () => {
    const result = createBillSchema.safeParse({
      shortTitle: 'Title',
      committee: 'Committee',
      keypoints: 'Points',
      coAuthors: ['not-an-email'],
    })
    expect(result.success).toBe(false)
  })
})

describe('updateBillSchema', () => {
  it('accepts a partial update', () => {
    const result = updateBillSchema.safeParse({ shortTitle: 'New Title' })
    expect(result.success).toBe(true)
  })

  it('accepts an empty object', () => {
    const result = updateBillSchema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('rejects a malformed pdfLink in partial update', () => {
    const result = updateBillSchema.safeParse({ pdfLink: 'bad-url' })
    expect(result.success).toBe(false)
  })
})

describe('billStatusSchema', () => {
  it('accepts all six valid statuses', () => {
    const statuses = [
      'First Reading',
      'Second Reading',
      'Third Reading',
      'Transmitted to High Court',
      'Approved',
      'Vetoed',
    ]
    for (const status of statuses) {
      expect(billStatusSchema.safeParse(status).success).toBe(true)
    }
  })

  it('rejects an arbitrary string', () => {
    expect(billStatusSchema.safeParse('Published').success).toBe(false)
    expect(billStatusSchema.safeParse('').success).toBe(false)
    expect(billStatusSchema.safeParse('approved').success).toBe(false)
  })
})
