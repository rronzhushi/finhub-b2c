# Phase 2 — Auth + Sessions

## Prompt used

```
Implement Phase 2 only. Registration + login/session issuing JWTs for both customer and admin.

Constraints:
- Registration DTO uses class-validator; password stored as bcrypt hash, never plaintext.
- Single JWT with a `role` claim (CUSTOMER | ADMIN). No refresh tokens, no RBAC matrix, no OAuth — that's over-engineering and a red flag.
- Two documented login shapes must be honored (§5b): admin POST /api/auth/login (email+password+tenantId → accessToken); customer session is path-based POST /customer/individual/{customerId}/users/{userId}/sessions. Add the thin email/password resolver that looks up the IDs server-side then runs the documented session logic — and note this simplification in the README.
- All /api/v2.1/* and /api/auth/* responses go through a Nest interceptor producing the BFF envelope { code, data, message }.
- Add a JWT passport strategy + a @CurrentUser decorator. Wire Swagger at /docs.

Stop when: I can register, then log in, and get a JWT whose decoded payload shows the role claim; /docs renders. Show me a curl (or REST client) round-trip for both customer and admin login. Commit.
```

## What was implemented

- Packages added: `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcrypt`, `class-validator`, `class-transformer`, `@nestjs/swagger@7`
- `apps/api/src/common/interceptors/bff-response.interceptor.ts` — wraps success responses in `{ code, data, message }`
- `apps/api/src/auth/` — `AuthModule`, `AuthService`, `AuthController` (`POST /api/auth/login`), `JwtStrategy`, `JwtAuthGuard`, `@CurrentUser` decorator, `JwtPayload` interface
- `apps/api/src/customer/` — `CustomerModule`, `CustomerService`, `CustomerController` with three routes:
  - `POST /customer/individual/registration` — creates Customer (bcrypt hash, lifecycleStatus: REGISTERED)
  - `POST /customer/individual/login` — thin email/password resolver (our addition; noted in README)
  - `POST /customer/individual/:customerId/users/:userId/sessions` — spec-documented path-based session
- `apps/api/src/main.ts` — `ValidationPipe` global, Swagger at `/docs`
- `.env` / `.env.example` — added `JWT_SECRET`, `JWT_EXPIRES_IN`

## Simplification noted

The FinHub spec's customer session endpoint is path-based and requires `customerId` + `userId` that the UI doesn't know pre-login. We added `POST /customer/individual/login` (email + password) that resolves these server-side and returns the same JWT.
