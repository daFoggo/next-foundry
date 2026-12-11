// A tiny backend for local work and the e2e smoke test: `API_BASE_URL` points here.
// Sign-in for the `jwt` provider: POST /auth/login signs an HS256 token with AUTH_JWT_SECRET.
// Users (username = password): admin, member (read and write), viewer (read only).
import { createServer } from "node:http"

import { jwtVerify, SignJWT } from "jose"

const PORT = Number(process.env.PORT ?? 4010)
const SECRET = new TextEncoder().encode(
  process.env.AUTH_JWT_SECRET ?? "e2e-secret-e2e-secret-e2e-secret"
)
const USERS = {
  admin: { name: "Ada Admin", roles: ["admin"] },
  member: { name: "Max Member", roles: ["member"] },
  viewer: { name: "Vera Viewer", roles: ["viewer"] },
}
const TOKEN_SECONDS = 900

const invoices = [
  ["INV-1001", "Acme Corp", 125000, "USD", "paid", "2026-11-02T00:00:00Z"],
  ["INV-1002", "Globex", 48050, "EUR", "sent", "2026-11-18T00:00:00Z"],
  ["INV-1003", "Initech", 9900000, "VND", "draft", "2026-12-01T00:00:00Z"],
  ["INV-1004", "Umbrella", 7500, "USD", "void", "2026-12-05T00:00:00Z"],
].map(([number, customer, amountCents, currency, status, issuedAt], index) => ({
  id: String(index + 1),
  number,
  customer,
  amountCents,
  currency,
  status,
  issuedAt,
}))

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" })
  res.end(body === undefined ? "" : JSON.stringify(body))
}

const readJson = async (req) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  try {
    return JSON.parse(Buffer.concat(chunks).toString() || "{}")
  } catch {
    return undefined
  }
}

async function roles(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, "")
  if (!token) return undefined
  try {
    const { payload } = await jwtVerify(token, SECRET)
    return Array.isArray(payload.roles) ? payload.roles : []
  } catch {
    return undefined
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`)

  if (url.pathname === "/health") return send(res, 200, { ok: true })

  if (url.pathname === "/auth/login" && req.method === "POST") {
    const { username, password } = (await readJson(req)) ?? {}
    const user = USERS[username]
    if (!user || password !== username)
      return send(res, 401, { detail: "Bad credentials" })
    const accessToken = await new SignJWT({
      name: user.name,
      email: `${username}@example.com`,
      roles: user.roles,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(username)
      .setIssuedAt()
      .setExpirationTime(`${TOKEN_SECONDS}s`)
      .sign(SECRET)
    return send(res, 200, {
      access_token: accessToken,
      token_type: "bearer",
      expires_in: TOKEN_SECONDS,
    })
  }

  if (url.pathname === "/invoices") {
    const held = await roles(req)
    if (!held) return send(res, 401, { detail: "Not authenticated" })

    if (req.method === "GET") {
      const status = url.searchParams.get("status")
      return send(
        res,
        200,
        status ? invoices.filter((i) => i.status === status) : invoices
      )
    }
    if (req.method === "POST") {
      if (!held.some((role) => role === "admin" || role === "member"))
        return send(res, 403, { detail: "Forbidden", code: "forbidden" })
      const input = await readJson(req)
      if (!input?.number)
        return send(res, 422, { detail: "number is required" })
      if (invoices.some((i) => i.number === input.number))
        return send(res, 409, {
          detail: "Invoice number already used",
          code: "duplicate_number",
        })
      const invoice = {
        ...input,
        id: String(invoices.length + 1),
        status: "draft",
        issuedAt: new Date().toISOString(),
      }
      invoices.push(invoice)
      return send(res, 201, invoice)
    }
  }

  return send(res, 404, { detail: "Not found" })
}).listen(PORT, () => process.stdout.write(`mock api on :${PORT}\n`))
