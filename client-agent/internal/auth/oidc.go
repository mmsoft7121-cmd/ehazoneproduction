package auth

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os/exec"
	"runtime"
	"strings"
)

// providerInfo represents one provider from /auth/providers.
type providerInfo struct {
	ID               string `json:"id"`
	Name             string `json:"name"`
	Type             string `json:"type"`
	Discovery        string `json:"discovery"`
	ClientID         string `json:"client_id"`
	RedirectTemplate string `json:"redirect_template"`
	Default          bool   `json:"default"`
}

// providersResponse wraps providers list.
type providersResponse struct {
	Providers []providerInfo `json:"providers"`
}

// LoginWithProvider performs OIDC (with PKCE) via system browser and exchanges id_token for internal JWT.
func (c *Client) LoginWithProvider(ctx context.Context, provider string) (string, error) {
	p, err := c.fetchProvider(provider)
	if err != nil {
		return "", err
	}
	if p.Type != "oidc" {
		return "", errors.New("auth: provider type must be oidc")
	}
	if p.ClientID == "" || p.Discovery == "" {
		return "", errors.New("auth: provider is not fully configured on server")
	}

	authzEndpoint, tokenEndpoint, err := c.discoverOIDCEndpoints(p.Discovery)
	if err != nil {
		return "", err
	}

	codeVerifier, codeChallenge, err := generatePKCE()
	if err != nil {
		return "", err
	}

	listener, redirectURI, err := startLoopback()
	if err != nil {
		return "", err
	}
	defer listener.Close()

	authURL := buildAuthURL(authzEndpoint, p.ClientID, redirectURI, codeChallenge)
	if err := openBrowser(authURL); err != nil {
		c.log.Warn("open_browser_failed", err)
	}

	codeCh := make(chan string, 1)
	var srv *http.Server
	srv = &http.Server{
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/callback" {
				http.NotFound(w, r)
				return
			}
			q := r.URL.Query()
			code := q.Get("code")
			if code == "" {
				http.Error(w, "missing code", http.StatusBadRequest)
				return
			}
			fmt.Fprintln(w, "Authentication successful. You may close this window.")
			codeCh <- code
			go srv.Shutdown(context.Background())
		}),
	}
	go srv.Serve(listener)

	var code string
	select {
	case <-ctx.Done():
		return "", ctx.Err()
	case code = <-codeCh:
	}

	idToken, err := c.exchangeCodeForIDToken(ctx, tokenEndpoint, p.ClientID, redirectURI, code, codeVerifier)
	if err != nil {
		return "", err
	}

	jwtToken, err := c.exchangeIdTokenForJWT(ctx, p.ID, idToken)
	if err != nil {
		return "", err
	}

	return jwtToken, nil
}

func (c *Client) fetchProvider(id string) (*providerInfo, error) {
	req, err := http.NewRequest(http.MethodGet, c.baseURL+"/api/auth/providers", nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var wrapped struct {
		Success bool              `json:"success"`
		Data    providersResponse `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&wrapped); err != nil {
		return nil, err
	}
	pr := wrapped.Data
	for _, p := range pr.Providers {
		if p.ID == id {
			return &p, nil
		}
	}
	return nil, errors.New("auth: provider not found")
}

func (c *Client) discoverOIDCEndpoints(issuer string) (authz, token string, err error) {
	u := issuer
	if u[len(u)-1] != '/' {
		u += "/"
	}
	resp, err := c.http.Get(u + ".well-known/openid-configuration")
	if err != nil {
		return "", "", err
	}
	defer resp.Body.Close()
	var d struct {
		AuthorizationEndpoint string `json:"authorization_endpoint"`
		TokenEndpoint         string `json:"token_endpoint"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&d); err != nil {
		return "", "", err
	}
	return d.AuthorizationEndpoint, d.TokenEndpoint, nil
}

func generatePKCE() (verifier, challenge string, err error) {
	buf := make([]byte, 32)
	if _, err = rand.Read(buf); err != nil {
		return "", "", err
	}
	verifier = base64.RawURLEncoding.EncodeToString(buf)
	h := sha256.Sum256([]byte(verifier))
	challenge = base64.RawURLEncoding.EncodeToString(h[:])
	return verifier, challenge, nil
}

func startLoopback() (net.Listener, string, error) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, "", err
	}
	addr := ln.Addr().(*net.TCPAddr)
	redirect := fmt.Sprintf("http://127.0.0.1:%d/callback", addr.Port)
	return ln, redirect, nil
}

func buildAuthURL(authzEndpoint, clientID, redirectURI, codeChallenge string) string {
	u, _ := url.Parse(authzEndpoint)
	q := u.Query()
	q.Set("response_type", "code")
	q.Set("client_id", clientID)
	q.Set("redirect_uri", redirectURI)
	q.Set("scope", "openid email profile")
	q.Set("code_challenge", codeChallenge)
	q.Set("code_challenge_method", "S256")
	u.RawQuery = q.Encode()
	return u.String()
}

func openBrowser(url string) error {
	switch runtime.GOOS {
	case "windows":
		return exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	case "darwin":
		return exec.Command("open", url).Start()
	default:
		return exec.Command("xdg-open", url).Start()
	}
}

func (c *Client) exchangeCodeForIDToken(ctx context.Context, tokenEndpoint, clientID, redirectURI, code, codeVerifier string) (string, error) {
	data := url.Values{}
	data.Set("grant_type", "authorization_code")
	data.Set("client_id", clientID)
	data.Set("code", code)
	data.Set("redirect_uri", redirectURI)
	data.Set("code_verifier", codeVerifier)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenEndpoint, strings.NewReader(data.Encode()))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := c.http.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("token exchange failed: %s", resp.Status)
	}
	var tr struct {
		IDToken string `json:"id_token"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&tr); err != nil {
		return "", err
	}
	if tr.IDToken == "" {
		return "", errors.New("no id_token in response")
	}
	return tr.IDToken, nil
}

func (c *Client) exchangeIdTokenForJWT(ctx context.Context, providerID, idToken string) (string, error) {
	body, _ := json.Marshal(map[string]string{
		"provider":  providerID,
		"id_token":  idToken,
	})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/api/auth/exchange", bytes.NewReader(body))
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
		return "", fmt.Errorf("exchange id_token failed: %s", resp.Status)
	}
	var wrapped struct {
		Success bool `json:"success"`
		Data    struct {
			AccessToken string `json:"accessToken"`
		} `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&wrapped); err != nil {
		return "", err
	}
	if !wrapped.Success || wrapped.Data.AccessToken == "" {
		return "", errors.New("empty jwt token")
	}
	return wrapped.Data.AccessToken, nil
}
