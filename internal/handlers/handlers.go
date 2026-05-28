package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"prometheus-dashboard/internal/config"
	"prometheus-dashboard/internal/prometheus"
)

const (
	billingUsageQuery = "genesys_cloud_trusteebilling_usage_quantity"
	billingLimitQuery = "genesys_cloud_trusteebilling_prepay_quantity"
)

type PrometheusQuerier interface {
	Query(ctx context.Context, query string) (*prometheus.QueryResult, error)
}

type Handler struct {
	prom PrometheusQuerier
	cfg  *config.Config
}

type TokenUsageResponse struct {
	Summary   TokenUsageSummary `json:"summary"`
	Locations []LocationUsage   `json:"locations"`
	UsageOnly []LocationUsage   `json:"usageOnly"`
}

type TokenUsageSummary struct {
	TotalUsage      float64 `json:"totalUsage"`
	TotalLimit      float64 `json:"totalLimit"`
	CapacityUsed    float64 `json:"capacityUsed"`
	ActiveLocations int     `json:"activeLocations"`
	UsageOnlyItems  int     `json:"usageOnlyItems"`
}

type LocationUsage struct {
	Location    string  `json:"location"`
	Product     string  `json:"product"`
	Unit        string  `json:"unit"`
	Grouping    string  `json:"grouping"`
	Usage       float64 `json:"usage"`
	Limit       float64 `json:"limit"`
	Utilization float64 `json:"utilization"`
	Status      string  `json:"status"`
}

type OveragesResponse struct {
	ActiveIncidents int       `json:"activeIncidents"`
	Incidents       []Overage `json:"incidents"`
}

type Overage struct {
	Location string  `json:"location"`
	Product  string  `json:"product"`
	Unit     string  `json:"unit"`
	Usage    float64 `json:"usage"`
	Limit    float64 `json:"limit"`
	Value    float64 `json:"value"`
}

func New(prom PrometheusQuerier, cfg *config.Config) *Handler {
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

	usageResult, err := h.prom.Query(ctx, billingUsageQuery)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	limitResult, err := h.prom.Query(ctx, billingLimitQuery)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	response, err := buildTokenUsageResponse(usageResult, limitResult)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// Overages returns token overage alerts
func (h *Handler) Overages(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	usageResult, err := h.prom.Query(ctx, billingUsageQuery)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	limitResult, err := h.prom.Query(ctx, billingLimitQuery)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	response, err := buildOveragesResponse(usageResult, limitResult)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func buildTokenUsageResponse(usageResult, limitResult *prometheus.QueryResult) (*TokenUsageResponse, error) {
	limits := make(map[string]float64)
	for _, item := range limitResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		value, err := metricFloat(item)
		if err != nil {
			return nil, err
		}
		limits[key] = value
	}

	response := &TokenUsageResponse{}
	for _, item := range usageResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		usage, err := metricFloat(item)
		if err != nil {
			return nil, err
		}
		limit := limits[key]
		utilization := 0.0
		if limit > 0 {
			utilization = usage / limit * 100
		}
		product := metricProduct(item)

		row := LocationUsage{
			Location:    product,
			Product:     product,
			Unit:        item.Metric["unitOfMeasureType"],
			Grouping:    item.Metric["grouping"],
			Usage:       usage,
			Limit:       limit,
			Utilization: utilization,
			Status:      utilizationStatus(utilization),
		}

		if limit <= 0 {
			row.Status = "usage_only"
			response.UsageOnly = append(response.UsageOnly, row)
		} else {
			response.Locations = append(response.Locations, row)
			response.Summary.TotalUsage += usage
			response.Summary.TotalLimit += limit
		}
	}

	response.Summary.ActiveLocations = len(response.Locations) + len(response.UsageOnly)
	response.Summary.UsageOnlyItems = len(response.UsageOnly)
	if response.Summary.TotalLimit > 0 {
		response.Summary.CapacityUsed = response.Summary.TotalUsage / response.Summary.TotalLimit * 100
	}

	return response, nil
}

func buildOveragesResponse(usageResult, limitResult *prometheus.QueryResult) (*OveragesResponse, error) {
	limits := make(map[string]float64)
	for _, item := range limitResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		value, err := metricFloat(item)
		if err != nil {
			return nil, err
		}
		limits[key] = value
	}

	response := &OveragesResponse{}
	for _, item := range usageResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		usage, err := metricFloat(item)
		if err != nil {
			return nil, err
		}
		limit := limits[key]
		if limit <= 0 || usage <= limit {
			continue
		}
		product := metricProduct(item)
		response.Incidents = append(response.Incidents, Overage{
			Location: product,
			Product:  product,
			Unit:     item.Metric["unitOfMeasureType"],
			Usage:    usage,
			Limit:    limit,
			Value:    usage - limit,
		})
	}
	response.ActiveIncidents = len(response.Incidents)

	return response, nil
}

func metricLocation(item prometheus.MetricValue) string {
	return item.Metric["location"]
}

func metricProduct(item prometheus.MetricValue) string {
	if product := item.Metric["name"]; product != "" {
		return product
	}
	if product := item.Metric["product"]; product != "" {
		return product
	}
	return metricLocation(item)
}

func metricKey(item prometheus.MetricValue) string {
	product := metricProduct(item)
	if product == "" {
		return ""
	}
	return product + "|" + item.Metric["grouping"] + "|" + item.Metric["unitOfMeasureType"]
}

func metricFloat(item prometheus.MetricValue) (float64, error) {
	if len(item.Value) != 2 {
		return 0, fmt.Errorf("unexpected prometheus value shape")
	}

	switch value := item.Value[1].(type) {
	case string:
		return strconv.ParseFloat(value, 64)
	case float64:
		return value, nil
	default:
		return 0, fmt.Errorf("unexpected prometheus value type %T", value)
	}
}

func utilizationStatus(utilization float64) string {
	switch {
	case utilization > 90:
		return "critical"
	case utilization > 75:
		return "warning"
	default:
		return "healthy"
	}
}
