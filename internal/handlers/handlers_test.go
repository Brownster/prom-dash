package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"prometheus-dashboard/internal/config"
	"prometheus-dashboard/internal/prometheus"
)

type fakePrometheus struct {
	results map[string]*prometheus.QueryResult
	err     error
	queries []string
}

func (f *fakePrometheus) Query(ctx context.Context, query string) (*prometheus.QueryResult, error) {
	f.queries = append(f.queries, query)
	if f.err != nil {
		return nil, f.err
	}
	return f.results[query], nil
}

func TestHealth(t *testing.T) {
	handler := New(&fakePrometheus{}, &config.Config{})
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	rec := httptest.NewRecorder()

	handler.Health(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", rec.Code, http.StatusOK)
	}

	var body map[string]string
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body["status"] != "healthy" {
		t.Fatalf("status body = %q, want healthy", body["status"])
	}
	if body["time"] == "" {
		t.Fatal("time body is empty")
	}
}

func TestTokenUsageMapsPrometheusData(t *testing.T) {
	fake := &fakePrometheus{
		results: map[string]*prometheus.QueryResult{
			billingUsageQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "32000"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "30000"),
				billingMetric("Genesys Cloud BYOC Cloud", "resource", "unit", "1"),
			),
			billingLimitQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "40000"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "50000"),
			),
			billingOveragePriceQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "0.616"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "82.8"),
			),
			billingOverviewQuery: overviewResult(),
		},
	}
	handler := New(fake, &config.Config{})
	req := httptest.NewRequest(http.MethodGet, "/api/metrics/token-usage", nil)
	rec := httptest.NewRecorder()

	handler.TokenUsage(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d: %s", rec.Code, http.StatusOK, rec.Body.String())
	}

	var body TokenUsageResponse
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}

	if body.Summary.TotalUsage != 62000 {
		t.Fatalf("TotalUsage = %v, want 62000", body.Summary.TotalUsage)
	}
	if body.Summary.TotalLimit != 90000 {
		t.Fatalf("TotalLimit = %v, want 90000", body.Summary.TotalLimit)
	}
	if body.Summary.ActiveLocations != 3 {
		t.Fatalf("ActiveLocations = %d, want 3", body.Summary.ActiveLocations)
	}
	if body.Summary.UsageOnlyItems != 1 {
		t.Fatalf("UsageOnlyItems = %d, want 1", body.Summary.UsageOnlyItems)
	}
	if body.Overview.Currency != "EUR" {
		t.Fatalf("Currency = %q, want EUR", body.Overview.Currency)
	}
	if body.Locations[0].Product != "AI Experience Tokens Concurrent" {
		t.Fatalf("first product = %q, want AI Experience Tokens Concurrent", body.Locations[0].Product)
	}
	if len(body.UsageOnly) != 1 || body.UsageOnly[0].Product != "Genesys Cloud BYOC Cloud" {
		t.Fatalf("usage only = %+v, want BYOC Cloud", body.UsageOnly)
	}
	if body.UsageOnly[0].Status != "usage_only" {
		t.Fatalf("usage only status = %q, want usage_only", body.UsageOnly[0].Status)
	}
	if body.Locations[0].Utilization != 80 {
		t.Fatalf("AI token utilization = %v, want 80", body.Locations[0].Utilization)
	}
	if body.Locations[0].Status != "warning" {
		t.Fatalf("AI token status = %q, want warning", body.Locations[0].Status)
	}
	if body.Locations[1].Status != "healthy" {
		t.Fatalf("CX 3 status = %q, want healthy", body.Locations[1].Status)
	}
}

func TestTokenUsageReturnsPrometheusError(t *testing.T) {
	handler := New(&fakePrometheus{err: errors.New("prometheus unavailable")}, &config.Config{})
	req := httptest.NewRequest(http.MethodGet, "/api/metrics/token-usage", nil)
	rec := httptest.NewRecorder()

	handler.TokenUsage(rec, req)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want %d", rec.Code, http.StatusInternalServerError)
	}
}

func TestOveragesMapsPrometheusData(t *testing.T) {
	fake := &fakePrometheus{
		results: map[string]*prometheus.QueryResult{
			billingUsageQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "45000"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "49000"),
			),
			billingLimitQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "40000"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "50000"),
			),
			billingOveragePriceQuery: queryResult(
				billingMetric("AI Experience Tokens Concurrent", "rollup", "token", "0.616"),
				billingMetric("Genesys Cloud CX 3 Concurrent", "billable-app-concurrent-license", "user", "82.8"),
			),
			billingOverviewQuery: overviewResult(),
		},
	}
	handler := New(fake, &config.Config{})
	req := httptest.NewRequest(http.MethodGet, "/api/metrics/overages", nil)
	rec := httptest.NewRecorder()

	handler.Overages(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d: %s", rec.Code, http.StatusOK, rec.Body.String())
	}

	var body OveragesResponse
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.ActiveIncidents != 1 {
		t.Fatalf("ActiveIncidents = %d, want 1", body.ActiveIncidents)
	}
	if body.Incidents[0].Product != "AI Experience Tokens Concurrent" || body.Incidents[0].Value != 5000 {
		t.Fatalf("first incident = %+v", body.Incidents[0])
	}
	if body.Incidents[0].EstimatedOverageCost != 3080 {
		t.Fatalf("estimated cost = %v, want 3080", body.Incidents[0].EstimatedOverageCost)
	}
	if body.EstimatedOverageCost != 3080 {
		t.Fatalf("total estimated cost = %v, want 3080", body.EstimatedOverageCost)
	}
}

func queryResult(values ...prometheus.MetricValue) *prometheus.QueryResult {
	return &prometheus.QueryResult{
		Status: "success",
		Data: prometheus.QueryData{
			ResultType: "vector",
			Result:     values,
		},
	}
}

func billingMetric(name string, grouping string, unit string, value string) prometheus.MetricValue {
	return prometheus.MetricValue{
		Metric: map[string]string{
			"name":              name,
			"grouping":          grouping,
			"unitOfMeasureType": unit,
			"partNumber":        "part-" + name,
			"bundleQuantity":    "1",
		},
		Value: [2]interface{}{float64(1716900000), value},
	}
}

func overviewResult() *prometheus.QueryResult {
	return queryResult(prometheus.MetricValue{
		Metric: map[string]string{
			"billingPeriodStartDate": "2026-05-25 00:00:00",
			"billingPeriodEndDate":   "2026-06-24 23:59:59",
			"currency":               "EUR",
			"subscriptionType":       "PREPAY",
		},
		Value: [2]interface{}{float64(1716900000), "1"},
	})
}
