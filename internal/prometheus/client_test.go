package prometheus

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestQueryReturnsResult(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/v1/query" {
			t.Fatalf("path = %q, want /api/v1/query", r.URL.Path)
		}
		if r.URL.Query().Get("query") != "up" {
			t.Fatalf("query = %q, want up", r.URL.Query().Get("query"))
		}
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"success","data":{"resultType":"vector","result":[{"metric":{"job":"prometheus"},"value":[1716900000,"1"]}]}}`))
	}))
	defer server.Close()

	result, err := NewClient(server.URL).Query(context.Background(), "up")
	if err != nil {
		t.Fatalf("Query returned error: %v", err)
	}
	if result.Status != "success" {
		t.Fatalf("Status = %q, want success", result.Status)
	}
	if len(result.Data.Result) != 1 {
		t.Fatalf("result length = %d, want 1", len(result.Data.Result))
	}
}

func TestQueryReturnsErrorForNon200(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "unavailable", http.StatusServiceUnavailable)
	}))
	defer server.Close()

	if _, err := NewClient(server.URL).Query(context.Background(), "up"); err == nil {
		t.Fatal("Query returned nil error for non-200 response")
	}
}

func TestQueryReturnsPrometheusError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"error","error":"bad query"}`))
	}))
	defer server.Close()

	if _, err := NewClient(server.URL).Query(context.Background(), "bad"); err == nil {
		t.Fatal("Query returned nil error for Prometheus error response")
	}
}

func TestQueryReturnsErrorForBadJSON(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`not-json`))
	}))
	defer server.Close()

	if _, err := NewClient(server.URL).Query(context.Background(), "up"); err == nil {
		t.Fatal("Query returned nil error for bad JSON")
	}
}
