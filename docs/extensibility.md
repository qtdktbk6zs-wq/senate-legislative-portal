# Extensibility

This document describes the module structure of the portal, the core data schemas, and how to extend the system — either by adding a new HAUSG branch or by swapping the storage backend.

---

## Module structure

```
senate-legislative-portal/
├── lib/
│   ├── auth/           Shared authentication utilities
│   ├── data/           DataStore interface and implementations
│   └── validation/     Zod input schemas
├── components/
│   ├── ui/             Primitive UI components (Button, Card, Badge, etc.)
│   ├── layout/         Shell layout (NavHeader, Sidebar)
│   └── bills/          Senate-specific bill components
├── app/
│   ├── (auth)/         Protected pages (require authentication)
│   └── api/            API route handlers
└── docs/               Documentation
```

### `lib/auth/`

Contains three files:

- `verifyJwt.ts` — verifies the Cloudflare Access JWT (`CF-Access-Jwt-Assertion` header) using the CF Access JWKS endpoint. Caches the JWKS in memory for one hour.
- `getSession.ts` — reads the `x-user-email` header (set by middleware after JWT verification) and returns a `Session` object.
- `permissions.ts` — maps roles to permissions and exposes `resolvePermissions()` and `isAuthor()`.

### `lib/data/`

Contains the storage abstraction:

- `types.ts` — TypeScript types for all domain objects (`Senator`, `Bill`, `RoleRecord`, etc.).
- `DataStore.ts` — the `DataStore` interface that all storage backends must implement.
- `LocalJsonStore.ts` — flat-file implementation that reads and writes JSON files in a local directory.
- `VercelKVStore.ts` — Vercel KV implementation for production deployments.
- `index.ts` — the `getDataStore()` factory that selects the backend based on the `DATA_STORE` environment variable.

### `lib/validation/`

Zod schemas for validating API request bodies:

- `billSchema.ts` — schemas for creating and updating bills.
- `profileSchema.ts` — schema for updating a Senator's profile.

### `components/ui/`

Stateless primitive components: `Button`, `Card`, `Badge`, `Input`, `Textarea`, `Spinner`, `ErrorMessage`. These have no domain knowledge and can be reused across any branch.

### `components/layout/`

`NavHeader` and `Sidebar` form the application shell. The Sidebar contains navigation links to all portal sections.

### `components/bills/`

Senate-specific components: `BillCard`, `BillDetail`, `BillForm`, `BillStatusBadge`, `StatusChangeControl`. These are tightly coupled to the `Bill` type and Senate workflow.

### `app/(auth)/`

Protected pages. The `layout.tsx` in this group handles session validation and first-login profile initialization. Pages inside this group are only reachable by authenticated users.

### `app/api/`

API route handlers organized by resource:

- `app/api/bills/` — CRUD and status change for bills.
- `app/api/senators/[email]/` — Senator profile read and update.
- `app/api/roles/` — role listing (Secretary only).

---

## Data schemas

### `Senator`

Represents a portal user's profile. Created automatically on first login.

```typescript
interface Senator {
  email: string      // Primary key. Comes from the CF Access JWT. Immutable.
  firstName: string  // Set by the Senator on their profile page.
  lastName: string   // Set by the Senator on their profile page.
  createdAt: string  // ISO 8601. Set once on first login.
  updatedAt: string  // ISO 8601. Updated on every profile save.
}
```

### `Bill`

Represents a piece of legislation submitted by a Senator.

```typescript
interface Bill {
  id: string              // UUID v4. Generated on creation. Immutable.
  shortTitle: string      // Brief title of the bill.
  committee: string       // Free-text committee name.
  keypoints: string       // Required summary of the bill's key points.
  insights?: string       // Optional additional context or analysis.
  pdfLink?: string        // Optional URL to a PDF version of the bill.
  primaryAuthor: string   // Email of the Senator who submitted the bill. Immutable.
  coAuthors: string[]     // Emails of co-authoring Senators. May be empty.
  status: BillStatus      // Current legislative status (see below).
  editCount: number       // Number of content edits made. Maximum is 3.
  submittedAt: string     // ISO 8601. Set on creation. Immutable.
  statusUpdatedAt: string // ISO 8601. Updated on each status change.
  statusUpdatedBy: string // Email of the actor who last changed the status.
}
```

`BillStatus` is one of:

```typescript
type BillStatus =
  | 'First Reading'
  | 'Second Reading'
  | 'Third Reading'
  | 'Transmitted to High Court'
  | 'Approved'
  | 'Vetoed'
```

`'Approved'` and `'Vetoed'` are finalized statuses. Once a bill reaches either of these, its status cannot be changed further.

### `RoleRecord`

Stores the roles assigned to a user.

```typescript
interface RoleRecord {
  email: string      // The user's email. Matches the Senator's email.
  roles: UserRole[]  // Array of assigned roles.
  updatedAt: string  // ISO 8601. Updated on every role change.
}

type UserRole = 'senator' | 'secretary'
```

A user can hold multiple roles simultaneously. The default role assigned on first login is `["senator"]`.

---

## How to add a new HAUSG branch

The following steps describe how to add a new branch (for example, an Executive branch or a High Court) to the portal.

### Step 1: Add the new role type to `UserRole`

In `lib/data/types.ts`, extend the `UserRole` union:

```typescript
export type UserRole = 'senator' | 'secretary' | 'executive' | 'chief-justice'
```

### Step 2: Add permissions for the new role

In `lib/auth/permissions.ts`, add an entry to `ROLE_PERMISSIONS` for each new role:

```typescript
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  senator: [ /* existing */ ],
  secretary: [ /* existing */ ],
  executive: [
    'bill:status:change',
    'profile:read:own',
    'profile:edit:own',
  ],
  'chief-justice': [
    'bill:status:change',
    'profile:read:own',
    'profile:edit:own',
  ],
}
```

Add new `Permission` values to the `Permission` union if the new branch requires actions that do not map to existing permissions.

### Step 3: Add new data types if needed

If the new branch manages its own domain objects (e.g., executive orders, court rulings), define their types in `lib/data/types.ts` following the same pattern as `Bill`.

### Step 4: Add new methods to the `DataStore` interface

In `lib/data/DataStore.ts`, add method signatures for any new data operations:

```typescript
export interface DataStore {
  // ... existing methods ...

  // Executive orders
  getExecutiveOrder(id: string): Promise<ExecutiveOrder | null>
  listExecutiveOrders(): Promise<ExecutiveOrder[]>
  createExecutiveOrder(order: ExecutiveOrder): Promise<void>
}
```

### Step 5: Implement the new methods in both store classes

Add the implementations to `lib/data/LocalJsonStore.ts` and `lib/data/VercelKVStore.ts`.

For `LocalJsonStore`, follow the existing pattern: use `readFile` for reads and `serializedWrite` for writes to avoid race conditions.

For `VercelKVStore`, use `kv.get` / `kv.set` with a consistent key prefix (e.g., `executive-order:{id}`), and maintain an index key (e.g., `executive-order:index`) for list operations.

### Step 6: Create new API routes

Add route handlers under `app/api/[branch-name]/`. For example:

```
app/api/executive-orders/
  route.ts          (GET list, POST create)
  [id]/
    route.ts        (GET single, PATCH update)
    status/
      route.ts      (PATCH status change)
```

Follow the pattern in `app/api/bills/` for session validation, permission checks, and response helpers.

### Step 7: Create new pages

Add protected pages under `app/(auth)/[branch-name]/`. For example:

```
app/(auth)/executive-orders/
  page.tsx          (list view)
  new/
    page.tsx        (create form)
  [id]/
    page.tsx        (detail view)
    edit/
      page.tsx      (edit form)
```

### Step 8: Add navigation links to the Sidebar

In `components/layout/Sidebar.tsx`, add a link to the new section so users can navigate to it.

### Step 9: Update account management documentation

Add the new role to `docs/account-management.md`, documenting how to assign it and what permissions it grants.

---

## How to swap the storage backend

The storage backend is selected at startup by the `getDataStore()` factory in `lib/data/index.ts`. Switching backends requires only environment variable changes — no code changes.

**To use Vercel KV (production):**

```dotenv
DATA_STORE=vercel-kv
KV_REST_API_URL=https://your-kv-endpoint.kv.vercel-storage.com
KV_REST_API_TOKEN=your-token-here
```

**To use the local flat-file store (development):**

```dotenv
DATA_STORE=local
DATA_DIR=./data
```

The factory caches the store instance as a module-level singleton. If you need to reset it during testing, call `resetDataStore()` from `lib/data/index.ts`.

---

## How to assign and revoke the Senate Secretary role

### Local development

Edit `data/roles.json`. Set the `roles` array for the target email to include `"secretary"`:

```json
[
  {
    "email": "secretary@hausg.local",
    "roles": ["senator", "secretary"],
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

To revoke the Secretary role, change the array back to `["senator"]`.

### Production (Vercel KV)

The role is stored under the key `roles:{email}`. Use the Vercel KV dashboard or CLI to update it.

**Assign Secretary:**

```bash
npx vercel kv set "roles:secretary@student.hau.edu.ph" \
  '{"email":"secretary@student.hau.edu.ph","roles":["senator","secretary"],"updatedAt":"2025-01-01T00:00:00.000Z"}'
```

**Revoke Secretary (revert to Senator only):**

```bash
npx vercel kv set "roles:secretary@student.hau.edu.ph" \
  '{"email":"secretary@student.hau.edu.ph","roles":["senator"],"updatedAt":"2025-01-01T00:00:00.000Z"}'
```

---

## Environment variables reference

| Variable | Purpose | Default |
|----------|---------|---------|
| `DATA_STORE` | Storage backend to use. `"local"` uses flat JSON files; `"vercel-kv"` uses Vercel KV. | `local` |
| `DATA_DIR` | Directory for local JSON files. Only used when `DATA_STORE=local`. | `./data` |
| `KV_REST_API_URL` | Vercel KV REST endpoint URL. Required when `DATA_STORE=vercel-kv`. | _(none)_ |
| `KV_REST_API_TOKEN` | Vercel KV authentication token. Required when `DATA_STORE=vercel-kv`. | _(none)_ |
| `BYPASS_AUTH` | Set to `"true"` to skip CF Access JWT verification. Only active when `NODE_ENV !== "production"`. | _(none)_ |
| `DEV_EMAIL` | The email injected as the authenticated user when `BYPASS_AUTH=true`. | `dev@hausg.local` |
| `CF_ACCESS_ISSUER` | The issuer URL for your Cloudflare Access team. Used to fetch the JWKS and validate JWT `iss` claims. | `https://sseccatoor.cloudflareaccess.com` |
