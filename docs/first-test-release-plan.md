# First Test Release Plan

## Release Target

Ship a first internal test release that can be built from a clean checkout, run locally, connect to Prometheus, display real dashboard data, and pass backend and frontend verification in CI.

## Phase 1: Project Hygiene

1. Done: commit baseline reproducibility files:
   - `.gitignore`
   - `go.sum`
   - `frontend/package-lock.json`
2. Done: clean README:
   - Remove duplicate sections.
   - Add exact local run steps.
   - Document expected `config.yaml`.
   - Document the Prometheus metric names required by the app.
3. Done: add `config.example.yaml` with:
   - `prometheus_url`
   - `port`
   - `environment`
   - `log_level`

## Phase 2: Backend Release Readiness

1. Done: fix config behavior:
   - Use configured `port` when CLI `--port` is not explicitly supplied.
   - Keep CLI flags as overrides.
2. Done: replace placeholder Prometheus queries:
   - `/api/metrics/token-usage`
   - `/api/metrics/overages`
   - Current source metrics:
     - `genesys_cloud_trusteebilling_usage_quantity`
     - `genesys_cloud_trusteebilling_prepay_quantity`
3. Done: normalize API responses:
   - Do not pass raw Prometheus payloads directly to the frontend.
   - Return dashboard-specific JSON for billing items, usage, included amounts, percentage used, status, and usage-only items.
4. Mostly done: add backend tests:
   - `internal/config`: defaults, YAML load, invalid YAML.
   - `internal/prometheus`: successful query, non-200 response, Prometheus error response, bad JSON.
   - `internal/handlers`: health response, token usage mapping, overage mapping, Prometheus failure handling.

## Phase 3: Frontend Release Readiness

1. Done: replace placeholder data:
   - Use real API responses for cards, charts, and tables.
   - Show empty states when Prometheus returns no data.
   - Show useful error states when backend or Prometheus fails.
2. Done for first pass:
   - `Overview`: summary cards, usage chart, items needing attention, billing table, usage-only table.
   - `Usage`: billing item breakdown, usage ranking, usage-only table.
   - `Overages`: items currently over included amounts.
3. Done: fix production routing:
   - Add Go SPA fallback to serve `frontend/dist/index.html` for non-API routes.
   - Verify `/`, `/usage`, and `/overages` work after refresh.
4. Pending: add frontend tests:
   - Use Vitest and React Testing Library.
   - Test loading, error, empty, and successful dashboard states.
   - Test navigation renders the expected page.

## Phase 4: Dependency And Build Health

1. Done: upgrade vulnerable frontend dev dependencies:
   - Move Vite to a secure supported version.
   - Decide whether Recharts 3 belongs in this release or a tracked follow-up.
2. Passing: build checks:
   - `go test ./...`
   - `go build ./cmd/server`
   - `npm ci`
   - `npm run build`
   - `npm test`
3. Pending: CI updates:
   - Use `npm ci` instead of `npm install`.
   - Add Go build step.
   - Add frontend test step once Vitest exists.
   - Keep frontend build as a release gate.

## Phase 5: Test Release Packaging

1. Add one release build command through a `Makefile` or documented commands.
2. Add a smoke test:
   - Build frontend.
   - Start Go server.
   - Hit `/api/health`.
   - Hit `/`.
   - Hit `/usage`.
   - Hit `/overages`.
3. Tag first internal test release:
   - Suggested tag: `v0.1.0-test.1`
   - Include known limitations around metric names, authentication, and alert workflows.

## Critical Path

Validate the billing calculations against live Prometheus data and confirm that usage-only items should remain visible but separate from included-plan and overage calculations.
