package config

import (
	"os"

	"gopkg.in/yaml.v3"
)

type Config struct {
	PrometheusURL string `yaml:"prometheus_url"`
	Port          string `yaml:"port"`
	Environment   string `yaml:"environment"`
	LogLevel      string `yaml:"log_level"`
}

func Load(filepath string) (*Config, error) {
	cfg := &Config{
		PrometheusURL: "http://localhost:9090",
		Port:          "8080",
		Environment:   "development",
		LogLevel:      "info",
	}

	// Try to load from file if it exists
	data, err := os.ReadFile(filepath)
	if err != nil {
		// File doesn't exist, use defaults
		if os.IsNotExist(err) {
			return cfg, nil
		}
		return nil, err
	}

	if err := yaml.Unmarshal(data, cfg); err != nil {
		return nil, err
	}

	return cfg, nil
}
