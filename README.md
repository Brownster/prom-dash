# Prometheus Dashboard

Customer-facing dashboard for Genesys Cloud metrics stored in Prometheus.

## Structure

- `cmd/server` — Go HTTP server
- `internal` — Prometheus client, handlers, config
- `frontend` — Vite + React UI with shadcn components

## Development

### Backend

```bash
go run ./cmd/server
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies API requests to `http://localhost:8080`.

## Build

```bash
cd frontend
npm install
npm run build
```

The Go server serves `frontend/dist` in production.
