package updater

import (
	"context"
	"time"

	"client-agent/internal/config"
	"client-agent/internal/logger"
	"client-agent/internal/wireguard"
)

// Start launches a background loop that periodically refreshes config from the server
// and applies updates atomically to the WireGuard interface.
func Start(
	ctx context.Context,
	cfgClient *config.Client,
	wgCtl *wireguard.Controller,
	log *logger.Logger,
	jwtToken string,
	deviceID string,
	interval time.Duration,
) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			cfg, err := cfgClient.FetchAndDecrypt(ctx, jwtToken, deviceID)
			if err != nil {
				log.Warn("config_refresh_failed", err)
				continue
			}
			if err := wgCtl.ApplyAndRestart(ctx, cfg); err != nil {
				log.Warn("wg_restart_failed", err)
				continue
			}
			log.Info("config_refreshed", map[string]any{"device_id": deviceID})
		}
	}
}

