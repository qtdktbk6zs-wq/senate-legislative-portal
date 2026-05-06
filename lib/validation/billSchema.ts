import { z } from 'zod'
import { BILL_STATUSES } from '@/lib/data/types'

export const createBillSchema = z.object({
  shortTitle: z.string().min(1, 'Short title is required.'),
  committee: z.string().min(1, 'Committee is required.'),
  keypoints: z.string().min(1, 'Keypoints are required.'),
  insights: z.string().optional(),
  pdfLink: z
    .string()
    .url('PDF Link must be a valid URL.')
    .optional()
    .or(z.literal('')),
  coAuthors: z.array(z.string().email('Each co-author must be a valid email address.')).optional().default([]),
})

export const updateBillSchema = z.object({
  shortTitle: z.string().min(1, 'Short title is required.').optional(),
  committee: z.string().min(1, 'Committee is required.').optional(),
  keypoints: z.string().min(1, 'Keypoints are required.').optional(),
  insights: z.string().optional(),
  pdfLink: z
    .string()
    .url('PDF Link must be a valid URL.')
    .optional()
    .or(z.literal('')),
  coAuthors: z.array(z.string().email('Each co-author must be a valid email address.')).optional(),
})

export const billStatusSchema = z.enum(BILL_STATUSES as [string, ...string[]])

export type CreateBillInput = z.infer<typeof createBillSchema>
export type UpdateBillInput = z.infer<typeof updateBillSchema>
export type BillStatusInput = z.infer<typeof billStatusSchema>
