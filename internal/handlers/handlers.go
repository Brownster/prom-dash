package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"prometheus-dashboard/internal/config"
	"prometheus-dashboard/internal/prometheus"
)

type Handler struct {
	prom *prometheus.Client
	cfg  *config.Config
}

func New(prom *prometheus.Client, cfg *config.Config) *Handler {
	return &Handler{
		prom: prom,
		cfg:  cfg,
	}
}

// Health returns a health check response
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"status": "healthy",
		"time":   time.Now().UTC().Format(time.RFC3339),
	})
}

// TokenUsage returns token usage metrics by location
func (h *Handler) TokenUsage(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	// TODO: Replace with actual Prometheus query for token usage
	// Example query pattern:
	// query := "genesys_token_usage_total{location=~\".*\"}"
	query := "up" // Placeholder query

	result, err := h.prom.Query(ctx, query)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

// Overages returns token overage alerts
func (h *Handler) Overages(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	// TODO: Replace with actual Prometheus query for overages
	// Example query pattern:
	// query := "genesys_token_overage{location=~\".*\"} > 0"
	query := "up" // Placeholder query

	result, err := h.prom.Query(ctx, query)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}
