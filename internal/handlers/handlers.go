package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	"prometheus-dashboard/internal/config"
	"prometheus-dashboard/internal/prometheus"
)

const (
	billingUsageQuery        = "genesys_cloud_trusteebilling_usage_quantity"
	billingLimitQuery        = "genesys_cloud_trusteebilling_prepay_quantity"
	billingOveragePriceQuery = "genesys_cloud_trusteebilling_overage_price"
	billingOverviewQuery     = "genesys_cloud_trusteebilling_overview"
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
	Overview  BillingOverview   `json:"overview"`
}

type TokenUsageSummary struct {
	TotalUsage            float64 `json:"totalUsage"`
	TotalLimit            float64 `json:"totalLimit"`
	CapacityUsed          float64 `json:"capacityUsed"`
	ActiveLocations       int     `json:"activeLocations"`
	UsageOnlyItems        int     `json:"usageOnlyItems"`
	EstimatedOverageCost  float64 `json:"estimatedOverageCost"`
	ItemsNeedingAttention int     `json:"itemsNeedingAttention"`
}

type LocationUsage struct {
	ID                   string  `json:"id"`
	Location             string  `json:"location"`
	Product              string  `json:"product"`
	Unit                 string  `json:"unit"`
	Grouping             string  `json:"grouping"`
	PartNumber           string  `json:"partNumber"`
	Usage                float64 `json:"usage"`
	Limit                float64 `json:"limit"`
	Utilization          float64 `json:"utilization"`
	OverageUnitPrice     float64 `json:"overageUnitPrice"`
	EstimatedOverageCost float64 `json:"estimatedOverageCost"`
	Status               string  `json:"status"`
}

type BillingOverview struct {
	Currency               string `json:"currency"`
	BillingPeriodStartDate string `json:"billingPeriodStartDate"`
	BillingPeriodEndDate   string `json:"billingPeriodEndDate"`
	SubscriptionType       string `json:"subscriptionType"`
}

type OveragesResponse struct {
	ActiveIncidents      int             `json:"activeIncidents"`
	EstimatedOverageCost float64         `json:"estimatedOverageCost"`
	Overview             BillingOverview `json:"overview"`
	Incidents            []Overage       `json:"incidents"`
}

type Overage struct {
	ID                   string  `json:"id"`
	Location             string  `json:"location"`
	Product              string  `json:"product"`
	Unit                 string  `json:"unit"`
	Usage                float64 `json:"usage"`
	Limit                float64 `json:"limit"`
	Value                float64 `json:"value"`
	OverageUnitPrice     float64 `json:"overageUnitPrice"`
	EstimatedOverageCost float64 `json:"estimatedOverageCost"`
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
		writeServerError(w, "query billing usage", err)
		return
	}

	limitResult, err := h.prom.Query(ctx, billingLimitQuery)
	if err != nil {
		writeServerError(w, "query billing limits", err)
		return
	}

	priceResult, err := h.prom.Query(ctx, billingOveragePriceQuery)
	if err != nil {
		writeServerError(w, "query billing prices", err)
		return
	}

	overviewResult, err := h.prom.Query(ctx, billingOverviewQuery)
	if err != nil {
		writeServerError(w, "query billing overview", err)
		return
	}

	response := buildTokenUsageResponse(usageResult, limitResult, priceResult, overviewResult)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// Overages returns token overage alerts
func (h *Handler) Overages(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	usageResult, err := h.prom.Query(ctx, billingUsageQuery)
	if err != nil {
		writeServerError(w, "query billing usage", err)
		return
	}

	limitResult, err := h.prom.Query(ctx, billingLimitQuery)
	if err != nil {
		writeServerError(w, "query billing limits", err)
		return
	}

	priceResult, err := h.prom.Query(ctx, billingOveragePriceQuery)
	if err != nil {
		writeServerError(w, "query billing prices", err)
		return
	}

	overviewResult, err := h.prom.Query(ctx, billingOverviewQuery)
	if err != nil {
		writeServerError(w, "query billing overview", err)
		return
	}

	response := buildOveragesResponse(usageResult, limitResult, priceResult, overviewResult)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func buildTokenUsageResponse(usageResult, limitResult, priceResult, overviewResult *prometheus.QueryResult) *TokenUsageResponse {
	limits := make(map[string]float64)
	for _, item := range limitResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		value, err := metricFloat(item)
		if err != nil {
			log.Printf("skipping malformed billing limit series: %v", err)
			continue
		}
		limits[key] = value
	}

	prices := buildFloatMap(priceResult, "billing price")
	response := &TokenUsageResponse{
		Overview: buildBillingOverview(overviewResult),
	}
	for _, item := range usageResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		usage, err := metricFloat(item)
		if err != nil {
			log.Printf("skipping malformed billing usage series: %v", err)
			continue
		}
		limit := limits[key]
		utilization := 0.0
		if limit > 0 {
			utilization = usage / limit * 100
		}
		product := metricProduct(item)
		overageQuantity := maxFloat(usage-limit, 0)
		overagePrice := prices[key]
		estimatedOverageCost := overageQuantity * overagePrice

		row := LocationUsage{
			ID:                   key,
			Location:             product,
			Product:              product,
			Unit:                 item.Metric["unitOfMeasureType"],
			Grouping:             item.Metric["grouping"],
			PartNumber:           item.Metric["partNumber"],
			Usage:                usage,
			Limit:                limit,
			Utilization:          utilization,
			OverageUnitPrice:     overagePrice,
			EstimatedOverageCost: estimatedOverageCost,
			Status:               utilizationStatus(utilization),
		}

		if limit <= 0 {
			row.Status = "usage_only"
			response.UsageOnly = append(response.UsageOnly, row)
		} else {
			response.Locations = append(response.Locations, row)
			response.Summary.TotalUsage += usage
			response.Summary.TotalLimit += limit
			response.Summary.EstimatedOverageCost += estimatedOverageCost
			if usage > limit {
				response.Summary.ItemsNeedingAttention++
			}
		}
	}

	response.Summary.ActiveLocations = len(response.Locations) + len(response.UsageOnly)
	response.Summary.UsageOnlyItems = len(response.UsageOnly)
	if response.Summary.TotalLimit > 0 {
		response.Summary.CapacityUsed = response.Summary.TotalUsage / response.Summary.TotalLimit * 100
	}

	return response
}

func buildOveragesResponse(usageResult, limitResult, priceResult, overviewResult *prometheus.QueryResult) *OveragesResponse {
	limits := make(map[string]float64)
	for _, item := range limitResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		value, err := metricFloat(item)
		if err != nil {
			log.Printf("skipping malformed billing limit series: %v", err)
			continue
		}
		limits[key] = value
	}

	prices := buildFloatMap(priceResult, "billing price")
	response := &OveragesResponse{
		Overview: buildBillingOverview(overviewResult),
	}
	for _, item := range usageResult.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		usage, err := metricFloat(item)
		if err != nil {
			log.Printf("skipping malformed billing usage series: %v", err)
			continue
		}
		limit := limits[key]
		if limit <= 0 || usage <= limit {
			continue
		}
		product := metricProduct(item)
		overageQuantity := usage - limit
		overagePrice := prices[key]
		estimatedOverageCost := overageQuantity * overagePrice
		response.Incidents = append(response.Incidents, Overage{
			ID:                   key,
			Location:             product,
			Product:              product,
			Unit:                 item.Metric["unitOfMeasureType"],
			Usage:                usage,
			Limit:                limit,
			Value:                overageQuantity,
			OverageUnitPrice:     overagePrice,
			EstimatedOverageCost: estimatedOverageCost,
		})
		response.EstimatedOverageCost += estimatedOverageCost
	}
	response.ActiveIncidents = len(response.Incidents)

	return response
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
	return product + "|" + item.Metric["grouping"] + "|" + item.Metric["unitOfMeasureType"] + "|" + item.Metric["partNumber"] + "|" + item.Metric["bundleQuantity"]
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

func buildFloatMap(result *prometheus.QueryResult, label string) map[string]float64 {
	values := make(map[string]float64)
	for _, item := range result.Data.Result {
		key := metricKey(item)
		if key == "" {
			continue
		}
		value, err := metricFloat(item)
		if err != nil {
			log.Printf("skipping malformed %s series: %v", label, err)
			continue
		}
		values[key] = value
	}
	return values
}

func buildBillingOverview(result *prometheus.QueryResult) BillingOverview {
	if len(result.Data.Result) == 0 {
		return BillingOverview{}
	}
	metric := result.Data.Result[0].Metric
	return BillingOverview{
		Currency:               metric["currency"],
		BillingPeriodStartDate: metric["billingPeriodStartDate"],
		BillingPeriodEndDate:   metric["billingPeriodEndDate"],
		SubscriptionType:       metric["subscriptionType"],
	}
}

func writeServerError(w http.ResponseWriter, operation string, err error) {
	log.Printf("%s: %v", operation, err)
	http.Error(w, "Could not load billing data", http.StatusInternalServerError)
}

func maxFloat(a, b float64) float64 {
	if a > b {
		return a
	}
	return b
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
