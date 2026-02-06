package wireguard

import (
	"bytes"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"client-agent/internal/logger"
)

// Controller manages WireGuard tunnel lifecycle using wg-quick.
type Controller struct {
	iface string
	log   *logger.Logger
}

// NewController creates a controller for a default interface name.
func NewController(log *logger.Logger) *Controller {
	iface := os.Getenv("EHA_AGENT_WG_IFACE")
	if iface == "" {
		iface = "ehazone0"
	}
	return &Controller{
		iface: iface,
		log:   log,
	}
}

// configPath returns OS-appropriate path for the WireGuard config file.
func (c *Controller) configPath() (string, error) {
	if override := os.Getenv("EHA_AGENT_WG_CONFIG_PATH"); override != "" {
		return override, nil
	}
	if runtime.GOOS == "windows" {
		base := os.Getenv("ProgramData")
		if base == "" {
			base = `C:\ProgramData`
		}
		return filepath.Join(base, "WireGuard", fmt.Sprintf("%s.conf", c.iface)), nil
	}
	return filepath.Join("/etc/wireguard", fmt.Sprintf("%s.conf", c.iface)), nil
}

// ApplyAndStart writes the config atomically and brings the interface up.
func (c *Controller) ApplyAndStart(ctx context.Context, configText string) error {
	path, err := c.configPath()
	if err != nil {
		return err
	}

	if err := writeAtomic(path, []byte(configText)); err != nil {
		return err
	}

	if err := c.runWgQuick(ctx, "up"); err != nil {
		return err
	}

	c.log.Info("wg_started", map[string]any{"iface": c.iface})
	return nil
}

// ApplyAndRestart updates config and restarts interface.
func (c *Controller) ApplyAndRestart(ctx context.Context, configText string) error {
	path, err := c.configPath()
	if err != nil {
		return err
	}
	if err := writeAtomic(path, []byte(configText)); err != nil {
		return err
	}
	_ = c.runWgQuick(ctx, "down")
	if err := c.runWgQuick(ctx, "up"); err != nil {
		return err
	}
	c.log.Info("wg_restarted", map[string]any{"iface": c.iface})
	return nil
}

// Status returns a textual summary of wg show output for the interface.
func (c *Controller) Status(ctx context.Context) (string, error) {
	cmd := exec.CommandContext(ctx, "wg", "show", c.iface)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("wg show failed: %w (%s)", err, string(out))
	}
	return string(out), nil
}

// runWgQuick executes wg-quick up/down for the configured interface.
func (c *Controller) runWgQuick(ctx context.Context, action string) error {
	cmd := exec.CommandContext(ctx, "wg-quick", action, c.iface)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("wg-quick %s failed: %w (%s)", action, err, string(out))
	}
	return nil
}

// writeAtomic writes data to a temporary file then renames it into place to avoid partial configs.
func writeAtomic(path string, data []byte) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

