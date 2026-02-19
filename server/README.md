# EHAzone Control Plane API Server

Production-grade Zero Trust VPN Control Plane with WireGuard integration.

## 📋 Features

- ✅ Express.js REST API with TypeScript
- ✅ PostgreSQL database with Prisma ORM
- ✅ JWT-based authentication with refresh tokens
- ✅ Role-based access control (RBAC)
- ✅ Device management and registration
- ✅ Gateway registration and heartbeat monitoring
- ✅ Policy-based access control
- ✅ WireGuard configuration generation
- ✅ Comprehensive error handling and validation
- ✅ Structured logging with Pino
- ✅ Full TypeScript type safety
- ✅ Audit logging

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ with npm
- PostgreSQL 14+ running locally or remotely
- Docker (optional, for PostgreSQL)

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Setup Database

#### Option A: Using Docker (Recommended for dev)

```bash
# Start PostgreSQL container
docker run --name ehazone-db \
  -e POSTGRES_USER=ehazone \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=ehazone \
  -p 5432:5432 \
  -d postgres:15-alpine
```

#### Option B: Using existing PostgreSQL

Ensure PostgreSQL is running and you have:
- Database: `ehazone`
- User: `ehazone`
- Password: Configure via `DATABASE_URL`

### 3. Configure Environment

```bash
# Copy example env file
cp .env.example .env.local

# Edit .env.local with your settings
# Key variables:
# - DATABASE_URL: PostgreSQL connection string
# - JWT_SECRET: Random secure string (generate with: openssl rand -base64 32)
# - JWT_REFRESH_SECRET: Another random secure string
# - CORS_ORIGIN: Frontend URL (http://localhost:3000 for dev)
```

### 4. Setup Database Schema

```bash
# Run migrations
npm run db:migrate

# Seed with sample data (creates admin and users)
npm run db:seed
```

### 5. Start Server

```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm run build
npm start
```

Server will start on `http://localhost:4000`

## 📚 API Endpoints

### Authentication

- `POST /api/auth/login` - Login with email/password
  ```json
  {
    "email": "admin@eha.local",
    "password": "changeme"
  }
  ```

- `POST /api/auth/refresh` - Refresh access token
  ```json
  {
    "refreshToken": "token..."
  }
  ```

- `GET /api/auth/me` - Get current user (requires auth)

### Devices

- `POST /api/devices/register` - Register new device
  ```json
  {
    "publicKey": "...",
    "siteId": "abuja",
    "name": "my-laptop"
  }
  ```

- `GET /api/devices/config/:deviceId` - Get device WireGuard config
- `GET /api/devices` - List user's devices
- `DELETE /api/devices/:deviceId` - Revoke device

### Gateways

- `POST /api/gateways/register` - Register new gateway
  ```json
  {
    "siteId": "abuja",
    "name": "abuja-gw-01",
    "publicKey": "...",
    "endpoint": "vpn.example.com",
    "listenPort": 51820
  }
  ```

- `GET /api/gateways/config/:gatewayId` - Get gateway peer config
- `POST /api/gateways/:gatewayId/heartbeat` - Send heartbeat
- `GET /api/gateways` - List all gateways
- `GET /api/gateways/:gatewayId` - Get gateway details

### Health

- `GET /health` - Health check endpoint

## 🔐 Default Credentials (Dev Only)

After seeding, use these credentials:

```
Email:    admin@eha.local
Password: changeme
```

**⚠️ CHANGE THESE IN PRODUCTION!**

## 📊 Database Schema

See `prisma/schema.prisma` for complete schema with:
- Users (Actors)
- Sessions & Tokens
- Sites
- Gateways
- Devices
- Resources
- Policies
- Audit Logs

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests once (CI-style)
npm run test:run

# Run with coverage
npm test:coverage

# Watch mode
npm test -- --watch
```

### Integration Test Database Setup

Tests require PostgreSQL. Configure a dedicated test profile:

```bash
cp .env.test.example .env.test
```

Start a local test database:

```bash
docker run --name ehazone-test-db \
  -e POSTGRES_USER=ehazone \
  -e POSTGRES_PASSWORD=ehazone \
  -e POSTGRES_DB=ehazone_test \
  -p 5432:5432 \
  -d postgres:15-alpine
```

Prepare schema and run test suite:

```bash
npm run test:prepare-db
npm run test:run
```

Use Docker Compose for test DB lifecycle:

```bash
# Start test PostgreSQL
npm run test:db:up

# Run migrations + tests
npm run test:ci

# Or do both in one command
npm run test:docker

# Tear down test DB (including volume)
npm run test:db:down
```

## 🛠️ Development

### Database Studio (Visual Admin)

```bash
npm run db:studio
```

Opens web UI at `http://localhost:5555` to view/edit database.

### Adding Migrations

After changing `prisma/schema.prisma`:

```bash
npm run db:migrate -- --name your_change_description
```

## 📝 Environment Variables

See `.env.example` for all available variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `NODE_ENV` | Environment (dev/production) | `development` |
| `PORT` | Server port | `4000` |
| `JWT_SECRET` | JWT signing key | Required |
| `JWT_REFRESH_SECRET` | Refresh token key | Required |
| `JWT_EXPIRES_IN` | Token expiry in seconds | `3600` |
| `LOG_LEVEL` | Logging level | `info` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:3000` |

## 🚨 Security Checklist

- [ ] Change `JWT_SECRET` and `JWT_REFRESH_SECRET` to random values
- [ ] Update default credentials for admin user
- [ ] Set `CORS_ORIGIN` to your frontend domain
- [ ] Use HTTPS in production
- [ ] Enable database SSL/TLS in production
- [ ] Implement rate limiting for login endpoints
- [ ] Set up monitoring and alerting
- [ ] Rotate secrets regularly
- [ ] Use environment-specific configurations

## 🔄 Gateway Integration Flow

1. **Gateway registers** with public key and endpoint
2. **Gateway fetches config** via `/api/gateways/config/:gatewayId`
3. **Config includes all peers** (devices) and their allowed IPs
4. **Gateway sends heartbeat** to `/api/gateways/:gatewayId/heartbeat`
5. **Policies determine access** - AllowedIPs updated when policies change

## 🔄 Device Integration Flow

1. **User authenticates** via `/api/auth/login`
2. **Device registers** via `/api/devices/register` with public key
3. **Device fetches config** via `/api/devices/config/:deviceId`
4. **Config includes gateway endpoint** and policy-based AllowedIPs
5. **Device uses config** to establish WireGuard tunnel

## 📊 Production Deployment

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

### Environment Setup

1. Set all required environment variables
2. Use managed PostgreSQL (AWS RDS, Google Cloud SQL, etc.)
3. Enable SSL/TLS for database connections
4. Use secrets manager for sensitive values
5. Enable audit logging to centralized system
6. Set up monitoring and alerting

### Health Monitoring

The server exposes `/health` endpoint for:
- Kubernetes readiness/liveness probes
- Load balancer health checks
- Monitoring systems

## 🤝 API Response Format

All responses follow standard format:

```json
{
  "success": true,
  "data": { ... },
  "error": null,
  "timestamp": "2026-02-09T12:00:00Z"
}
```

Errors include `code` field for programmatic handling:
- `VALIDATION_ERROR` - Input validation failed
- `UNAUTHORIZED` - Auth required or invalid
- `NOT_FOUND` - Resource not found
- `CONFLICT` - Resource already exists
- `INTERNAL_ERROR` - Server error

## 📞 Support

For issues or questions:
1. Check logs: `npm run dev` shows all requests/errors
2. Use database studio: `npm run db:studio`
3. Review schema: `prisma/schema.prisma`
4. Check integration tests for examples

## 📄 License

PROPRIETARY - Internal use only
