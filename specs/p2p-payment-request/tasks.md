# Tasks: P2P Payment Request

**Input**: Design documents from `specs/p2p-payment-request/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, tooling, and configuration

- [ ] T001 Initialize Next.js 14 project with TypeScript, Tailwind CSS, App Router in project root
- [ ] T002 Install and configure Prisma ORM with PostgreSQL (Neon) connection
- [ ] T003 [P] Install and configure shadcn/ui with required components (Button, Input, Card, Tabs, Badge, Dialog, Select, Label, Separator)
- [ ] T004 [P] Install and configure NextAuth.js v5 with Credentials provider
- [ ] T005 [P] Install Zod for input validation
- [ ] T006 Create `.env` file with DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL
- [ ] T007 Create `src/lib/prisma.ts` — Prisma client singleton (prevent hot-reload connection leak)
- [ ] T008 Create `src/lib/utils.ts` — cn() helper, formatCurrency(), formatDate() utilities
- [ ] T009 Create `src/types/index.ts` — TypeScript type definitions for PaymentRequest, User, API responses

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, auth infrastructure, shared UI components

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T010 Create `prisma/schema.prisma` — User model, PaymentRequest model, RequestStatus enum with all fields per plan.md
- [ ] T011 Run `npx prisma migrate dev` to create database tables on Neon
- [ ] T012 Create `src/lib/auth.ts` — NextAuth.js configuration with Credentials provider, bcrypt password verification
- [ ] T013 Create `src/app/api/auth/[...nextauth]/route.ts` — NextAuth.js API route handler
- [ ] T014 Create `src/lib/validators.ts` — Zod schemas for registration, login, request creation, request actions
- [ ] T015 [P] Create `src/components/shared/navbar.tsx` — Navigation bar with logo, dashboard link, sign out button
- [ ] T016 [P] Create `src/components/shared/loading-spinner.tsx` — Reusable animated loading spinner
- [ ] T017 [P] Create `src/components/shared/empty-state.tsx` — Empty state component with icon, message, and CTA
- [ ] T018 Create `src/app/layout.tsx` — Root layout with SessionProvider, fonts (Inter), metadata, navbar
- [ ] T019 Create `src/app/globals.css` — Tailwind directives, CSS custom properties, global styles

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 — Authentication (Priority: P1) 🎯 MVP

**Goal**: Users can register and log in with email/password

**Independent Test**: Register → Logout → Login → See dashboard

### Implementation for User Story 1

- [ ] T020 Create `src/app/api/register/route.ts` — POST endpoint: validate input (Zod), check email uniqueness, hash password (bcrypt), create user, return user data
- [ ] T021 Create `src/components/auth/auth-form.tsx` — Shared form component for login/register with email, password, name fields, validation, error display, toggle between modes
- [ ] T022 Create `src/app/(auth)/login/page.tsx` — Login page using auth-form, call NextAuth signIn(), redirect to dashboard on success
- [ ] T023 Create `src/app/(auth)/register/page.tsx` — Register page using auth-form, call /api/register, then auto-login, redirect to dashboard
- [ ] T024 Create `src/app/page.tsx` — Landing page: if authenticated redirect to /dashboard, else redirect to /login
- [ ] T025 Add middleware.ts in project root — protect /dashboard and /request routes, redirect unauthenticated users to /login

**Checkpoint**: Users can register, login, logout, and access protected routes

---

## Phase 4: User Story 2 — Create Payment Request (Priority: P1) 🎯 MVP

**Goal**: Authenticated users can create payment requests with validation

**Independent Test**: Login → Create request → See confirmation with shareable link

### Implementation for User Story 2

- [ ] T026 Create `src/app/api/requests/route.ts` — POST handler: authenticate user, validate input (Zod), check not self-request, create PaymentRequest with expiresAt = now + 7 days, generate shareableToken, return created request with shareable link
- [ ] T027 Create `src/components/request/request-form.tsx` — Form component: recipient email input, amount input (currency formatting), note textarea (500 char limit), submit button with loading state, client-side validation with error messages
- [ ] T028 Create `src/app/request/new/page.tsx` — New request page: render RequestForm, on success show confirmation with shareable link and "Copy Link" button, link to view created request

**Checkpoint**: Users can create payment requests with full validation

---

## Phase 5: User Story 3 — Dashboard (Priority: P1) 🎯 MVP

**Goal**: Users see outgoing/incoming requests with tabs, filters, and search

**Independent Test**: Create requests → View dashboard → Filter by status → Search by email

### Implementation for User Story 3

- [ ] T029 Add GET handler to `src/app/api/requests/route.ts` — Query params: type (outgoing|incoming), status filter, search query. Return requests with sender/recipient info, sorted by createdAt DESC. Auto-expire any pending requests past expiresAt.
- [ ] T030 Create `src/components/dashboard/status-badge.tsx` — Color-coded badge component: Pending (yellow), Paid (green), Declined (red), Expired (gray), Cancelled (orange)
- [ ] T031 [P] Create `src/components/dashboard/status-filter.tsx` — Dropdown/select component to filter by status (All, Pending, Paid, Declined, Expired, Cancelled)
- [ ] T032 [P] Create `src/components/dashboard/search-bar.tsx` — Search input with debounce (300ms), search icon, clear button
- [ ] T033 Create `src/components/dashboard/request-card.tsx` — Card component: shows amount, recipient/sender email, status badge, note preview (truncated), time ago, click navigates to detail
- [ ] T034 Create `src/components/dashboard/request-list.tsx` — Scrollable list of request-cards with loading skeleton and empty state
- [ ] T035 Create `src/app/dashboard/page.tsx` — Dashboard page: two tabs (Outgoing/Incoming) using shadcn Tabs, StatusFilter, SearchBar, RequestList. Fetches data on tab change, filter change, search change. URL params for state persistence.

**Checkpoint**: Full dashboard with tabs, filtering, search, and request cards

---

## Phase 6: User Story 4 — Request Detail View (Priority: P2)

**Goal**: Full detail view with countdown timer and appropriate action buttons

**Independent Test**: Click request card → See all details → See countdown timer

### Implementation for User Story 4

- [ ] T036 Create `src/app/api/requests/[id]/route.ts` — GET handler: authenticate, fetch request with sender/recipient data, check expiration, return full detail
- [ ] T037 Create `src/components/request/countdown-timer.tsx` — Live countdown component: calculates days/hours/minutes until expiresAt, updates every minute, red styling when < 24 hours, shows "Expired" when past
- [ ] T038 Create `src/components/request/action-buttons.tsx` — Conditional buttons: Pay + Decline (for incoming pending), Cancel (for outgoing pending), nothing (for non-pending). Each with confirmation dialog.
- [ ] T039 Create `src/components/request/request-detail.tsx` — Full detail component: amount (large), note, sender/recipient info, dates, status badge, countdown timer, action buttons
- [ ] T040 Create `src/app/request/[id]/page.tsx` — Request detail page: fetch request data, render RequestDetail component

**Checkpoint**: Users can view full request details with countdown and action buttons

---

## Phase 7: User Story 5 — Payment Simulation (Priority: P2)

**Goal**: Recipients can pay requests with loading animation and success confirmation

**Independent Test**: Open incoming request → Click Pay → See loading → See success → Status updates

### Implementation for User Story 5

- [ ] T041 Create `src/app/api/requests/[id]/pay/route.ts` — POST handler: authenticate, verify recipient, verify status=PENDING, verify not expired, simulate 2-3s delay (setTimeout), update status to PAID, return updated request
- [ ] T042 Create `src/components/request/payment-modal.tsx` — Modal component: initial state (confirm payment), loading state (spinner + "Processing payment..."), success state (checkmark animation + "Payment sent! $XX.XX paid to [sender]"), auto-close after 3s

**Checkpoint**: Payment simulation works with visual feedback

---

## Phase 8: User Story 6 — Decline & Cancel (Priority: P2)

**Goal**: Recipients decline, senders cancel — both with confirmation dialogs

**Independent Test**: Decline incoming request → Status updates / Cancel outgoing request → Status updates

### Implementation for User Story 6

- [ ] T043 Create `src/app/api/requests/[id]/decline/route.ts` — POST handler: authenticate, verify recipient, verify PENDING status, update to DECLINED
- [ ] T044 Create `src/app/api/requests/[id]/cancel/route.ts` — POST handler: authenticate, verify sender, verify PENDING status, update to CANCELLED
- [ ] T045 Update `src/components/request/action-buttons.tsx` — Wire up Decline and Cancel buttons to API endpoints with confirmation dialogs and loading states

**Checkpoint**: All request status transitions are functional

---

## Phase 9: User Story 7 — Expiration Logic (Priority: P3)

**Goal**: Automatic expiration of requests past 7 days

**Independent Test**: View request with past expiration → Status shows Expired → Cannot pay

### Implementation for User Story 7

- [ ] T046 Create expiration check utility in `src/lib/utils.ts` — function `checkAndExpireRequest()` that updates PENDING requests past expiresAt to EXPIRED
- [ ] T047 Add expiration check to GET `/api/requests` and GET `/api/requests/[id]` — call expiration utility before returning data
- [ ] T048 Update `src/components/request/countdown-timer.tsx` — Add urgency styling (red) when < 24 hours remaining

**Checkpoint**: Expired requests are automatically detected and cannot be acted upon

---

## Phase 10: User Story 8 — Shareable Links (Priority: P3)

**Goal**: Public shareable links show request details with appropriate actions

**Independent Test**: Copy shareable link → Open in incognito → See request details

### Implementation for User Story 8

- [ ] T049 Create `src/app/api/requests/shared/[token]/route.ts` — GET handler: no auth required, lookup by shareableToken, return public request info (amount, note, sender name, status, dates)
- [ ] T050 Create `src/app/request/shared/[token]/page.tsx` — Shareable link page: fetch request by token, show details, show "Log in to Pay" for unauthenticated users, show Pay/Decline for authenticated recipients

**Checkpoint**: Shareable links work for both authenticated and unauthenticated users

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Visual polish, responsive design, error handling

- [ ] T051 [P] Add responsive design: test and fix all pages at 375px, 768px, 1440px breakpoints
- [ ] T052 [P] Add micro-animations: page transitions, card hover effects, button press feedback, success checkmark animation
- [ ] T053 [P] Add toast notifications using shadcn/ui Sonner for success/error feedback
- [ ] T054 Add global error handling: error.tsx boundary pages for each route
- [ ] T055 [P] Create `prisma/seed.ts` — seed data: 2 demo users, 10 sample requests with various statuses
- [ ] T056 Update `src/app/page.tsx` — create a polished landing page with hero, feature highlights, CTA to login/register
- [ ] T057 Add SEO metadata to all pages: title, description, OG tags

---

## Phase 12: E2E Testing

**Purpose**: Comprehensive Playwright tests with video recording

- [ ] T058 Install Playwright and create `playwright.config.ts` with video recording enabled, base URL, test directory
- [ ] T059 Create `e2e/fixtures/test-helpers.ts` — helper functions: registerUser(), loginUser(), createRequest(), seed test data
- [ ] T060 Create `e2e/auth.spec.ts` — Test registration, login, logout, validation errors, protected routes
- [ ] T061 Create `e2e/create-request.spec.ts` — Test form submission, validation (amount, email, self-request), success confirmation, shareable link copy
- [ ] T062 Create `e2e/dashboard.spec.ts` — Test outgoing/incoming tabs, status filters, search, empty states, sorting
- [ ] T063 Create `e2e/request-detail.spec.ts` — Test detail display, countdown timer, action buttons visibility
- [ ] T064 Create `e2e/payment.spec.ts` — Test pay flow: click Pay → loading → success → status update on both dashboards
- [ ] T065 Create `e2e/decline-cancel.spec.ts` — Test decline (recipient), cancel (sender), confirmation dialogs
- [ ] T066 Create `e2e/shareable-link.spec.ts` — Test public view, authenticated view, expired request view
- [ ] T067 Run all tests and collect video recordings in `e2e/results/`

---

## Phase 13: Deployment & Documentation

**Purpose**: Deploy to production and create project documentation

- [ ] T068 Deploy to Vercel: connect GitHub repo, set environment variables (DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL)
- [ ] T069 Run Prisma migrations on production database
- [ ] T070 Create comprehensive README.md: overview, live demo URL, tech stack, setup instructions, how to run tests, AI tools used
- [ ] T071 Final commit: ensure all spec-kit files, source code, tests, and recordings are in the repo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundation)**: Depends on Phase 1
- **Phases 3-5 (P1 Stories)**: Depends on Phase 2 — execute sequentially (auth → requests → dashboard)
- **Phases 6-8 (P2 Stories)**: Depends on Phases 3-5 — can be partially parallel
- **Phases 9-10 (P3 Stories)**: Depends on Phase 6 (detail view)
- **Phase 11 (Polish)**: Depends on all feature phases
- **Phase 12 (E2E)**: Depends on Phase 11
- **Phase 13 (Deploy)**: Depends on Phase 12

### Critical Path

```
Setup → Foundation → Auth → Create Request → Dashboard → Detail View → Payment → E2E → Deploy
```

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Commit after each phase completion
- Test manually after each checkpoint before proceeding
- Total estimated tasks: 71
