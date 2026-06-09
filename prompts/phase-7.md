# Phase 7 — Frontend foundation prompt

## User instruction
Implement Phase 7 only. API client with JWT interceptor + BFF envelope unwrapper.
Auth context (localStorage persistence). Separate login pages for customer and admin.
Protected routes gating on role claim. No dashboard content — just routing + auth + placeholder.
Stop when: can log in as seeded customer and admin, land on correct placeholder, hard refresh keeps logged in.

## What was built
- apps/web/src/api/client.ts — apiFetch<T>(): attaches Bearer token from localStorage, unwraps { code, data, message } envelope, throws on error
- apps/web/src/context/auth.tsx — AuthProvider + useAuth(); stores token in localStorage; parseJwt() extracts role/email/customerId/userId from JWT payload
- apps/web/src/router/ProtectedRoute.tsx — redirects to /login or /admin/login if no token; redirects wrong role to their correct dashboard
- apps/web/src/pages/CustomerLogin.tsx — POST /customer/individual/login → data.token
- apps/web/src/pages/AdminLogin.tsx — POST /api/auth/login → data.accessToken (tenantId pre-filled "finhub")
- apps/web/src/pages/CustomerDashboard.tsx — placeholder showing email + customerId + userId
- apps/web/src/pages/AdminDashboard.tsx — placeholder showing email
- apps/web/src/App.tsx — replaced health check with Routes; RootRedirect sends to correct dashboard or /login
- apps/web/src/main.tsx — BrowserRouter + AuthProvider wrapping QueryClientProvider

## Installed
- react-router-dom (pnpm --filter web add react-router-dom)
