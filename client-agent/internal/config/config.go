package config

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"client-agent/internal/logger"
)

// Client fetches and decrypts WireGuard configuration from the server.
type Client struct {
	baseURL string
	log     *logger.Logger
	http    *http.Client
}

// NewClient creates a new config client.
func NewClient(baseURL string, log *logger.Logger) *Client {
	return &Client{
		baseURL: baseURL,
		log:     log,
		http: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// Response represents the config response from the server.
// It supports both plaintext and encrypted payloads.
type Response struct {
	PlainConfig     string `json:"config,omitempty"`
	EncryptedConfig string `json:"encrypted_config,omitempty"`
	Nonce           string `json:"nonce,omitempty"`
}

// FetchAndDecrypt retrieves and decrypts the WireGuard config for a device.
// Encryption key management is deployment-specific and should be integrated here.
func (c *Client) FetchAndDecrypt(ctx context.Context, jwtToken, deviceID string) (string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+"/agent/config?deviceId="+deviceID, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+jwtToken)

	resp, err := c.http.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", errors.New("config: fetch failed with status " + resp.Status)
	}

	var cr Response
	if err := json.NewDecoder(resp.Body).Decode(&cr); err != nil {
		return "", err
	}

	if cr.PlainConfig != "" {
		return cr.PlainConfig, nil
	}

	if cr.EncryptedConfig == "" {
		return "", errors.New("config: empty response")
	}

	key, err := c.loadEncryptionKey()
	if err != nil {
		return "", err
	}

	return decryptConfig(cr.EncryptedConfig, cr.Nonce, key)
}

// decryptConfig decrypts AES-GCM encoded configuration.
func decryptConfig(encB64, nonceB64 string, key []byte) (string, error) {
	ciphertext, err := base64.StdEncoding.DecodeString(encB64)
	if err != nil {
		return "", err
	}
	nonce, err := base64.StdEncoding.DecodeString(nonceB64)
	if err != nil {
		return "", err
	}

	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	plain, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", err
	}
	return string(plain), nil
}

// loadEncryptionKey loads the local symmetric key for config decryption.
// This is intentionally left deployment-specific as it depends on your server design.
func (c *Client) loadEncryptionKey() ([]byte, error) {
	// Example: read key from protected file for proof-of-concept.
	// In production, store this in a secure keystore or derive it via a key exchange.
	dir, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}
	path := filepath.Join(dir, "ehazone", "config.key")
	key, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	key = bytes.TrimSpace(key)
	if len(key) != 32 {
		return nil, errors.New("config: expected 32-byte AES key")
	}
	return key, nil
}

