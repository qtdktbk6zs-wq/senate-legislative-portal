import fs from 'fs/promises'
import path from 'path'
import type { DataStore, ListBillsOptions, ListBillsResult } from './DataStore'
import type { Senator, Bill, BillStatus, BillContent, BillSummary, UserRole, RoleRecord } from './types'
import { FINALIZED_STATUSES, MAX_EDIT_COUNT } from './types'

export class LocalJsonStore implements DataStore {
  private dataDir: string
  private writeQueues: Map<string, Promise<void>> = new Map()

  constructor(dataDir: string) {
    this.dataDir = dataDir
  }

  private filePath(name: string): string {
    return path.join(this.dataDir, `${name}.json`)
  }

  private async readFile<T>(name: string, defaultValue: T): Promise<T> {
    const fp = this.filePath(name)
    try {
      const raw = await fs.readFile(fp, 'utf-8')
      return JSON.parse(raw) as T
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        await fs.mkdir(this.dataDir, { recursive: true })
        await fs.writeFile(fp, JSON.stringify(defaultValue, null, 2), 'utf-8')
        return defaultValue
      }
      throw err
    }
  }

  private async serializedWrite<T>(name: string, updater: (current: T) => T, defaultValue: T): Promise<void> {
    const prev = this.writeQueues.get(name) ?? Promise.resolve()
    const next = prev.then(async () => {
      const current = await this.readFile<T>(name, defaultValue)
      const updated = updater(current)
      const fp = this.filePath(name)
      await fs.mkdir(this.dataDir, { recursive: true })
      await fs.writeFile(fp, JSON.stringify(updated, null, 2), 'utf-8')
    })
    this.writeQueues.set(name, next)
    return next
  }

  // ─── Senators ───────────────────────────────────────────────────────────────

  async getSenator(email: string): Promise<Senator | null> {
    const senators = await this.readFile<Senator[]>('senators', [])
    return senators.find((s) => s.email === email) ?? null
  }

  async upsertSenator(senator: Senator): Promise<void> {
    await this.serializedWrite<Senator[]>('senators', (current) => {
      const idx = current.findIndex((s) => s.email === senator.email)
      if (idx >= 0) {
        current[idx] = senator
      } else {
        current.push(senator)
      }
      return current
    }, [])
  }

  async listSenators(): Promise<Senator[]> {
    return this.readFile<Senator[]>('senators', [])
  }

  // ─── Bills ──────────────────────────────────────────────────────────────────

  async getBill(id: string): Promise<Bill | null> {
    const bills = await this.readFile<Bill[]>('bills', [])
    return bills.find((b) => b.id === id) ?? null
  }

  async listBills(options?: ListBillsOptions): Promise<ListBillsResult> {
    const bills = await this.readFile<Bill[]>('bills', [])
    const page = Math.max(1, options?.page ?? 1)
    const pageSize = Math.max(1, options?.pageSize ?? 20)
    const total = bills.length
    const start = (page - 1) * pageSize
    const slice = bills.slice(start, start + pageSize)
    const summaries: BillSummary[] = slice.map((b) => ({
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
    await this.serializedWrite<Bill[]>('bills', (current) => {
      current.push(bill)
      return current
    }, [])
  }

  async updateBill(id: string, patch: Partial<BillContent>): Promise<Bill> {
    let updated: Bill | null = null
    await this.serializedWrite<Bill[]>('bills', (current) => {
      const idx = current.findIndex((b) => b.id === id)
      if (idx < 0) throw new Error(`Bill not found: ${id}`)
      const bill = current[idx]
      if (bill.editCount >= MAX_EDIT_COUNT) {
        throw new Error(`Edit limit reached. This bill has been edited the maximum number of times.`)
      }
      updated = {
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
      current[idx] = updated
      return current
    }, [])
    if (!updated) throw new Error(`Bill not found: ${id}`)
    return updated
  }

  async updateBillStatus(id: string, status: BillStatus, actorEmail: string): Promise<Bill> {
    let updated: Bill | null = null
    await this.serializedWrite<Bill[]>('bills', (current) => {
      const idx = current.findIndex((b) => b.id === id)
      if (idx < 0) throw new Error(`Bill not found: ${id}`)
      const bill = current[idx]
      if (FINALIZED_STATUSES.includes(bill.status)) {
        throw new Error(`This bill is finalized and its status cannot be changed.`)
      }
      updated = {
        ...bill,
        status,
        statusUpdatedAt: new Date().toISOString(),
        statusUpdatedBy: actorEmail,
      }
      current[idx] = updated
      return current
    }, [])
    if (!updated) throw new Error(`Bill not found: ${id}`)
    return updated
  }

  // ─── Roles ──────────────────────────────────────────────────────────────────

  async getUserRoles(email: string): Promise<UserRole[]> {
    const roles = await this.readFile<RoleRecord[]>('roles', [])
    return roles.find((r) => r.email === email)?.roles ?? []
  }

  async setUserRoles(email: string, roles: UserRole[]): Promise<void> {
    await this.serializedWrite<RoleRecord[]>('roles', (current) => {
      const idx = current.findIndex((r) => r.email === email)
      const record: RoleRecord = { email, roles, updatedAt: new Date().toISOString() }
      if (idx >= 0) {
        current[idx] = record
      } else {
        current.push(record)
      }
      return current
    }, [])
  }

  async listRoles(): Promise<RoleRecord[]> {
    return this.readFile<RoleRecord[]>('roles', [])
  }
}
