package config

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"client-agent/internal/logger"
)

// Client fetches device configuration from the control plane.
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

type serverDeviceConfig struct {
	Device struct {
		VpnIP string `json:"vpnIp"`
	} `json:"device"`
	Gateway struct {
		Endpoint   string `json:"endpoint"`
		ListenPort int    `json:"listenPort"`
		PublicKey  string `json:"publicKey"`
	} `json:"gateway"`
	AllowedIPs []string `json:"allowedIps"`
	DNSServers []string `json:"dnsServers"`
}

// FetchAndDecrypt fetches config and renders a local WireGuard config.
// Decryption is no longer needed because the current server returns structured config data.
func (c *Client) FetchAndDecrypt(ctx context.Context, jwtToken, deviceID string) (string, error) {
	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		c.baseURL+"/api/devices/config/"+deviceID,
		nil,
	)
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

	var wrapped struct {
		Success bool             `json:"success"`
		Data    serverDeviceConfig `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&wrapped); err != nil {
		return "", err
	}
	if !wrapped.Success {
		return "", errors.New("config: server returned unsuccessful response")
	}

	privateKey, err := loadLocalPrivateKey()
	if err != nil {
		return "", err
	}

	return renderWireGuardConfig(privateKey, wrapped.Data), nil
}

func renderWireGuardConfig(privateKey string, cfg serverDeviceConfig) string {
	dns := "1.1.1.1, 8.8.8.8"
	if len(cfg.DNSServers) > 0 {
		dns = strings.Join(cfg.DNSServers, ", ")
	}

	allowed := "0.0.0.0/0"
	if len(cfg.AllowedIPs) > 0 {
		allowed = strings.Join(cfg.AllowedIPs, ", ")
	}

	endpoint := cfg.Gateway.Endpoint
	if !strings.Contains(endpoint, ":") {
		endpoint = fmt.Sprintf("%s:%d", endpoint, cfg.Gateway.ListenPort)
	}

	return fmt.Sprintf(`# EHAZone client config
[Interface]
PrivateKey = %s
Address = %s/32
DNS = %s

[Peer]
PublicKey = %s
AllowedIPs = %s
Endpoint = %s
PersistentKeepalive = 25
`, privateKey, cfg.Device.VpnIP, dns, cfg.Gateway.PublicKey, allowed, endpoint)
}

func loadLocalPrivateKey() (string, error) {
	dir, err := keyDir()
	if err != nil {
		return "", err
	}
	path := filepath.Join(dir, "wg_private.key")
	key, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(string(key)), nil
}

func keyDir() (string, error) {
	if runtime.GOOS == "windows" {
		base := os.Getenv("ProgramData")
		if base == "" {
			base = `C:\ProgramData`
		}
		return filepath.Join(base, "EHAZone", "Agent"), nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".ehazone", "agent"), nil
}
