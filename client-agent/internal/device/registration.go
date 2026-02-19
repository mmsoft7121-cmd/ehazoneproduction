package device

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
	"net/http"

	"client-agent/internal/logger"
)

// KeyPair holds a WireGuard public/private key pair.
type KeyPair struct {
	PrivateKey string
	PublicKey  string
}

// DeviceInfo represents the minimal device metadata returned by the server.
type DeviceInfo struct {
	ID     string `json:"id"`
	SiteID string `json:"siteId"`
	VpnIP  string `json:"vpnIp"`
}

// Client manages device keypair and registration lifecycle.
type Client struct {
	baseURL string
	log     *logger.Logger
}

// NewClient creates a new device client.
func NewClient(baseURL string, log *logger.Logger) *Client {
	return &Client{
		baseURL: baseURL,
		log:     log,
	}
}

// keyDir returns an OS-appropriate directory for storing keys.
func keyDir() (string, error) {
	if runtime.GOOS == "windows" {
		base := os.Getenv("ProgramData")
		if base == "" {
			return "", errors.New("device: ProgramData not set")
		}
		return filepath.Join(base, "EHAZone", "Agent"), nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".ehazone", "agent"), nil
}

// EnsureKeyPair loads or generates a WireGuard key pair.
// It prefers using the system wg binary so keys match WireGuard expectations.
func (c *Client) EnsureKeyPair(ctx context.Context) (*KeyPair, error) {
	dir, err := keyDir()
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}

	privPath := filepath.Join(dir, "wg_private.key")
	pubPath := filepath.Join(dir, "wg_public.key")

	privBytes, errPriv := os.ReadFile(privPath)
	pubBytes, errPub := os.ReadFile(pubPath)
	if errPriv == nil && errPub == nil {
		return &KeyPair{
			PrivateKey: string(bytes.TrimSpace(privBytes)),
			PublicKey:  string(bytes.TrimSpace(pubBytes)),
		}, nil
	}

	priv, pub, err := generateWireGuardKeyPair(ctx)
	if err != nil {
		return nil, err
	}

	if err := os.WriteFile(privPath, []byte(priv+"\n"), 0o600); err != nil {
		return nil, err
	}
	if err := os.WriteFile(pubPath, []byte(pub+"\n"), 0o644); err != nil {
		return nil, err
	}

	c.log.Info("device_keys_created", map[string]any{"path": dir})

	return &KeyPair{PrivateKey: priv, PublicKey: pub}, nil
}

// generateWireGuardKeyPair runs wg and wg pubkey to generate keys.
func generateWireGuardKeyPair(ctx context.Context) (string, string, error) {
	privCmd := exec.CommandContext(ctx, "wg", "genkey")
	privOut, err := privCmd.Output()
	if err != nil {
		return "", "", fmt.Errorf("wg genkey failed: %w", err)
	}
	priv := string(bytes.TrimSpace(privOut))

	pubCmd := exec.CommandContext(ctx, "wg", "pubkey")
	pubCmd.Stdin = bytes.NewReader(append([]byte(priv), '\n'))
	pubOut, err := pubCmd.Output()
	if err != nil {
		return "", "", fmt.Errorf("wg pubkey failed: %w", err)
	}
	pub := string(bytes.TrimSpace(pubOut))
	return priv, pub, nil
}

// RegisterDeviceRequest is the payload sent to the server.
type RegisterDeviceRequest struct {
	PublicKey string `json:"publicKey"`
	SiteID    string `json:"siteId,omitempty"`
	Name      string `json:"name,omitempty"`
}

// RegisterDevice registers the device with the control plane.
func (c *Client) RegisterDevice(ctx context.Context, jwtToken, publicKey, siteID, name string) (*DeviceInfo, error) {
	payload := RegisterDeviceRequest{PublicKey: publicKey, SiteID: siteID, Name: name}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	req, err := httpRequestWithAuth(ctx, c.baseURL+"/api/devices/register", jwtToken, body)
	if err != nil {
		return nil, err
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusCreated {
		return nil, fmt.Errorf("device register failed: %s", resp.Status)
	}

	var wrapped struct {
		Success bool       `json:"success"`
		Data    DeviceInfo `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&wrapped); err != nil {
		return nil, err
	}
	info := wrapped.Data

	if err := c.saveLastDevice(info); err != nil {
		c.log.Warn("device_cache_error", err)
	}

	return &info, nil
}

// saveLastDevice persists last registered device info for reconnects.
func (c *Client) saveLastDevice(info DeviceInfo) error {
	dir, err := keyDir()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	path := filepath.Join(dir, "device.json")
	data, err := json.MarshalIndent(info, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(path, data, 0o600)
}

// LoadLastDevice loads last registered device info.
func (c *Client) LoadLastDevice() (*DeviceInfo, error) {
	dir, err := keyDir()
	if err != nil {
		return nil, err
	}
	path := filepath.Join(dir, "device.json")
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var info DeviceInfo
	if err := json.Unmarshal(data, &info); err != nil {
		return nil, err
	}
	return &info, nil
}

// httpRequestWithAuth is a small helper to create an authenticated POST request.
func httpRequestWithAuth(ctx context.Context, url, jwtToken string, body []byte) (*http.Request, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+jwtToken)
	return req, nil
}
