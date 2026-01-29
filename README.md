# Prometheus Dashboard

Customer-facing dashboard for Genesys Cloud metrics stored in Prometheus.

![Status](https://img.shields.io/badge/status-in%20development-yellow)

## Structure

- `cmd/server` — Go HTTP server
- `internal` — Prometheus client, handlers, config
- `frontend` — Vite + React UI with shadcn components

## Development

## Getting Started

### Prerequisites

- Go 1.21+
- Node.js 18+

### Run locally

1) Start the API server:

```bash
go run ./cmd/server
```

2) Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies API requests to `http://localhost:8080`.

## Git Hooks

Enable the local pre-commit hook (runs Go tests + frontend build):

```bash
git config core.hooksPath .githooks
```

## Deployment

1) Build the frontend:

```bash
cd frontend
npm install
npm run build
```

2) Run the Go server (serves `frontend/dist`):

```bash
go run ./cmd/server
```

## License

Proprietary (company internal).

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
