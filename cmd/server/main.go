package main

import (
	"context"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"prometheus-dashboard/internal/config"
	"prometheus-dashboard/internal/handlers"
	"prometheus-dashboard/internal/prometheus"
)

func main() {
	// Command line flags
	configFile := flag.String("config", "config.yaml", "Path to config file")
	port := flag.String("port", "", "Server port override")
	flag.Parse()

	// Load configuration
	cfg, err := config.Load(*configFile)
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}
	serverPort := cfg.Port
	if *port != "" {
		serverPort = *port
	}

	// Initialize Prometheus client
	promClient := prometheus.NewClient(cfg.PrometheusURL)

	// Initialize handlers with dependencies
	h := handlers.New(promClient, cfg)

	// Setup routes
	mux := http.NewServeMux()

	// API endpoints
	mux.HandleFunc("/api/health", h.Health)
	mux.HandleFunc("/api/metrics/token-usage", h.TokenUsage)
	mux.HandleFunc("/api/metrics/overages", h.Overages)
	mux.HandleFunc("/api/", http.NotFound)

	// Serve static frontend assets
	mux.Handle("/", spaHandler("frontend/dist"))

	// Start server
	server := &http.Server{
		Addr:         ":" + serverPort,
		Handler:      loggingMiddleware(mux),
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		log.Printf("Starting server on %s", server.Addr)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	<-sigChan
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Fatalf("Shutdown error: %v", err)
	}
}

// loggingMiddleware logs HTTP requests
func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.RequestURI, time.Since(start))
	})
}

func spaHandler(distDir string) http.Handler {
	fileServer := http.FileServer(http.Dir(distDir))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := filepath.Join(distDir, filepath.Clean(r.URL.Path))
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			fileServer.ServeHTTP(w, r)
			return
		}

		http.ServeFile(w, r, filepath.Join(distDir, "index.html"))
	})
}
