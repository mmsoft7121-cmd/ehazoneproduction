# EHAzone Production Deployment Guide

Comprehensive guide for deploying EHAzone in production environments.

## 📋 Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Architecture Overview](#architecture-overview)
3. [Infrastructure Setup](#infrastructure-setup)
4. [Database Setup](#database-setup)
5. [Backend Deployment](#backend-deployment)
6. [Gateway Deployment](#gateway-deployment)
7. [Client Agent Deployment](#client-agent-deployment)
8. [Security Configuration](#security-configuration)
9. [Monitoring & Alerting](#monitoring--alerting)
10. [Operational Procedures](#operational-procedures)
11. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

Before deploying to production:

- [ ] All environment variables validated and secured
- [ ] Database backed up and tested
- [ ] TLS/HTTPS certificates obtained
- [ ] Load balancer configured
- [ ] Monitoring and alerting system ready
- [ ] Security audit completed
- [ ] Disaster recovery plan documented
- [ ] Team training completed
- [ ] Change management approval obtained
- [ ] Rollback procedure tested

---

## Architecture Overview

```
┌─────────────────┐
│  Users/Devices  │
│  (WireGuard)    │
└────────┬────────┘
         │
         │ UDP:51820 (WireGuard)
         │
┌────────▼────────────────┐
│      Gateways           │
│  (Linux + WireGuard)    │
│  Site A, B, C...        │
└────────┬────────────────┘
         │
         │ HTTPS:4000
         │
┌────────▼──────────────────────┐
│  Control Plane (EHAzone)       │
│  - Express.js API              │
│  - Node.js Process             │
│  - Load Balancer (Optional)    │
└────────┬──────────────────────┘
         │
┌────────▼──────────────────────┐
│    PostgreSQL Database         │
│    - Users                     │
│    - Devices                   │
│    - Gateways                  │
│    - Policies                  │
│    - Audit Logs                │
└────────────────────────────────┘
```

---

## Infrastructure Setup

### Prerequisites

- Linux servers (Ubuntu 22.04 LTS or CentOS 8+)
- PostgreSQL 14+ (managed or self-hosted)
- Node.js 18+ LTS
- WireGuard installed on gateway servers
- 2+ CPU cores, 4GB+ RAM (scale based on usage)
- 100GB+ disk space for logs and data

### Network Architecture

```
Production Environment:
├── Load Balancer (Optional)
│   ├── Health Check: GET /health
│   ├── Port 443 → Backend 4000
│   └── SSL/TLS Termination
├── Backend Servers (1 or more)
│   ├── Port 4000 (internal)
│   └── Port 4000 (health checks)
├── Database Server
│   ├── PostgreSQL 5432 (internal only)
│   └── SSL/TLS required
└── Gateway Servers (per site)
    └── UDP 51820 (WireGuard)
```

### Security Groups / Firewall Rules

Backend Server:
```
Inbound:
  - 443/tcp from Load Balancer
  - 4000/tcp from Load Balancer (health checks)
  - 22/tcp from Admin Network (SSH)

Outbound:
  - 5432/tcp to Database Server
  - 53/udp to DNS (external)
  - 123/udp to NTP (time sync)
  - * to any (logs, metrics)
```

Gateway Server:
```
Inbound:
  - 51820/udp from Internet (WireGuard)
  - 22/tcp from Admin Network (SSH)
  - 4000/tcp to Backend (optional, if pulling config)

Outbound:
  - 4000/tcp to Backend (config + heartbeat)
  - 53/udp to DNS
  - 123/udp to NTP
```

---

## Database Setup

### PostgreSQL Installation (Ubuntu 22.04)

```bash
# Install PostgreSQL
sudo apt-get update
sudo apt-get install postgresql-14 postgresql-contrib

# Start service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql <<EOF
CREATE DATABASE ehazone;
CREATE USER ehazone WITH ENCRYPTED PASSWORD 'your-secure-password';
ALTER ROLE ehazone SET client_encoding TO 'utf8';
ALTER ROLE ehazone SET default_transaction_isolation TO 'read committed';
ALTER ROLE ehazone SET default_transaction_deferrable TO on;
ALTER ROLE ehazone SET lock_timeout TO '10s';
ALTER ROLE ehazone SET idle_in_transaction_session_timeout TO '10s';
GRANT ALL PRIVILEGES ON DATABASE ehazone TO ehazone;
EOF
```

### Enable SSL/TLS

```bash
# Generate self-signed certificate (test only)
sudo openssl req -new -x509 -days 365 -nodes \
  -out /etc/postgresql/14/main/server.crt \
  -keyout /etc/postgresql/14/main/server.key -subj "/CN=postgres"

sudo chown postgres /etc/postgresql/14/main/server.crt
sudo chown postgres /etc/postgresql/14/main/server.key
sudo chmod 600 /etc/postgresql/14/main/server.key

# Edit /etc/postgresql/14/main/postgresql.conf
# Uncomment: ssl = on

sudo systemctl restart postgresql
```

### Create CONNECTION_URL

```
DATABASE_URL="postgresql://ehazone:password@db-server:5432/ehazone?sslmode=require"
```

### Backup Strategy

```bash
#!/bin/bash
# Daily backup script

BACKUP_DIR="/backups/ehazone"
DATE=$(date -u +%Y-%m-%d_%H-%M-%S)

mkdir -p $BACKUP_DIR

# Full backup
pg_dump "postgresql://ehazone:$DB_PASS@localhost:5432/ehazone" \
  | gzip > "$BACKUP_DIR/ehazone-$DATE.sql.gz"

# Keep only last 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

# Upload to S3 (optional)
# aws s3 cp "$BACKUP_DIR/ehazone-$DATE.sql.gz" s3://backup-bucket/
```

---

## Backend Deployment

### 1. Build Docker Image (Recommended)

```dockerfile
# Production Dockerfile
FROM node:18-alpine as builder

WORKDIR /build
COPY server/package*.json ./
RUN npm ci

COPY server . \
COPY server/tsconfig.json ./
RUN npm run build

FROM node:18-alpine

WORKDIR /app

ENV NODE_ENV=production
COPY --from=builder /build/dist ./dist
COPY --from=builder /build/node_modules ./node_modules
COPY --from=builder /build/package*.json ./

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

CMD ["node", "dist/server.js"]
```

Build and push:
```bash
docker build -t myregistry/ehazone:v1.0.0 -f server/Dockerfile .
docker push myregistry/ehazone:v1.0.0
```

### 2. Kubernetes Deployment (Example)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ehazone-api
  labels:
    app: ehazone
    tier: backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ehazone
      tier: backend
  template:
    metadata:
      labels:
        app: ehazone
        tier: backend
    spec:
      containers:
      - name: api
        image: myregistry/ehazone:v1.0.0
        ports:
        - containerPort: 4000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: ehazone-secrets
              key: database-url
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: ehazone-secrets
              key: jwt-secret
        - name: JWT_REFRESH_SECRET
          valueFrom:
            secretKeyRef:
              name: ehazone-secrets
              key: jwt-refresh-secret
        - name: CORS_ORIGIN
          value: "https://ehazone.example.com"
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 5
          periodSeconds: 10

---
apiVersion: v1
kind: Service
metadata:
  name: ehazone-api
spec:
  type: LoadBalancer
  ports:
  - port: 443
    targetPort: 4000
    protocol: TCP
  selector:
    app: ehazone
    tier: backend

---
apiVersion: v1
kind: Secret
metadata:
  name: ehazone-secrets
type: Opaque
stringData:
  database-url: "postgresql://ehazone:PASSWORD@db:5432/ehazone?sslmode=require"
  jwt-secret: "SECURE_RANDOM_STRING_1"
  jwt-refresh-secret: "SECURE_RANDOM_STRING_2"
```

Apply with:
```bash
kubectl apply -f k8s-deployment.yaml
kubectl set image deployment/ehazone-api \
  api=myregistry/ehazone:v1.0.1  # For updates
```

### 3. System Service Deployment (systemd)

```bash
# Create service file
sudo tee /etc/systemd/system/ehazone.service > /dev/null <<EOF
[Unit]
Description=EHAzone Control Plane
After=network.target postgresql.service
StartLimitInterval=600
StartLimitBurst=3

[Service]
Type=simple
User=ehazone
WorkingDirectory=/opt/ehazone
Environment="NODE_ENV=production"
Environment="PORT=4000"
EnvironmentFile=/etc/ehazone/.env
ExecStart=/usr/bin/node /opt/ehazone/dist/server.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=ehazone

[Install]
WantedBy=multi-user.target
EOF

# Create user
sudo useradd -r -s /bin/false ehazone

# Deploy code
sudo mkdir -p /opt/ehazone
sudo mkdir -p /etc/ehazone
sudo chown -R ehazone:ehazone /opt/ehazone /etc/ehazone

# Copy files
sudo cp -r server/dist /opt/ehazone/
sudo cp server/package.json /opt/ehazone/
sudo cp server/node_modules /opt/ehazone/ -r

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable ehazone
sudo systemctl start ehazone
sudo systemctl status ehazone

# View logs
sudo journalctl -u ehazone -f
```

### 4. Run Database Migrations

```bash
# Production deployment (first time)
npm run db:deploy

# Seed initial data (admin user)
npm run db:seed
```

---

## Gateway Deployment

### 1. Install WireGuard

```bash
# Ubuntu 22.04
sudo apt-get update
sudo apt-get install wireguard wireguard-tools

# CentOS
sudo dnf install wireguard-tools

# Load kernel module
sudo modprobe wireguard
echo "wireguard" | sudo tee /etc/modules-load.d/wireguard.conf
```

### 2. Deploy Gateway Agent

```bash
# Create directory
sudo mkdir -p /opt/ehazone-gateway
sudo mkdir -p /etc/ehazone

# Copy gateway script
sudo cp gateway/index.js /opt/ehazone-gateway/

# Create systemd service
sudo tee /etc/systemd/system/ehazone-gateway.service > /dev/null <<EOF
[Unit]
Description=EHAzone Gateway
After=network.target
StartLimitInterval=600
StartLimitBurst=3

[Service]
Type=simple
User=root
WorkingDirectory=/opt/ehazone-gateway
EnvironmentFile=/etc/ehazone/.env
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=ehazone-gateway

[Install]
WantedBy=multi-user.target
EOF

# Configuration file (/etc/ehazone/.env)
sudo tee /etc/ehazone/.env > /dev/null <<EOF
SERVER_URL=https://ehazone.example.com:4000
SITE_ID=abuja
WG_IFACE=ehazone-abuja
WG_PORT=51820
PUBLIC_ENDPOINT=gw-abuja.example.com:51820
GW_NAME=Abuja-Gateway-01
DEBUG=false
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable ehazone-gateway
sudo systemctl start ehazone-gateway
sudo systemctl status ehazone-gateway
```

### 3. Enable IP Forwarding

```bash
# Enable IP forwarding
sudo sysctl -w net.ipv4.ip_forward=1
echo "net.ipv4.ip_forward=1" | sudo tee /etc/sysctl.d/99-ehazone.conf

# Apply rules
sudo sysctl -p
```

### 4. Firewall Rules (ufw)

```bash
# Allow WireGuard
sudo ufw allow 51820/udp

# Allow SSH
sudo ufw allow 22/tcp

# Allow backend communication
sudo ufw allow from backend-server to any port 4000

# Enable firewall
sudo ufw enable
sudo ufw status
```

---

## Client Agent Deployment

### Linux Installation

```bash
# Create directories
mkdir -p ~/.ehazone/agent
cd ~/.ehazone/agent

# Copy agent
cp /path/to/agent/index.js .

# Create .env
cat > .env <<EOF
SERVER_URL=https://ehazone.example.com:4000
AGENT_EMAIL=user@company.com
AGENT_PASSWORD=user-password
SITE_ID=abuja
DEVICE_NAME=my-laptop
WG_IFACE=ehazone-abuja
DEBUG=false
EOF

# Set permissions
chmod 600 .env
chmod +x index.js

# Install dependencies locally
npm init -y
npm install axios

# Create systemd user service
sudo tee /etc/systemd/user/ehazone-agent.service > /dev/null <<EOF
[Unit]
Description=EHAzone Client Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=%h/.ehazone/agent
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable ehazone-agent
systemctl --user start ehazone-agent
systemctl --user status ehazone-agent
```

### macOS Installation

```bash
# Install WireGuard (via Homebrew)
brew install wireguard-tools

# Follow Linux steps above, but:
# - Create LaunchAgent instead of systemd
# - Use ~/Library/LaunchAgents/
```

### Windows Installation

```powershell
# Install Node.js from nodejs.org
# Install WireGuard from wireguard.com

# Create directory
mkdir C:\ehazone\agent
cd C:\ehazone\agent

# Copy agent
Copy-Item "agent\index.js" C:\ehazone\agent\

# Create .env
@"
SERVER_URL=https://ehazone.example.com:4000
AGENT_EMAIL=user@company.com
AGENT_PASSWORD=user-password
SITE_ID=abuja
"@ | Out-File .env

# Run agent
node index.js
```

---

## Security Configuration

### 1. Enable HTTPS/TLS

```bash
# Using Let's Encrypt (certbot)
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certonly --standalone -d ehazone.example.com

# Configure in reverse proxy (nginx/Apache)
server {
    listen 443 ssl http2;
    server_name ehazone.example.com;

    ssl_certificate /etc/letsencrypt/live/ehazone.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/ehazone.example.com/privkey.pem;

    # Modern configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    location / {
        proxy_pass http://localhost:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 2. Secrets Management

```bash
# Generate strong secrets
JWT_SECRET=$(openssl rand -base64 32)
JWT_REFRESH_SECRET=$(openssl rand -base64 32)

# Store in secure vault (not in env files in production)
# Options:
# - AWS Secrets Manager
# - HashiCorp Vault
# - Kubernetes Secrets
# - Azure Key Vault

# Export for deployment
export DATABASE_URL="postgresql://..."
export JWT_SECRET="$JWT_SECRET"
export JWT_REFRESH_SECRET="$JWT_REFRESH_SECRET"
```

### 3. Rate Limiting (Add to Express)

```typescript
import rateLimit from 'express-rate-limit';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many login attempts',
});

app.post('/api/auth/login', authLimiter, ...);
```

### 4. Audit Logging

All sensitive operations are logged:
- User login/logout
- Device registration/revocation
- Gateway registration/status changes
- Policy modifications
- Configuration changes

Access logs via:
```sql
SELECT * FROM audit_logs 
WHERE action = 'USER_LOGIN' 
AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

---

## Monitoring & Alerting

### Health Checks

```bash
# Manual health check
curl https://ehazone.example.com/health

# Response:
# {"status":"ok","timestamp":"2026-02-09T12:00:00Z","uptime":1234.5}
```

### Prometheus Metrics (Optional)

Add metrics endpoint:
```typescript
app.get('/api/metrics', (req: Request, res: Response) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    database_connections: (prisma as any).$engine.pool.size,
  });
});
```

### Logging & Centralization

All logs written to stdout (JSON format) for easy aggregation:
```
{
  "timestamp": "2026-02-09T12:00:00Z",
  "level": "INFO",
  "message": "User login successful",
  "email": "user@example.com",
  "methodname": "login"
}
```

Aggregate with:
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- Datadog
- CloudWatch (AWS)

### Alert Rules

```yaml
rules:
  - alert: BackendDown
    expr: up{job="ehazone-api"} == 0
    for: 2m
    action: page

  - alert: DatabaseConnLow
    expr: database_connections < 5
    for: 5m
    action: warn

  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
    for: 5m
    action: page

  - alert: LowDiskSpace
    expr: disk_free_bytes < 10737418240 # 10GB
    for: 10m
    action: warn
```

---

## Operational Procedures

### Backup & Restore

```bash
# Backup
PGPASSWORD=$DB_PASS pg_dump \
  -h db-host -U ehazone ehazone | gzip > backup.sql.gz

# Restore
gunzip -c backup.sql.gz | \
  PGPASSWORD=$DB_PASS psql -h db-host -U ehazone ehazone
```

### Upgrade Process

1. **Test in staging first**
2. **Backup database**
   ```bash
   pg_dump ... | gzip > pre-upgrade-backup.sql.gz
   ```
3. **Run migrations**
   ```bash
   npm run db:deploy
   ```
4. **Deploy new code**
   ```bash
   docker pull myregistry/ehazone:v1.1.0
   kubectl set image deployment/ehazone-api api=myregistry/ehazone:v1.1.0
   ```
5. **Verify health**
   ```bash
   curl https://ehazone.example.com/health
   ```
6. **Monitor logs**
   ```bash
   kubectl logs -f deployment/ehazone-api
   ```

### Rollback

```bash
# If issues detected, revert immediately
kubectl set image deployment/ehazone-api api=myregistry/ehazone:v1.0.0

# Restore database if needed
gunzip -c pre-upgrade-backup.sql.gz | psql ...

# Verify
curl https://ehazone.example.com/health
```

---

## Troubleshooting

### Backend Won't Start

```bash
# Check logs
systemctl status ehazone
journalctl -u ehazone -n 50

# Common issues:
# 1. DATABASE_URL not set
# 2. Database not accessible
# 3. Port already in use
# 4. Invalid JWT_SECRET

# Verify environment
echo $DATABASE_URL
env | grep -i ehazone
```

### Gateway Can't Reach Backend

```bash
# Check connectivity
curl -v https://backend:4000/health

# Check DNS
nslookup backend
dig backend

# Check firewall
sudo ufw status
sudo iptables -L -n | grep 4000
```

### WireGuard Issues

```bash
# Check interface status
sudo ip link show ehazone-*

# Check peers
sudo wg show

# Restart interface
sudo wg-quick down ehazone-abuja
sudo wg-quick up ehazone-abuja

# Check logs
sudo journalctl -u ehazone-gateway -n 100
```

### Device Can't Connect

```bash
# Check device registration in database
SELECT * FROM devices WHERE user_id = 'xxx';

# Verify gateway is online
SELECT * FROM gateways WHERE status = 'ONLINE';

# Check allowed IPs
SELECT * FROM policies WHERE user_emails @> '{user@example.com}';

# Restart device agent
systemctl --user restart ehazone-agent
```

---

## Support & Escalation

1. **Check logs first** - All operations logged
2. **Verify database** - Use `prisma studio`
3. **Test API** - Use curl or Postman
4. **Check network** - Firewalls, DNS, routing
5. **Contact ops team** - With error messages and logs
