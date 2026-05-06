# Local Development

This document covers how to set up and run the Senate Legislative Portal on your local machine.

---

## Prerequisites

- Node.js 18 or later
- npm (bundled with Node.js)

No database or external services are required for local development. The portal uses flat JSON files as its data store by default.

---

## Clone and install

```bash
git clone <repository-url>
cd senate-legislative-portal
npm install
```

---

## Configure environment variables

Copy the example environment file and edit it:

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in the values as described in the sections below. A complete example is provided at the end of this document.

---

## Auth bypass (`BYPASS_AUTH` and `DEV_EMAIL`)

In production, every request must carry a valid Cloudflare Access JWT. Locally, you almost certainly do not have one. The `BYPASS_AUTH` flag skips JWT verification so you can develop without a CF Access tunnel.

**How it works:**

When `BYPASS_AUTH=true` and `NODE_ENV` is not `"production"`, the middleware (`middleware.ts`) skips the `CF-Access-Jwt-Assertion` header check entirely. Instead, it reads `DEV_EMAIL` and injects that value as the `x-user-email` header, which the rest of the application treats as the authenticated user's email.

**Important:** The bypass is gated on `NODE_ENV !== "production"`. Even if `BYPASS_AUTH=true` is present in a production environment's variables, the check will not activate. This prevents accidental bypass in deployed environments.

**How to configure:**

```dotenv
BYPASS_AUTH=true
DEV_EMAIL=yourname@hausg.local
```

Set `DEV_EMAIL` to any email address you want to use as your local identity. If you want to test Secretary permissions, make sure this email has the `secretary` role in your local `data/roles.json` (see below).

---

## Flat-file data store (`DATA_STORE=local`)

The local data store reads and writes JSON files in a directory on disk. No database setup is needed.

**Configuration:**

```dotenv
DATA_STORE=local
DATA_DIR=./data
```

`DATA_DIR` is relative to the project root. The directory is created automatically if it does not exist.

**File layout:**

| File | Contents |
|------|----------|
| `data/senators.json` | Array of `Senator` objects |
| `data/bills.json` | Array of `Bill` objects |
| `data/roles.json` | Array of `RoleRecord` objects |

Each file is created with an empty array (`[]`) on first access if it does not exist.

**Seeding test data:**

Create the files manually or copy in pre-built fixtures. For example, to seed a Senator and their role:

`data/senators.json`:
```json
[
  {
    "email": "yourname@hausg.local",
    "firstName": "Your",
    "lastName": "Name",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

`data/roles.json`:
```json
[
  {
    "email": "yourname@hausg.local",
    "roles": ["senator"],
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

---

## Starting the development server

```bash
npm run dev
```

The server starts at `http://localhost:3000`. With `BYPASS_AUTH=true`, you are immediately authenticated as `DEV_EMAIL` on every request.

---

## Running tests

```bash
npm test
```

This runs the full test suite (unit tests and property-based tests) using Vitest. Tests use their own isolated data and do not read from or write to `./data`.

To run tests in watch mode:

```bash
npm run test -- --watch
```

---

## Adding yourself as a Senator for local testing

If you have not seeded `data/roles.json` yet, the portal will auto-provision your profile and assign the `senator` role on your first page load (because `DEV_EMAIL` is treated as a new user). You can also add yourself manually before starting the server:

1. Create or edit `data/roles.json`:

```json
[
  {
    "email": "yourname@hausg.local",
    "roles": ["senator"],
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

2. Optionally create `data/senators.json` with your profile so your name appears in the nav header immediately:

```json
[
  {
    "email": "yourname@hausg.local",
    "firstName": "Your",
    "lastName": "Name",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

To test Secretary functionality, add `"secretary"` to your roles array:

```json
"roles": ["senator", "secretary"]
```

---

## Example `.env.local`

This is a complete configuration for local development with the flat-file store and auth bypass enabled:

```dotenv
# Storage backend
DATA_STORE=local
DATA_DIR=./data

# Vercel KV — not needed for local development, leave blank
KV_REST_API_URL=
KV_REST_API_TOKEN=

# Auth bypass — skips CF Access JWT verification in non-production environments
BYPASS_AUTH=true
DEV_EMAIL=yourname@hausg.local

# CF Access issuer — only used when BYPASS_AUTH is false
CF_ACCESS_ISSUER=https://sseccatoor.cloudflareaccess.com
```

Replace `yourname@hausg.local` with whatever email you want to use as your local identity. Make sure the same email appears in `data/roles.json` if you want a specific role pre-assigned.
