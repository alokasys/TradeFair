# MindMesh on GCP — Architecture & Cost

Deployed under the `mindmesh-edu` GCP/Firebase project. Built for **minimum
real-world cost** given a hard constraint: no managed services that charge
regardless of usage (ruled out Cloud SQL, Memorystore for Redis, and any
third-party paid add-on). A `$5/month` budget alert is attached to the
billing account and scoped to this project; see **Budget alert** below.

## Services used

| Service | What it does here | Billing model | Expected cost |
|---|---|---|---|
| **Compute Engine** (`e2-micro`, `mindmesh-backend`, `us-central1-a`) | Runs Postgres, MongoDB, Redis via Docker Compose — the one stack with no free managed GCP equivalent | [Always Free tier](https://cloud.google.com/free/docs/free-cloud-features#compute): 1 `e2-micro` instance/month in `us-west1`/`us-central1`/`us-east1`, forever, regardless of Blaze billing | **$0** while it stays within Always Free limits (1 instance, ≤30GB-months `pd-standard` disk, ~100GB/month North America egress). This VM uses a single 30GB `pd-standard` disk and minimal egress (internal traffic to Cloud Run is free; the only external egress is SSH/admin and occasional image pulls). |
| **Cloud Run** (`api` service) | Node/Express API — the main backend | Pay-per-use: CPU/memory only while *handling a request* (scales to zero when idle) | **~$0/month** at low/demo traffic. Free tier: 2,000,000 requests, 360,000 GiB-seconds, 180,000 vCPU-seconds per month. At 512MiB/1vCPU and `min-instances=0`, a demo-scale app (a few hundred requests/day) stays entirely inside the free allotment. |
| **Cloud Run** (`adaptive-engine` service) | Python/FastAPI IRT adaptive-question service — stateless, no DB | Same as above | **~$0/month**, same reasoning; smaller payloads, shorter execution time per request than the API. |
| **Artifact Registry** (`mindmesh` Docker repo, `us-central1`) | Stores the two container images | First 0.5GB-month free, then ~$0.10/GB-month | **~$0/month**: combined image size is ~215MB (api ~70MB, adaptive-engine ~145MB), well under the free 0.5GB. |
| **Cloud Build** | Builds both container images (native amd64, avoids slow/flaky cross-arch emulation on an Apple Silicon dev machine) | 120 build-minutes/day free on the default machine type | **$0/month** for occasional rebuilds — each image takes roughly 1 minute to build. |
| **Secret Manager** | Holds `DATABASE_URL`, `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET` — Cloud Run reads these directly, so no secret ever appears in a deploy command, shell history, or log | 6 active secret versions + 10,000 access operations/month free | **$0/month**: 4 secrets, each accessed only on container cold-start. |
| **Firebase Hosting** | Serves the static-exported Next.js frontend | Spark (free) plan — no billing account required at all for Hosting | **$0/month**. Uses the same `firebase.json`/`.firebaserc` pattern as `alokasys-website`. |
| **VPC networking** (default network, Direct VPC egress for Cloud Run → VM) | Lets Cloud Run reach the VM's internal IP (`10.128.0.2`) for Postgres/Mongo/Redis without exposing those ports publicly | Direct VPC egress itself has no separate hourly charge (unlike the older Serverless VPC Connector) | **$0/month**. |
| **IAP (Identity-Aware Proxy) tunneling** | SSH access to the VM without a public SSH-exposed port | Free | **$0/month**. |
| **Cloud Billing Budget** | `$5/month` alert on `mindmesh-edu`, thresholds at 50%/90%/100%/200% | Free | **$0/month** (it's just a notification, not a spending cap — GCP has no hard auto-stop). |
| **Cloud Monitoring** (uptime check + alert policy) | Calls the API's `/health` every 5 minutes from 3 US regions and emails the project owner when 2+ regions fail | Uptime checks: 1,000,000 executions per project per month free, then $0.30 per 1,000. Alerting isn't billed before September 2027 at the earliest, and policies on uptime metrics are exempt even then | **$0/month**: about 27,000 executions a month, and the alert uses an uptime metric. |
| **Error Reporting** | Groups the API's unhandled errors (log entries with a top-level `stack_trace`) | No charge of its own; reads logs already in Cloud Logging, whose first 50 GiB per project per month are free | **$0/month**. |

## What was deliberately *not* used, and why

- **Cloud SQL** (managed Postgres) — no free tier at all; smallest instance
  still runs ~$10–50+/month continuously. Replaced with self-hosted Postgres
  on the free VM.
- **Memorystore for Redis** — no free tier; smallest instance ~$35+/month.
  Replaced with self-hosted Redis on the same free VM. Its job is holding
  rate-limit counts shared across Cloud Run instances.
- **Cloud Armor rate limiting** — Cloud Armor only works behind an external
  HTTP(S) load balancer, whose forwarding rule bills around the clock even
  with zero traffic. Rate limiting stays in the app instead
  (`express-rate-limit`, backed by the VM's Redis).
- **Kafka** — this doc originally said Kafka was "dropped entirely," but
  that was only ever true on paper: the code (`apps/api/src/lib/kafka.ts`,
  the two `publishEvent` call sites, `KAFKA_*` env vars, the docker-compose
  Kafka/Kafka-UI containers) stuck around until 2026-10-15, silently
  failing soft the whole time — no broker was ever provisioned, so every
  event had been dropped since launch. Actually removed now, not just
  documented as removed. If a real event consumer is ever needed, use
  **GCP Pub/Sub** (pay-per-use, generous Always Free tier, no broker to
  self-host) rather than reintroducing Kafka — it fits this project's
  "stay inside GCP, avoid anything that bills continuously" constraint
  directly.
- **A public IP on the VM's databases** — Postgres/MongoDB/Redis ports are
  reachable only from inside the VPC (the existing `default-allow-internal`
  firewall rule), not from the public internet. The VM does have an
  ephemeral external IP (needed for `apt`/Docker Hub access during setup),
  but no firewall rule opens the DB ports to it.
- **Public (`allUsers`) invocation on `adaptive-engine`** — instead, the API
  authenticates to it with a Google-signed ID token via
  `google-auth-library`'s Application Default Credentials (automatic on
  Cloud Run, no secret needed), and only the API's own service account is
  granted `roles/run.invoker` on it.

## One-time setup cost

None. No GCP resource created here has a setup fee — Compute Engine,
Cloud Run, Artifact Registry, Secret Manager, and Firebase Hosting are all
pure usage-based billing (and several are inside their respective
always-free allotments at this app's scale).

## Ongoing monthly estimate

**$0–low cents/month** at current (demo/low-traffic) usage, all of it inside
free tiers except a theoretical sliver of Artifact Registry storage if more
image versions accumulate past 0.5GB. The realistic risk to watch is Cloud
Run request/compute volume growing past the free allotment if real traffic
shows up — the $5 budget alert exists specifically to catch that early.

## Budget alert

- Billing account: the account named "My Billing Account" (linked to
  `mindmesh-edu` by the project owner directly, not by this automation).
- Budget: `mindmesh-edu-cap`, $5/month, scoped to this project only.
- Alerts fire at 50% ($2.50), 90% ($4.50), 100% ($5), and 200% ($10) of
  budget — via the billing account's default notification channel (billing
  account admins' email).
- This is a **notification**, not a spending cap — GCP does not offer a
  hard auto-stop on billing. If a budget alert fires, the next step is to
  check `gcloud run services list` / Cloud Run metrics for unexpected
  traffic, not to assume the services auto-stopped.

## Deploying the frontend

`firebase deploy --only hosting` reliably gets killed (SIGKILL, no
output) in this dev environment, for reasons never fully diagnosed —
read-only firebase commands (`login:list`, `hosting:sites:list`) work
fine, only the mutating `deploy` subcommand dies, even with sandboxing
disabled. `scripts/deploy-hosting.py` replicates the create-version →
populateFiles → upload → finalize → release flow directly against the
Hosting REST API instead, reading its header/cleanUrls config from
`firebase.json` itself (not a hardcoded copy — an earlier version of this
script hardcoded the config, which meant three separate `firebase.json`
cache-control edits silently had zero effect on what was actually
deployed, since the script never read the file it was supposedly
deploying from):

```bash
cd apps/web && STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=<api-url> npm run build
python3 scripts/deploy-hosting.py
```

**Page routes must be listed explicitly in `firebase.json`'s `headers`,
not matched by a bare `**` wildcard**, for Cache-Control specifically:
Firebase Hosting silently ignores a `**`-sourced Cache-Control for
extensionless/HTML paths (its other headers from the same rule, like
`X-Content-Type-Options`, apply fine — just not Cache-Control) and falls
back to its own ~1 hour default. Confirmed by testing against the live
site, not by documentation. This is why `firebase.json` lists every page
route by name with its own `Cache-Control: public, max-age=0,
must-revalidate` rule, rather than one catch-all.

## Rotating secrets

All four secrets have a single version, created 2026-10-09. Cloud Run
reads `versions/latest` when an instance starts, so a rotation means
adding a new version and then forcing a new revision. The rotation
itself has not been exercised yet.

- **`mindmesh-jwt-secret`** has no dependency outside the API.
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))" \
    | gcloud secrets versions add mindmesh-jwt-secret --data-file=- --project mindmesh-edu
  gcloud run services update api --project mindmesh-edu --region us-central1 \
    --update-secrets=JWT_SECRET=mindmesh-jwt-secret:latest
  ```
  Every access token signed with the old secret stops working, so users
  sign in again; there's no client-side refresh flow. Refresh tokens are
  random values stored in Postgres, not JWTs, so they're unaffected.
- **Database credentials** (`mindmesh-database-url`, `mindmesh-mongodb-uri`,
  `mindmesh-redis-url`) need the password changed on the VM as well
  (`/opt/mindmesh/docker-compose.prod.yml` and its env). Expect a short
  outage between changing the password and the new revision starting.
  Order: change the password in the database, add the new secret
  version with the new URL, then update the service as above.
- **After any rotation**, check the new revision's first cold start, then
  `curl .../health` for a 200 with all three dependencies `ok`. Only then
  disable the old version: `gcloud secrets versions disable 1 --secret=...`.
  A warm instance can hide a broken startup (see CLAUDE.md, "Production
  access").

## Resource inventory (for teardown/reference)

- Compute Engine instance: `mindmesh-backend` (`us-central1-a`)
- Cloud Run services: `api`, `adaptive-engine` (`us-central1`)
- Cloud Run job: `db-migrate` (`us-central1`). It's created and run by
  every `deploy-prod.yml` run, from the API image. It bills only for the
  seconds it runs, inside the free tier, and costs nothing while idle.
- Artifact Registry repo: `mindmesh` (`us-central1`)
- Secret Manager secrets: `mindmesh-database-url`, `mindmesh-mongodb-uri`,
  `mindmesh-redis-url`, `mindmesh-jwt-secret`
- Firewall rules: `allow-iap-ssh` (added), plus GCP's default
  `default-allow-internal`/`default-allow-ssh`/etc. (pre-existing)
- Firebase Hosting site: default site under `mindmesh-edu`
- Billing budget: `mindmesh-edu-cap`
- Uptime check: `mindmesh-api-health-YpDBDquV1Mc`. Alert policy: "MindMesh
  API is down or a database is unreachable". Email notification channel:
  "MindMesh owner (project-owner account)".
- Enabled APIs beyond the defaults include `clouderrorreporting.googleapis.com`.

To tear everything down and return to $0 baseline: delete the Cloud Run
services and the `db-migrate` Cloud Run job, the Compute Engine instance (and its disk), the Artifact Registry
repo, the Secret Manager secrets, and unlink billing from the project.
