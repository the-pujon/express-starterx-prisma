# Architecture & Refactor Guide

> A modular, Clean Architecture (Ports & Adapters) Express + TypeScript backend using **PostgreSQL (Prisma 7)** and **Redis**. Designed to scale horizontally as a modular monolith today and extract cleanly into microservices later.

---

## 1. Folder Structure

```text
chat-backend/
├── prisma/
│   └── schema/
│       ├── base.prisma              # Generator & datasource config
│       ├── auth.prisma              # auth.users & users.user_profiles schemas
│       └── history.prisma           # Login/email/activity history tables
├── templates/                       # HTML email templates
├── createModule.js                  # Scaffolds a new module matching this layout
├── docker-compose.yml               # PostgreSQL 16 + Redis 7.2 + pgAdmin
├── jest.config.js
├── tsconfig.json
└── src/
    ├── server.ts                    # Entry point (DB connect, HTTP listen, graceful shutdown)
    ├── app.ts                       # Express app wiring & event listener bootstrap
    │
    ├── core/                        # Shared kernel & cross-cutting infrastructure
    │   ├── adapters/
    │   │   └── email/
    │   │       └── sendEmail.ts     # Nodemailer adapter + HTML template loader
    │   ├── config/
    │   │   └── index.ts             # Environment config loader
    │   ├── database/
    │   │   ├── prisma.ts            # PrismaClient (pg adapter) singleton
    │   │   ├── redis.config.ts      # Redis client singleton
    │   │   └── redis.utils.ts       # cacheData / getCachedData / deleteCachedData
    │   ├── events/
    │   │   ├── event.types.ts       # DomainEvent & DomainEventType definitions
    │   │   ├── event-emitter.ts     # In-process DomainEventEmitter
    │   │   └── index.ts
    │   ├── http/
    │   │   ├── catchAsync.ts        # Async error wrapper
    │   │   ├── paginationHelpers.ts # Pagination math helpers
    │   │   ├── routes.ts            # Top-level /api/v1 router
    │   │   ├── sendResponse.ts      # Standardized JSON response helper
    │   │   ├── errors/              # AppError & error formatters
    │   │   ├── middlewares/         # auth, validateRequest, globalErrorhandler, notFound
    │   │   └── types/               # Express augmentation & shared error/upload types
    │   └── shared/
    │       └── pick.ts
    │
    ├── modules/                     # Bounded contexts (microservice-ready)
    │   ├── Auth/
    │   │   ├── index.ts             # PUBLIC API — only entry point other modules may import
    │   │   ├── domain/
    │   │   │   ├── config/          # AUTH_CONFIG constants
    │   │   │   ├── entities/        # User, AuthSession
    │   │   │   ├── enums/           # LoginAction, EmailType, EmailStatus, OAuth interfaces
    │   │   │   ├── exceptions/      # Semantic domain exceptions
    │   │   │   └── ports/           # Repository & external adapter interfaces
    │   │   ├── application/
    │   │   │   ├── services/        # Registration, Authentication, EmailVerification, PasswordReset, Token
    │   │   │   └── utils/           # Rate limit, password check, hashing, safeCompare
    │   │   ├── infrastructure/
    │   │   │   ├── adapters/        # GoogleOAuthAdapter
    │   │   │   └── persistence/
    │   │   │       ├── mappers/     # Prisma <-> Domain mappers
    │   │   │       └── repositories/# PrismaUserRepository, PrismaHistoryRepository, RedisAuthSessionRepository
    │   │   └── presentation/
    │   │       ├── controllers/     # AuthController
    │   │       ├── routes/          # auth.route.ts (Composition Root)
    │   │       └── validation/      # Zod request schemas
    │   │
    │   ├── User/
    │   │   ├── index.ts             # PUBLIC API
    │   │   ├── domain/
    │   │   │   ├── entities/        # UserProfile
    │   │   │   └── ports/           # IUserProfileRepository
    │   │   ├── application/
    │   │   │   └── services/        # UserProfileService, UserManagementService
    │   │   ├── infrastructure/
    │   │   │   └── persistence/
    │   │   │       └── repositories/# PrismaUserProfileRepository
    │   │   └── presentation/
    │   │       ├── controllers/     # UserController
    │   │       ├── routes/          # user.route.ts (Composition Root)
    │   │       └── validation/      # Zod request schemas (UUID, profile, account updates)
    │   │
    │   └── ActivityLog/
    │       ├── index.ts             # PUBLIC API
    │       ├── domain/
    │       │   ├── entities/        # ActivityLog, ActionType, EventType
    │       │   └── ports/           # IActivityLogRepository
    │       ├── application/
    │       │   └── services/        # ActivityLogService
    │       ├── infrastructure/
    │       │   └── persistence/
    │       │       └── repositories/# PrismaActivityLogRepository
    │       └── presentation/
    │           └── listeners/       # ActivityLogEventListener (subscribes to domain events)
    │
    └── __tests__/
        ├── setup.ts
        ├── unit/Auth/auth.service.test.ts
        └── e2e/auth.e2e.test.ts
```

---

## 2. Architecture Rules

1. **Feature-first modules (`src/modules/<Name>/`):** Every module owns its `domain/`, `application/`, `infrastructure/`, and `presentation/` layers.
2. **Consistent layer depth:** Every module uses `domain/entities/`, `domain/ports/`, and `infrastructure/persistence/repositories/`.
3. **Explicit public boundary (`index.ts`):** External code (`app.ts`, `core/http/routes.ts`, other modules) imports **only** from `modules/<Name>` (`index.ts`), never from internal subfolders.
4. **Inward dependencies:** `domain/` contains pure business entities, exceptions, and ports; `application/` orchestrates use cases; `infrastructure/` implements DB/Redis/third-party adapters; `presentation/` wires dependencies (Composition Root) and handles HTTP/events.
5. **Cross-cutting infra lives in `src/core/`:** No more overlapping `lib/`, `utils/`, `helpers/`, `shared/`, `config/` folders under `src/app/`.
6. **Multi-schema PostgreSQL:** Separate schemas (`auth`, `users`, etc.) allow extracting any module into its own database later.

### Request Lifecycle

```text
HTTP Request
  → app.ts (json, cors, cookieParser, rateLimit)
  → core/http/routes.ts (/api/v1)
  → modules/<X>/presentation/routes/*.route.ts (Composition Root + validateRequest + auth)
  → Controller (extracts request data, returns DTOs via sendResponse)
  → Application Service (business rules, rate limits, domain events)
  → Port Interface (e.g., IUserRepository, IAuthSessionRepository)
  → Infrastructure Adapter (Prisma / Redis / SMTP / OAuth)
  → Global Error Handler (sanitized in production)
```

---

## 3. Scaffolding a New Module

```bash
npm run create-module Chat
```

Generates `src/modules/Chat/` with the exact standard layout (`index.ts`, `domain/{entities,enums,events,exceptions,ports}`, `application/{services,dto}`, `infrastructure/{persistence/{mappers,repositories},adapters}`, `presentation/{controllers,routes,validation}`).

Then register `ChatRoutes` in `src/core/http/routes.ts`.

---

## 4. What Changed (Before vs. After)

### A. Folder Structure Refactor

| Area | Before | After | Why |
|---|---|---|---|
| Root app folder | `src/app/{config,lib,errors,helpers,interface,middlewares,routes,shared,utils}` | `src/core/{adapters,config,database,events,http,shared}` | Removed 5 overlapping utility buckets and redundant `src/app/modules` nesting. |
| Modules root | `src/app/modules/` | `src/modules/` | Cleaner, shorter import paths and clear feature ownership. |
| Domain folders | `domain/models/` & `domain/interfaces/` | `domain/entities/`, `domain/ports/`, `domain/enums/` | Clearly separates ports (hexagonal interfaces) from entities and enums. |
| Persistence depth | `User` & `ActivityLog` used `infrastructure/repositories/`; `Auth` used `infrastructure/persistence/repositories/` | All modules use `infrastructure/persistence/repositories/` | Identical depth across every module. |
| Event listener | `src/app/shared/events/activity-log.listener.ts` | `src/modules/ActivityLog/presentation/listeners/activity-log.listener.ts` | Listener belongs to `ActivityLog`, not global core. |
| Module public API | None (direct deep imports across modules) | `src/modules/{Auth,User,ActivityLog}/index.ts` | Explicit boundary for future microservice extraction. |
| Unit test path | `src/__tests__/modules/Auth/auth.service.test.ts` | `src/__tests__/unit/Auth/auth.service.test.ts` | Separates unit tests from e2e tests cleanly. |
| `createModule.js` | Generated flat files (`*.model.ts`, `*.route.ts`) using ESM `import` | CommonJS script generating the full 4-layer module + `index.ts` | Matches actual architecture and works under `package.json` defaults. |

---

### B. `Auth` Module Fixes

| Issue | Before | After |
|---|---|---|
| **Password hash leak on signup** | `signup` returned raw `User` instance (private `password` & `mfaSecret` fields serialized into JSON). | Returns `result.user.toDTO()`. |
| **Plaintext password in logs** | `console.log("User before save:", newUser)` in `registration.service.ts`. | Removed debug log (and unused `bcrypt` import). |
| **Refresh token in JSON body** | `login` returned `refreshToken` in both JSON and `httpOnly` cookie. | Cookie-only; JSON returns `{ accessToken, user, expiresIn }`. |
| **Broken token rotation** | `refreshAccessToken` deleted the old refresh token in Redis but never set the new `refreshToken` cookie, triggering false reuse-attack logout on the next refresh. | Sets the rotated `refreshToken` `httpOnly` cookie via `setRefreshCookie()`. |
| **Redis session list leak** | `refreshToken` appended the new `jti` without removing the old `jti`; `find()` hardcoded `expiresAt` to `now + 7d`. | Replaces the rotated `jti`, deduplicates session list, persists real `expiresAt`. |
| **Broken `verifyEmail` endpoint** | Called `emailVerificationService.validateCode(token, "verification")` (wrong args; never marked user verified). | Calls `registrationService.verifyEmail(email, code, meta)` and returns `user.toDTO()`. |
| **Disabled validation** | `validateRequest` was commented out on `/signup` and `/login`. | Re-enabled with Zod schemas matching `{ body, query, params, cookies }`, email `.trim().toLowerCase()`, and consistent password regex. |
| **Missing `email` in reset schema** | `resetPasswordSchema` omitted `email` even though controller required it. | Added normalized `email` to `resetPasswordSchema` and `verifyEmailSchema`. |
| **Hardcoded JWT fallback secrets** | `TokenService` fell back to `"your-secret-key"` / `"your-refresh-secret-key"`. | Fails fast if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is missing. |
| **Weak `jti` generation** | Used `Math.random()` in `TokenService`. | Uses CSPRNG `generateSecureId()`. |
| **User enumeration in `forgotPassword`** | Threw `UserNotFoundException` on unknown email. | Silently returns on unknown email with a neutral message. |
| **Timing attacks & TTL reset on OTP/reset codes** | Used `!==` and reset full Redis TTL on every failed attempt. | Added constant-time `safeCompare()` (`crypto.timingSafeEqual`), preserves remaining TTL, deletes expired entries. |
| **Missing logout event** | `logout()` never received `meta` or emitted `USER_LOGGED_OUT`. | Passes `meta` and emits `DomainEventType.USER_LOGGED_OUT`. |
| **Blocking sync crypto in OAuth** | Used `bcrypt.genSaltSync` / `bcrypt.hashSync` for synthetic username/phone. | Replaced with non-blocking `crypto.randomBytes` and `sha256`. |
| **Wasted bcrypt on OAuth saves** | `PrismaUserRepository.save()` hashed empty password `""` on every save. | Skips hashing when `data.password` is empty. |

---

### C. `User` Module Fixes

| Issue | Before | After |
|---|---|---|
| **Password hash & secret leaks** | `getMe`, `updateMe`, `getUserById`, and `getAllUsers` returned raw `User` entities. | All endpoints return `user.toDTO()`. |
| **Broken `changeRole` validation** | `AuthValidation.changeRoleSchema` expected `{ userId, role }` while controller read `{ email, newRole }`. | Aligned schema to `{ email, newRole }`. |
| **Role downgrade didn't revoke tokens** | `changeRole()` updated role without invalidating existing JWTs/sessions. | Calls `user.revokeAllTokens()` and `sessionRepository.revokeAllUserSessions()`. |
| **Missing input validation & route order** | No validation on `:id`, `updateMe`, or `updateMyProfile`; `/change-role` was mounted after `/:id`. | Added `user.validation.ts` (UUID check, body validation) and moved `/change-role` before `/:id`. |
| **Duplicate DB lookups** | `getMe` and `getUserById` queried the `users` table twice (once in `UserManagementService`, once in `UserProfileService`). | Added `getProfileByVerifiedUserId()` to eliminate the redundant query. |
| **Unbounded pagination** | Clients could pass arbitrarily large `?limit=`. | Clamped `limit` to `1..100` and `page >= 1` in controller and `PrismaUserRepository.findAll`. |

---

### D. `ActivityLog` & `core/` Fixes

| File | Before | After |
|---|---|---|
| `prisma-activity-log.repository.ts` | Duplicate `if/else` branches calling identical `prisma.activityLog.create`. | Collapsed into a single `prisma.activityLog.create`. |
| `validateRequest.ts` | Only parsed `{ body, cookies }` (ignored `query` & `params`, didn't persist normalized values). | Parses `{ body, query, params, cookies }` and applies parsed values back to `req`. |
| `auth.ts` | Returned `401 Unauthorized` on role mismatch. | Returns `403 Forbidden`. |
| `globalErrorhandler.ts` | Always returned raw `err` object in JSON responses (even in production). | Returns `err` and `stack` only when `NODE_ENV === "development"`. |
| `app.ts` | Logged every request's CORS origin & allowed origins to stdout. | Removed per-request debug logging. |
| `auth.service.test.ts` | Mock for `auth.utils` lacked `safeCompare`. | Added `safeCompare` mock. |

---

## 5. Verification & Next Steps

- **Static import check:** Verified **206 relative imports across 71 files** under `src/` with **0 broken imports**.
- **Scaffold check:** `node --check createModule.js` passed.
- **Run locally** (once dependencies are installed):
  ```bash
  npm install
  npm run build
  npx jest --testPathPatterns="auth.service.test"
  ```
- **Recommended next steps before adding `Chat`, `Calls`, `Meetings`, and `AI`:**
  1. Remove `User → Auth` direct repository imports behind a clean facade/gateway port.
  2. Put `DomainEventEmitter` behind an `IEventBus` port (e.g., BullMQ / Redis Streams adapter for multi-instance scaling).
  3. Add shared ports in `src/core/ports/` for `IPasswordHasher`, `IEmailProvider`, `IStorageProvider`, `IVideoProvider`, and `IAIProvider`.
  4. Make `phone` nullable in `auth.prisma` so OAuth users no longer need a synthetic phone placeholder.
  5. Add structured logging (`pino`), Zod startup env validation, Redis-backed rate limiting, and `/health` + `/ready` endpoints.
