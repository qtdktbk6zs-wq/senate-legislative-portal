import type { Senator, Bill, BillStatus, BillContent, BillSummary, UserRole, RoleRecord } from './types'

export interface ListBillsOptions {
  page?: number      // 1-indexed, default 1
  pageSize?: number  // default 20
}

export interface ListBillsResult {
  bills: BillSummary[]
  total: number
}

export interface DataStore {
  // Senator profiles
  getSenator(email: string): Promise<Senator | null>
  upsertSenator(senator: Senator): Promise<void>
  listSenators(): Promise<Senator[]>

  // Bills
  getBill(id: string): Promise<Bill | null>
  listBills(options?: ListBillsOptions): Promise<ListBillsResult>
  createBill(bill: Bill): Promise<void>
  updateBill(id: string, patch: Partial<BillContent>): Promise<Bill>
  updateBillStatus(id: string, status: BillStatus, actorEmail: string): Promise<Bill>

  // Roles
  getUserRoles(email: string): Promise<UserRole[]>
  setUserRoles(email: string, roles: UserRole[]): Promise<void>
  listRoles(): Promise<RoleRecord[]>
}
