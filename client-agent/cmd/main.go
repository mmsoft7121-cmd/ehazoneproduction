package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"client-agent/internal/auth"
	"client-agent/internal/config"
	"client-agent/internal/device"
	"client-agent/internal/logger"
	"client-agent/internal/updater"
	"client-agent/internal/wireguard"
)

func main() {
	if len(os.Args) < 2 {
		usage()
		os.Exit(2)
	}

	cmd := os.Args[1]
	switch cmd {
	case "login":
		if err := runLogin(os.Args[2:]); err != nil {
			fmt.Fprintf(os.Stderr, "login failed: %v\n", err)
			os.Exit(1)
		}
	case "status":
		if err := runStatus(); err != nil {
			fmt.Fprintf(os.Stderr, "status failed: %v\n", err)
			os.Exit(1)
		}
	case "reconnect":
		if err := runReconnect(os.Args[2:]); err != nil {
			fmt.Fprintf(os.Stderr, "reconnect failed: %v\n", err)
			os.Exit(1)
		}
	default:
		usage()
		os.Exit(2)
	}
}

func usage() {
	fmt.Println("Usage:")
	fmt.Println("  client-agent login [-email user@example.com] [-password secret] [-site-id site-id] [-name device-name]")
	fmt.Println("  client-agent status")
	fmt.Println("  client-agent reconnect [-email user@example.com]")
}

func runLogin(args []string) error {
	fs := flag.NewFlagSet("login", flag.ContinueOnError)
	email := fs.String("email", os.Getenv("EHA_AGENT_EMAIL"), "user email")
	password := fs.String("password", os.Getenv("EHA_AGENT_PASSWORD"), "user password")
	siteID := fs.String("site-id", os.Getenv("EHA_AGENT_SITE_ID"), "site id")
	deviceName := fs.String("name", os.Getenv("EHA_AGENT_DEVICE_NAME"), "device name")
	if err := fs.Parse(args); err != nil {
		return err
	}

	baseURL := serverURL()
	log := logger.New(baseURL)
	authClient := auth.NewClient(baseURL, log)
	devClient := device.NewClient(baseURL, log)
	cfgClient := config.NewClient(baseURL, log)
	wgCtl := wireguard.NewController(log)
	ctx := context.Background()

	token, err := resolveToken(ctx, authClient, *email, *password)
	if err != nil {
		return err
	}

	kp, err := devClient.EnsureKeyPair(ctx)
	if err != nil {
		return err
	}

	devInfo, err := devClient.LoadLastDevice()
	if err != nil || devInfo == nil {
		if *siteID == "" {
			return errors.New("site id required for first registration (set -site-id or EHA_AGENT_SITE_ID)")
		}
		devInfo, err = devClient.RegisterDevice(ctx, token, kp.PublicKey, *siteID, *deviceName)
		if err != nil {
			return err
		}
		log.Info("device_registered", map[string]any{"device_id": devInfo.ID, "site_id": devInfo.SiteID, "name": *deviceName})
	}

	cfgText, err := cfgClient.FetchAndDecrypt(ctx, token, devInfo.ID)
	if err != nil {
		return err
	}

	if err := wgCtl.ApplyAndRestart(ctx, cfgText); err != nil {
		return err
	}

	runBackgroundUpdater(log, cfgClient, wgCtl, token, devInfo.ID)
	return nil
}

func runReconnect(args []string) error {
	fs := flag.NewFlagSet("reconnect", flag.ContinueOnError)
	email := fs.String("email", os.Getenv("EHA_AGENT_EMAIL"), "user email")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if *email == "" {
		return errors.New("email required to load stored token (set -email or EHA_AGENT_EMAIL)")
	}

	baseURL := serverURL()
	log := logger.New(baseURL)
	authClient := auth.NewClient(baseURL, log)
	devClient := device.NewClient(baseURL, log)
	cfgClient := config.NewClient(baseURL, log)
	wgCtl := wireguard.NewController(log)
	ctx := context.Background()

	token, err := authClient.LoadToken(*email)
	if err != nil {
		return fmt.Errorf("failed to load stored token: %w", err)
	}
	devInfo, err := devClient.LoadLastDevice()
	if err != nil {
		return fmt.Errorf("failed to load cached device: %w", err)
	}

	cfgText, err := cfgClient.FetchAndDecrypt(ctx, token, devInfo.ID)
	if err != nil {
		return err
	}
	if err := wgCtl.ApplyAndRestart(ctx, cfgText); err != nil {
		return err
	}
	log.Info("reconnect_success", map[string]any{"device_id": devInfo.ID})
	return nil
}

func runStatus() error {
	baseURL := serverURL()
	log := logger.New(baseURL)
	wgCtl := wireguard.NewController(log)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	status, err := wgCtl.Status(ctx)
	if err != nil {
		return err
	}
	fmt.Println(status)
	return nil
}

func resolveToken(ctx context.Context, authClient *auth.Client, email, password string) (string, error) {
	if email == "" {
		return "", errors.New("email required for login (set -email or EHA_AGENT_EMAIL)")
	}

	if password == "" {
		token, err := authClient.LoadToken(email)
		if err == nil && token != "" {
			return token, nil
		}

		pw, err := readPasswordFromStdin()
		if err != nil {
			return "", err
		}
		password = pw
	}

	return authClient.Login(ctx, email, password)
}

func readPasswordFromStdin() (string, error) {
	fmt.Print("Password: ")
	reader := bufio.NewReader(os.Stdin)
	pw, err := reader.ReadString('\n')
	if err != nil {
		return "", err
	}
	pw = strings.TrimSpace(pw)
	if pw == "" {
		return "", errors.New("password cannot be empty")
	}
	return pw, nil
}

func runBackgroundUpdater(
	log *logger.Logger,
	cfgClient *config.Client,
	wgCtl *wireguard.Controller,
	token string,
	deviceID string,
) {
	interval := refreshInterval()
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	log.Info("agent_started", map[string]any{"device_id": deviceID, "refresh_interval": interval.String()})
	updater.Start(ctx, cfgClient, wgCtl, log, token, deviceID, interval)
	log.Info("agent_stopped", map[string]any{"device_id": deviceID})
}

func serverURL() string {
	if url := os.Getenv("EHA_AGENT_SERVER_URL"); url != "" {
		return strings.TrimRight(url, "/")
	}
	return "http://127.0.0.1:4001"
}

func refreshInterval() time.Duration {
	raw := os.Getenv("EHA_AGENT_REFRESH_INTERVAL")
	if raw == "" {
		return 30 * time.Second
	}
	d, err := time.ParseDuration(raw)
	if err != nil || d < 5*time.Second {
		return 30 * time.Second
	}
	return d
}
