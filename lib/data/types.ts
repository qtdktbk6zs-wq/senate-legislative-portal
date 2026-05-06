// ─── Senator ────────────────────────────────────────────────────────────────

export interface Senator {
  email: string        // PK — from CF Access JWT; immutable
  firstName: string
  lastName: string
  createdAt: string    // ISO 8601 — set on first login
  updatedAt: string    // ISO 8601 — updated on profile save
}

// ─── Bill ───────────────────────────────────────────────────────────────────

export type BillStatus =
  | 'Proposal'
  | 'First Reading'
  | 'Second Reading'
  | 'Third Reading'
  | 'Transmitted to High Court'
  | 'Approved'
  | 'Vetoed'

export const BILL_STATUSES: BillStatus[] = [
  'Proposal',
  'First Reading',
  'Second Reading',
  'Third Reading',
  'Transmitted to High Court',
  'Approved',
  'Vetoed',
]

export const FINALIZED_STATUSES: BillStatus[] = ['Approved', 'Vetoed']

// The admin email that can elevate bills from Proposal to First Reading
// and access the admin panel.
export const ADMIN_EMAIL = 'fourtholpindo@gmail.com'

export const MAX_EDIT_COUNT = 3

export interface Bill {
  id: string              // UUID v4 — generated on creation
  shortTitle: string
  committee: string       // free-text
  keypoints: string       // required
  insights?: string       // optional
  pdfLink?: string        // optional; validated as URL if present
  primaryAuthor: string   // Senator email
  coAuthors: string[]     // Senator emails; may be empty
  status: BillStatus
  editCount: number       // 0–3; incremented on each content edit
  submittedAt: string     // ISO 8601
  statusUpdatedAt: string // ISO 8601 — updated on each status change
  statusUpdatedBy: string // email of actor who last changed status
}

// Subset of Bill fields that can be edited (excludes status, editCount, metadata)
export type BillContent = Pick<
  Bill,
  'shortTitle' | 'committee' | 'keypoints' | 'insights' | 'pdfLink' | 'coAuthors'
>

// Summary shape for list views (omits large text fields)
export type BillSummary = Pick<
  Bill,
  | 'id'
  | 'shortTitle'
  | 'primaryAuthor'
  | 'coAuthors'
  | 'committee'
  | 'status'
  | 'submittedAt'
  | 'editCount'
>

// ─── Roles ──────────────────────────────────────────────────────────────────

export type UserRole = 'senator' | 'secretary'

export interface RoleRecord {
  email: string
  roles: UserRole[]
  updatedAt: string    // ISO 8601
}

// ─── API Input Types ─────────────────────────────────────────────────────────

export interface CreateBillInput {
  shortTitle: string
  committee: string
  keypoints: string
  insights?: string
  pdfLink?: string
  coAuthors?: string[]
}

export interface UpdateBillInput {
  shortTitle?: string
  committee?: string
  keypoints?: string
  insights?: string
  pdfLink?: string
  coAuthors?: string[]
}

// ─── Session ─────────────────────────────────────────────────────────────────

export interface Session {
  email: string
}
