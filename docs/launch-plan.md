# Launch plan: security, traffic, and API keys

Written against commit `98d3835`. IntelBox today is a single-user tool that
assumes it runs on your laptop behind your firewall. Everything below is what
changes when it's on the public internet.

---

## 0. The decision that gates everything

The API-key work is completely different depending on which of these you're
building. Pick before writing code.

| | **A. Self-hosted, distributed** | **B. Hosted service** |
|---|---|---|
| Who runs it | Each user, on their own box | You |
| Whose keys | Theirs, in their `.env` | Yours, or theirs pasted in |
| Who pays for tokens | Them | You, until you meter and bill |
| Auth needed | None (localhost only) | Full: accounts, sessions, tenant isolation |
| What "launch" means | A landing page + good docs + a one-command install | A live app with SLAs |
| Realistic effort | ~1 week | ~6–10 weeks before you'd want strangers on it |

**Option A is what the product is already designed for**, and the landing page
you have is exactly the right artifact for it: the site is marketing, the app is
a screenshot and a `git clone`. Nothing below in phases 1–3 applies.

**Option B is assumed for the rest of this document.** The single hardest part
isn't auth — it's that every anonymous visitor spends real money on your LLM,
Exa, and Firecrawl accounts.

---

## 1. Phase 0 — dangerous today, fix before any public exposure

These are live in the code right now. Any one of them is enough to justify not
pointing a domain at this yet.

### 1.1 SSRF in `scrape_url` — highest severity

`agent/tools/firecrawl_scrape.py` takes a URL chosen by the LLM and fetches it
with no validation. On a cloud host that reaches the metadata service:

```
http://169.254.169.254/latest/meta-data/iam/security-credentials/
```

That returns IAM credentials. It also reaches anything else on the VPC —
Mongo on `:27017`, the MCP server on `:8001`, internal admin panels.

**Fix:** resolve the hostname first, then reject the request if the resolved IP
is private, loopback, link-local, or multicast. Re-check after redirects
(`follow_redirects=False`, validate each hop). Allow `http`/`https` only. Cap
response size and time. This is ~40 lines and it is not optional.

### 1.2 `GET /api/search` is an open proxy

`api/routes/search.py` forwards any query to your SearXNG with no auth and no
rate limit. Open proxies get discovered and abused within days of going public,
and the traffic looks like it came from you.

**Fix:** delete the route. Nothing in the frontend calls it — it's a debugging
leftover. If you want it, put it behind auth and a per-user quota.

### 1.3 CORS is `allow_origins=["*"]` with `allow_credentials=True`

`api/main.py`. Browsers reject that exact combination, so it isn't exploitable
today — but the moment you add cookie auth and someone "fixes" the CORS error by
reflecting the Origin header, every site on the internet can make authenticated
calls as your logged-in users.

**Fix:** an explicit allowlist from an env var. Never reflect `Origin`.

### 1.4 The MCP server is unauthenticated database access

`deployment/mcp_server/server.py` — which I wrote, and whose docstring says it
is not an auth boundary — exposes `find` and `upsert_one` over plain HTTP on
`:8001`. Anyone who reaches that port reads and writes your entire database.

**Fix:** bind to `127.0.0.1` only, never publish the port in compose, and put it
on a private network segment. Add a shared-secret header as defence in depth.

### 1.5 Everything is public

There is no authentication on any route. `POST /run` spends your money;
`GET /reports` returns every brief for every user; `POST /track` lets anyone
mutate records. `/login` renders a form that does nothing.

### 1.6 Secrets and logging

- Keys live in a plaintext `.env` on disk. Move to a secret manager, or at
  minimum a file with `0600` and an encrypted volume.
- Tool payloads are dumped with `print()` across `agent/tools/*` and
  `mcp/client.py`. Replace with structured logging at DEBUG, and add a redaction
  filter before you have real user data flowing through it.
- Rotate every key currently in `.env` before launch. Assume anything that has
  been on a dev machine is compromised.

---

## 2. Phase 1 — the API key model

This is the part you asked about specifically, and it's where the cost risk
lives. There are two workable designs.

### Option 1 — Bring your own key (recommended to launch with)

The user pastes their own Anthropic/OpenAI/Groq key. You never pay for tokens.

- Encrypt at rest with envelope encryption (AWS KMS / GCP KMS), not a static
  `SECRET_KEY` in env. One data key per user, rotatable.
- Store ciphertext plus a **display hint only** (`sk-ant-…4f2a`). Never return
  the plaintext through the API, not even to its owner — no "reveal key" button.
- Decrypt in memory per run, never log it, never put it in an error message or a
  Sentry breadcrumb.
- Validate on save with a real one-token call to the provider, so a typo fails at
  settings time rather than mid-run.
- Let users revoke. Deleting the row must be immediate and complete.

**Why this first:** it removes the entire "stranger drains my budget" problem, and
it fits the product's existing BYO-LLM architecture — `agent/llm/__init__.py`
already resolves a provider from config, so it's a change of *where* the key
comes from, not *how* it's used.

### Option 2 — You hold the keys, metered

Only viable with hard limits enforced *before* the call:

- Per-user token budget checked before each tool call, not after the run.
- A hard per-run ceiling — `MAX_TOOL_ITERATIONS` is currently 6 with no token cap.
- Anonymous users get a small trial quota tied to something costlier than an
  email address, or you will be farmed.
- Billing integration, invoices, tax. This is a business, not a feature.

### Fix the silent-degradation bug either way

This is a real integration defect today, independent of hosting.
`competitor_search`, `linkedin_search`, and `firecrawl_scrape` all do:

```python
key = os.getenv("EXA_API_KEY")
if key:
    try:  ... except Exception: pass   # falls through
return {"competitors": [ ...stub... ]}
```

A missing, expired, or rate-limited key produces **fabricated placeholder data**
that the UI presents as a real result — "1 competitor found" when nothing was
searched. A user cannot tell a real thin result from a broken integration.

**Fix:** distinguish *not configured* from *failed*. Surface both on the run:
mark the step `failed` with the reason (the extraction log already renders this
correctly), and show configured/unconfigured state per integration on
`/settings`. The design system already has the states — they just aren't wired.

---

## 3. Phase 2 — traffic handling

Four things prevent this from running as more than one process.

### 3.1 `RUN_STORE` is an in-memory dict — the #1 blocker

`api/dependencies.py`. With two uvicorn workers, roughly half of all
`GET /run/:id` polls hit the worker that doesn't have the run and return 404.
Every restart or deploy loses all in-flight runs.

**Fix:** move run state to Mongo or Redis. This also fixes the existing
complaint that `/runs/:id` 404s after a restart, which contradicts the design
system's claim that the extraction log is permanent provenance.

### 3.2 Runs execute in `asyncio.create_task`

`api/routes/run.py`. No queue, no backpressure, no retry, and any deploy kills
every running job silently.

**Fix:** a real queue — Celery, RQ, or Arq with Redis. API enqueues and returns
immediately; workers scale independently of web dynos. This is also what lets
you rate-limit expensive work separately from cheap reads.

### 3.3 Sync `requests` inside `async def` blocks the event loop

`agent/tools/web_search.py` calls the synchronous `search()` from an `async`
function with a 15-second timeout. One slow SearXNG response stalls *every*
concurrent request on that worker.

**Fix:** port to `httpx.AsyncClient` (already a dependency), or wrap in
`asyncio.to_thread`. The async path is the whole reason the orchestrator can run
tools concurrently.

### 3.4 Connections leak per request

`get_repository()` and `get_runner()` each construct a new `MongoMCPClient` and
`httpx.AsyncClient` per request and never close them. Under load this exhausts
file descriptors.

**Fix:** one client created in a FastAPI `lifespan` handler and injected.

### Then the ordinary scaling work

- Rate limits: per-IP on auth and reads, per-user on runs. `slowapi` or at the
  edge.
- Cache the read models — `/companies`, `/reports` — they change rarely.
- CDN for the frontend. It's a static Vite bundle; it should never touch your
  origin. Set long `Cache-Control` on hashed assets, short on `index.html`.
- Connection pooling and a read replica once Mongo is the bottleneck.
- Load-test before launch, not after. Know your requests-per-second ceiling and
  what fails first.

---

## 4. Phase 3 — launch infrastructure

- TLS everywhere, HSTS, and a reverse proxy (Caddy gets you certs for free).
- Security headers: CSP, `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options`. The frontend bundles its own fonts already, so a strict CSP
  is achievable without `unsafe-inline` workarounds.
- Structured JSON logs, error tracking with PII scrubbing, uptime checks on
  `/health`, and alerting on LLM spend rate specifically.
- Automated encrypted backups of Mongo, and a restore you have actually tested.
- Dependency and container scanning in CI. `pip-audit` and `npm audit` on every
  PR — react-router already carries an open advisory with no clean version.
- Legal, if you hold user data: privacy policy, terms, a data-deletion path, and
  a DPA if you touch EU users. Not optional once you have accounts.

---

## 5. What I would do first

In this order, because each unblocks the next:

1. **SSRF guard on `scrape_url`** and **delete `/api/search`.** Half a day.
   Fixes the two things that are dangerous even on your own machine.
2. **Bind the MCP server to localhost.** Ten minutes.
3. **Fix the silent-degradation bug** so a missing key reports as a failure
   rather than inventing data. Half a day, and it improves the product for
   single-user use too.
4. **Move `RUN_STORE` to Mongo.** One day. Unblocks every scaling step and fixes
   the existing "runs vanish on restart" bug.
5. **Then decide A or B**, and only then build auth.

Steps 1–4 are worth doing regardless of which path you choose, and none of them
depend on the answer.
