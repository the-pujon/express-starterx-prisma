# Express + TypeScript Modular Backend Boilerplate

A production-oriented REST API boilerplate built with **Express 5**, **TypeScript**, **PostgreSQL (Prisma 7)**, and **Redis**, organized with **Clean Architecture (Ports & Adapters)** so modules stay decoupled, testable, and ready to extract into microservices as the project grows.

For the full folder structure, layer rules, request lifecycle, and before/after refactor changelog, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Tech Stack

- **Runtime:** Node.js 18+ / TypeScript 5
- **HTTP:** Express 5, Zod validation, `express-rate-limit`, `cors`, `cookie-parser`
- **Database:** PostgreSQL 16 with **Prisma 7** (`@prisma/adapter-pg`, multi-file schemas)
- **Cache & Sessions:** Redis 7.2 (refresh token rotation, OTP/reset codes, rate limits)
- **Auth:** JWT access tokens + `httpOnly` rotating refresh tokens, `bcrypt`, Google OAuth adapter
- **Email:** Nodemailer + HTML templates in `templates/`
- **Testing:** Jest + ts-jest + Supertest

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Update `.env` with your PostgreSQL, Redis, JWT secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — **required**, no fallback defaults), and SMTP settings.

### 3. Start PostgreSQL & Redis (Docker)

```bash
npm run docker:up
```

| Service | Port / URL |
|---|---|
| API | `http://localhost:4000` (or `PORT` in `.env`) |
| PostgreSQL | `localhost:5432` |
| Redis | `localhost:6379` |
| pgAdmin | `http://localhost:8080` |

### 4. Generate Prisma client & push/migrate schema

```bash
npm run db:generate
npm run db:migrate
```

### 5. Run the dev server

```bash
npm run dev
```

---

## Scripts

```bash
# Development & build
npm run dev              # Start dev server with tsx watch
npm run build            # Compile TypeScript to dist/

# Database (Prisma)
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run dev migrations
npm run db:push          # Push schema changes directly
npm run db:studio        # Open Prisma Studio
npm run db:reset         # Reset database migrations

# Testing
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
npx jest --testPathPatterns="auth.service.test"   # Unit tests only

# Scaffolding
npm run create-module Chat   # Generate a new Clean Architecture module

# Docker
npm run docker:up        # Start PostgreSQL, Redis, pgAdmin
npm run docker:down      # Stop containers
npm run docker:build     # Rebuild & start containers
npm run docker:logs      # Tail logs
```

---

## API Overview

Base path: `/api/v1`

### Auth (`/api/v1/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/signup` | Public | Register a new user (validated via Zod) |
| `POST` | `/login` | Public | Login; returns `accessToken` + sets `httpOnly` `refreshToken` cookie |
| `POST` | `/refresh-token` | Cookie | Rotates refresh token cookie and returns new `accessToken` |
| `GET` | `/verify-email?email=&code=` | Public | Verify email with 6-digit code |
| `POST` | `/resend-verification` | Public | Resend verification code (rate-limited) |
| `POST` | `/forgot-password` | Public | Send reset link (neutral response, no user enumeration) |
| `POST` | `/reset-password` | Public | Reset password and revoke all active sessions |
| `POST` | `/logout` | Protected | Revoke current session and clear cookie |
| `POST` | `/logout-all` | Protected | Revoke all active sessions for the user |

### User (`/api/v1/user`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/me` | Protected | Get current user DTO and profile |
| `PATCH` | `/me` | Protected | Update current user account (`name`, `phone`) |
| `PATCH` | `/me/profile` | Protected | Update profile (`firstName`, `lastName`, `bio`, `avatarUrl`) |
| `GET` | `/` | `admin`, `superAdmin` | List users (paginated, `limit` clamped to `1..100`) |
| `PATCH` | `/change-role` | `admin`, `superAdmin` | Change user role (revokes active sessions & tokens) |
| `GET` | `/:id` | `admin`, `superAdmin` | Get user by UUID |
| `DELETE` | `/:id` | `superAdmin` | Delete user and clear sessions/profile/cache |

---

## Project Layout

```text
src/
├── server.ts        # Entry point (DB connect, HTTP server, graceful shutdown)
├── app.ts           # Express app setup & domain event listeners
├── core/            # Shared config, DB, Redis, email adapter, event bus, HTTP helpers
├── modules/         # Feature modules (Auth, User, ActivityLog, ...) — each with index.ts public API
└── __tests__/       # Unit & E2E tests
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full tree, module rules, and changelog.

---

## License

This project is **free and open-source** under the [MIT License](./LICENSE) — you are free to use, copy, modify, merge, publish, and distribute it for both personal and commercial projects.
