# Prometheus Dashboard

Customer-facing dashboard for Genesys Cloud metrics stored in Prometheus.

![Status](https://img.shields.io/badge/status-in%20development-yellow)

## Structure

- `cmd/server` — Go HTTP server
- `internal` — Prometheus client, handlers, config
- `frontend` — Vite + React UI with shadcn components

## Getting Started

### Prerequisites

- Go 1.21+
- Node.js 18+

### Configure

Copy the example config and update the Prometheus URL if needed:

```bash
cp config.example.yaml config.yaml
```

The app expects these Prometheus metrics:

- `genesys_cloud_trusteebilling_usage_quantity`
- `genesys_cloud_trusteebilling_prepay_quantity`
- `genesys_cloud_trusteebilling_overage_price`
- `genesys_cloud_trusteebilling_overview`

The dashboard compares current usage with included/prepay quantities, estimates extra cost from overage prices, and shows billing period context from the overview metric. Items with usage but no included/prepay quantity are shown separately as usage-only items. A sample metric export is kept in `docs/billing.txt`.

### Run Locally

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

### Build And Test

```bash
go test ./...
go build ./cmd/server
cd frontend
npm ci
npm run build
```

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
