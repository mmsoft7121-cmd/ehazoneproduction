package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/zalando/go-keyring"

	"client-agent/internal/logger"
)

// Client handles JWT-based authentication with the control plane.
type Client struct {
	baseURL string
	http    *http.Client
	log     *logger.Logger
}

// tokenServiceName is the keyring namespace for storing JWT tokens.
const tokenServiceName = "ehazone-client-agent-token"

// NewClient creates a new auth client.
func NewClient(baseURL string, log *logger.Logger) *Client {
	return &Client{
		baseURL: baseURL,
		http: &http.Client{
			Timeout: 10 * time.Second,
		},
		log: log,
	}
}

// LoginRequest represents credentials sent to the server.
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginResponse contains the JWT returned by the server.
type LoginResponse struct {
	Success bool `json:"success"`
	Data    struct {
		AccessToken string `json:"accessToken"`
	} `json:"data"`
}

// Login authenticates the user and securely stores the JWT using the OS keyring.
func (c *Client) Login(ctx context.Context, email, password string) (string, error) {
	payload := LoginRequest{Email: email, Password: password}
	body, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/api/auth/login", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", errors.New("auth: login failed with status " + resp.Status)
	}

	var lr LoginResponse
	if err := json.NewDecoder(resp.Body).Decode(&lr); err != nil {
		return "", err
	}
	if !lr.Success || lr.Data.AccessToken == "" {
		return "", errors.New("auth: empty token returned")
	}

	if err := keyring.Set(tokenServiceName, email, lr.Data.AccessToken); err != nil {
		c.log.Warn("token_store_error", err)
	}

	c.log.Info("login_success", map[string]any{"email": email})
	return lr.Data.AccessToken, nil
}

// LoadToken loads a stored JWT for the given email, if present.
func (c *Client) LoadToken(email string) (string, error) {
	token, err := keyring.Get(tokenServiceName, email)
	if errors.Is(err, keyring.ErrNotFound) {
		return "", errors.New("auth: token not found")
	}
	return token, err
}
