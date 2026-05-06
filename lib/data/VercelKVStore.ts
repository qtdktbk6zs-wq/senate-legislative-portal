import { kv } from '@vercel/kv'
import type { DataStore, ListBillsOptions, ListBillsResult } from './DataStore'
import type { Senator, Bill, BillStatus, BillContent, BillSummary, UserRole, RoleRecord } from './types'
import { FINALIZED_STATUSES, MAX_EDIT_COUNT } from './types'

export class VercelKVStore implements DataStore {
  // ─── Senators ───────────────────────────────────────────────────────────────

  async getSenator(email: string): Promise<Senator | null> {
    return kv.get<Senator>(`senator:${email}`)
  }

  async upsertSenator(senator: Senator): Promise<void> {
    await kv.set(`senator:${senator.email}`, senator)
    // Add to index if not present
    const index = (await kv.get<string[]>('senator:index')) ?? []
    if (!index.includes(senator.email)) {
      await kv.set('senator:index', [...index, senator.email])
    }
  }

  async listSenators(): Promise<Senator[]> {
    const index = (await kv.get<string[]>('senator:index')) ?? []
    const senators = await Promise.all(index.map((email) => kv.get<Senator>(`senator:${email}`)))
    return senators.filter((s): s is Senator => s !== null)
  }

  // ─── Bills ──────────────────────────────────────────────────────────────────

  async getBill(id: string): Promise<Bill | null> {
    return kv.get<Bill>(`bill:${id}`)
  }

  async listBills(options?: ListBillsOptions): Promise<ListBillsResult> {
    const index = (await kv.get<string[]>('bill:index')) ?? []
    const total = index.length
    const page = Math.max(1, options?.page ?? 1)
    const pageSize = Math.max(1, options?.pageSize ?? 20)
    const start = (page - 1) * pageSize
    const slice = index.slice(start, start + pageSize)
    const bills = await Promise.all(slice.map((id) => kv.get<Bill>(`bill:${id}`)))
    const summaries: BillSummary[] = bills
      .filter((b): b is Bill => b !== null)
      .map((b) => ({
        id: b.id,
        shortTitle: b.shortTitle,
        primaryAuthor: b.primaryAuthor,
        coAuthors: b.coAuthors,
        committee: b.committee,
        status: b.status,
        submittedAt: b.submittedAt,
        editCount: b.editCount,
      }))
    return { bills: summaries, total }
  }

  async createBill(bill: Bill): Promise<void> {
    await kv.set(`bill:${bill.id}`, bill)
    const index = (await kv.get<string[]>('bill:index')) ?? []
    await kv.set('bill:index', [...index, bill.id])
  }

  async updateBill(id: string, patch: Partial<BillContent>): Promise<Bill> {
    const bill = await this.getBill(id)
    if (!bill) throw new Error(`Bill not found: ${id}`)
    if (bill.editCount >= MAX_EDIT_COUNT) {
      throw new Error(`Edit limit reached. This bill has been edited the maximum number of times.`)
    }
    const updated: Bill = {
      ...bill,
      ...patch,
      id: bill.id,
      primaryAuthor: bill.primaryAuthor,
      status: bill.status,
      editCount: bill.editCount + 1,
      submittedAt: bill.submittedAt,
      statusUpdatedAt: bill.statusUpdatedAt,
      statusUpdatedBy: bill.statusUpdatedBy,
    }
    await kv.set(`bill:${id}`, updated)
    return updated
  }

  async updateBillStatus(id: string, status: BillStatus, actorEmail: string): Promise<Bill> {
    const bill = await this.getBill(id)
    if (!bill) throw new Error(`Bill not found: ${id}`)
    if (FINALIZED_STATUSES.includes(bill.status)) {
      throw new Error(`This bill is finalized and its status cannot be changed.`)
    }
    const updated: Bill = {
      ...bill,
      status,
      statusUpdatedAt: new Date().toISOString(),
      statusUpdatedBy: actorEmail,
    }
    await kv.set(`bill:${id}`, updated)
    return updated
  }

  // ─── Roles ──────────────────────────────────────────────────────────────────

  async getUserRoles(email: string): Promise<UserRole[]> {
    const record = await kv.get<RoleRecord>(`roles:${email}`)
    return record?.roles ?? []
  }

  async setUserRoles(email: string, roles: UserRole[]): Promise<void> {
    const record: RoleRecord = { email, roles, updatedAt: new Date().toISOString() }
    await kv.set(`roles:${email}`, record)
  }

  async listRoles(): Promise<RoleRecord[]> {
    // Note: listing all roles requires scanning keys — use senator index as proxy
    const index = (await kv.get<string[]>('senator:index')) ?? []
    const records = await Promise.all(index.map((email) => kv.get<RoleRecord>(`roles:${email}`)))
    return records.filter((r): r is RoleRecord => r !== null)
  }
}
