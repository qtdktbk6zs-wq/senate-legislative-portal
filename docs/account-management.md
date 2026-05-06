# Account Management

This document covers how user access is controlled, how Senator profiles are provisioned, and how to manage roles in both local and production environments.

---

## How Cloudflare Access controls login

The portal relies on [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) to authenticate users before any request reaches the application. Cloudflare Access sits in front of the deployment and issues a signed JWT (`CF-Access-Jwt-Assertion` header) for every authenticated request.

Access is granted through one of two mechanisms:

- **Email allowlist** — a Cloudflare Access policy that lists individual email addresses permitted to log in.
- **Access group** — a reusable group (e.g., `hausg-senators`) that can be attached to the application policy. Members of the group are allowed through; everyone else is denied.

The application itself does not implement a login page or password management. If a user is not permitted by the Cloudflare Access policy, they never reach the portal.

---

## Adding a new Senator's email to the CF Access policy

1. Log in to the [Cloudflare Zero Trust dashboard](https://one.dash.cloudflare.com/).
2. Navigate to **Access > Applications** and select the Senate Legislative Portal application.
3. Open the application's **Policies** tab.
4. Edit the policy that controls who can log in (typically named something like "Allow Senators").
5. Under **Include**, add a new rule:
   - Rule type: **Emails**
   - Value: the Senator's email address
6. Save the policy.

The Senator can now authenticate through Cloudflare Access. Their portal profile will be created automatically on first login (see below).

If you are using an Access group instead of individual email rules, add the Senator to the group via **My Team > Groups** rather than editing the application policy directly.

---

## How the portal auto-initializes a Senator's profile on first login

When a Senator logs in for the first time, the authenticated layout (`app/(auth)/layout.tsx`) runs the following initialization logic:

1. The middleware extracts the verified email from the CF Access JWT and sets it as the `x-user-email` request header.
2. The layout reads the session email and calls `store.getSenator(email)`.
3. If no profile exists, the layout creates one with:
   - `email` — from the session
   - `firstName` — empty string
   - `lastName` — empty string
   - `createdAt` / `updatedAt` — current timestamp
4. The layout then calls `store.getUserRoles(email)`. If no roles exist, it assigns `["senator"]` as the default role.

After this, the Senator is redirected to their profile page to fill in their name.

---

## Manually adding a Senator to roles.json (local) or Vercel KV (production)

Auto-provisioning runs on the first authenticated page load. If a Senator's profile needs to be created before they log in, or if auto-provisioning fails, you can add them manually.

### Local development

Edit `data/roles.json`. The file is an array of `RoleRecord` objects:

```json
[
  {
    "email": "senator@hausg.local",
    "roles": ["senator"],
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

Add a new entry for the Senator. The `updatedAt` field should be a valid ISO 8601 timestamp.

You may also need to add the Senator to `data/senators.json` if you want their profile to exist before first login:

```json
[
  {
    "email": "senator@hausg.local",
    "firstName": "",
    "lastName": "",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
]
```

### Production (Vercel KV)

Use the Vercel KV dashboard or the Vercel CLI to set the role key directly.

**Via Vercel dashboard:**

1. Open your Vercel project and navigate to **Storage > KV**.
2. Use the key-value editor to set:
   - Key: `roles:{email}` (e.g., `roles:senator@student.hau.edu.ph`)
   - Value: a JSON object matching the `RoleRecord` shape:
     ```json
     { "email": "senator@student.hau.edu.ph", "roles": ["senator"], "updatedAt": "2025-01-01T00:00:00.000Z" }
     ```

**Via Vercel CLI:**

```bash
vercel env pull   # ensure KV credentials are available locally
npx vercel kv set "roles:senator@student.hau.edu.ph" '{"email":"senator@student.hau.edu.ph","roles":["senator"],"updatedAt":"2025-01-01T00:00:00.000Z"}'
```

---

## Assigning the Senate Secretary role

The Secretary role grants permission to change bill statuses. It does not grant bill creation or editing rights.

### Local development

Edit `data/roles.json` and set the `roles` array for the target email to include `"secretary"`. A user can hold both roles simultaneously:

```json
{
  "email": "secretary@hausg.local",
  "roles": ["senator", "secretary"],
  "updatedAt": "2025-01-01T00:00:00.000Z"
}
```

### Production (Vercel KV)

Set the `roles:{email}` key to a `RoleRecord` with `"secretary"` (or both roles) in the `roles` array:

```bash
npx vercel kv set "roles:secretary@student.hau.edu.ph" '{"email":"secretary@student.hau.edu.ph","roles":["senator","secretary"],"updatedAt":"2025-01-01T00:00:00.000Z"}'
```

To remove the Secretary role without removing the Senator role, update the same key with `"roles": ["senator"]`.

---

## Revoking access

To prevent a user from logging in, remove them from the Cloudflare Access policy:

1. Open the Cloudflare Zero Trust dashboard.
2. Navigate to **Access > Applications** and select the portal application.
3. Edit the relevant policy and remove the user's email from the **Include** rules (or remove them from the Access group).
4. Save the policy.

Cloudflare Access will deny their next login attempt. Existing sessions may remain valid until the CF Access session cookie expires (typically 24 hours, configurable in the Access application settings).

Removing a user from the CF Access policy does not delete their Senator profile or role records from the data store. If you need to clean up their data, remove their entries from `data/senators.json` and `data/roles.json` (local) or delete the `senator:{email}`, `roles:{email}` keys from Vercel KV (production).
