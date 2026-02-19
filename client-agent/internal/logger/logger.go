package logger

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

// Logger sends structured logs to the server and optionally stderr.
type Logger struct {
	baseURL string
	http    *http.Client
}

// New creates a new Logger.
func New(baseURL string) *Logger {
	return &Logger{
		baseURL: baseURL,
		http: &http.Client{
			Timeout: 5 * time.Second,
		},
	}
}

// Info sends an informational event.
func (l *Logger) Info(event string, fields map[string]any) {
	l.send("info", event, fields, nil)
}

// Warn sends a warning event.
func (l *Logger) Warn(event string, err error) {
	l.send("warn", event, nil, err)
}

// Error sends an error event.
func (l *Logger) Error(event string, err error) {
	l.send("error", event, nil, err)
}

// send builds and transmits a log payload.
func (l *Logger) send(level, event string, fields map[string]any, err error) {
	payload := map[string]any{
		"level":     level,
		"event":     event,
		"timestamp": time.Now().UTC().Format(time.RFC3339Nano),
	}
	if fields != nil {
		for k, v := range fields {
			payload[k] = v
		}
	}
	if err != nil {
		payload["error"] = err.Error()
	}

	data, _ := json.Marshal(payload)
	os.Stderr.Write(append(data, '\n'))

	go func() {
		req, e := http.NewRequest(http.MethodPost, l.baseURL+"/api/agent/logs", bytes.NewReader(data))
		if e != nil {
			return
		}
		req.Header.Set("Content-Type", "application/json")
		_, _ = l.http.Do(req)
	}()
}
