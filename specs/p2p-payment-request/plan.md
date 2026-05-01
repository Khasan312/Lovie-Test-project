# Implementation Plan: P2P Payment Request

**Branch**: `feat/p2p-payment-request` | **Date**: 2026-05-01 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/p2p-payment-request/spec.md`

## Summary

Build a consumer fintech web application for P2P (peer-to-peer) payment requests. Users can request money from friends by entering their email, amount, and an optional note. Recipients can pay or decline requests via a dashboard. The app simulates payment processing and supports request expiration after 7 days. Built as a fullstack Next.js application with PostgreSQL persistence and deployed to Vercel.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 18+  
**Primary Dependencies**: Next.js 14 (App Router), NextAuth.js v5, Prisma ORM, shadcn/ui, Tailwind CSS  
**Storage**: PostgreSQL 17 via Neon (serverless), managed through Prisma migrations  
**Testing**: Playwright (E2E with video recording)  
**Target Platform**: Web — responsive (mobile 375px to desktop 1440px+)  
**Project Type**: Fullstack web application (monorepo, single Next.js project)  
**Performance Goals**: Dashboard load < 2s, payment simulation 2-3s  
**Constraints**: Vercel serverless (no long-running processes), Neon free tier  
**Scale/Scope**: Demo app, ~100 concurrent users, ~1000 requests max

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Financial Data Integrity | ✅ PASS | Prisma `Decimal(10,2)`, atomic transactions, strict state machine |
| II. Security-First | ✅ PASS | NextAuth.js sessions, bcrypt passwords, server-side validation |
| III. Type Safety | ✅ PASS | TypeScript strict mode, Prisma typed client, Zod validation schemas |
| IV. Test-Driven Quality | ✅ PASS | Playwright E2E with video recording for all user stories |
| V. User Experience First | ✅ PASS | shadcn/ui components, loading states, responsive design |
| VI. Simplicity Over Cleverness | ✅ PASS | Standard Next.js patterns, minimal dependencies |

## Project Structure

### Documentation (this feature)

```text
specs/p2p-payment-request/
├── constitution.md      # Project principles
├── spec.md              # Feature specification
├── plan.md              # This file
└── tasks.md             # Task breakdown
```

### Source Code (repository root)

```text
src/
├── app/                          # Next.js App Router pages
│   ├── layout.tsx                # Root layout (providers, fonts)
│   ├── page.tsx                  # Landing → redirect to dashboard
│   ├── globals.css               # Global styles + Tailwind
│   ├── (auth)/                   # Auth group (no layout nesting)
│   │   ├── login/page.tsx        # Login page
│   │   └── register/page.tsx     # Register page
│   ├── dashboard/
│   │   └── page.tsx              # Main dashboard (tabs, filters)
│   ├── request/
│   │   ├── new/page.tsx          # Create request form
│   │   ├── [id]/page.tsx         # Request detail view
│   │   └── shared/[token]/page.tsx # Public shareable link view
│   └── api/
│       ├── auth/[...nextauth]/route.ts  # NextAuth.js handler
│       ├── register/route.ts     # User registration endpoint
│       └── requests/
│           ├── route.ts          # GET list + POST create
│           ├── [id]/
│           │   ├── route.ts      # GET detail
│           │   ├── pay/route.ts  # POST pay
│           │   ├── decline/route.ts  # POST decline
│           │   └── cancel/route.ts   # POST cancel
│           └── shared/
│               └── [token]/route.ts  # GET shared view
├── components/
│   ├── ui/                       # shadcn/ui base components
│   ├── auth/
│   │   └── auth-form.tsx         # Login/Register form
│   ├── dashboard/
│   │   ├── request-card.tsx      # Request card component
│   │   ├── request-list.tsx      # Scrollable request list
│   │   ├── status-badge.tsx      # Color-coded status badge
│   │   ├── status-filter.tsx     # Dropdown status filter
│   │   └── search-bar.tsx        # Real-time search input
│   ├── request/
│   │   ├── request-form.tsx      # Create request form
│   │   ├── request-detail.tsx    # Full request detail view
│   │   ├── countdown-timer.tsx   # Expiration countdown
│   │   ├── payment-modal.tsx     # Pay confirmation + loading
│   │   └── action-buttons.tsx    # Pay/Decline/Cancel buttons
│   └── shared/
│       ├── navbar.tsx            # Top navigation bar
│       ├── loading-spinner.tsx   # Reusable loading spinner
│       └── empty-state.tsx       # Empty state with CTA
├── lib/
│   ├── prisma.ts                 # Prisma client singleton
│   ├── auth.ts                   # NextAuth.js configuration
│   ├── validators.ts             # Zod validation schemas
│   └── utils.ts                  # Utility functions (cn, formatCurrency)
└── types/
    └── index.ts                  # TypeScript type definitions

prisma/
├── schema.prisma                 # Database schema
└── seed.ts                       # Seed data for development

e2e/
├── fixtures/
│   └── test-helpers.ts           # Auth helpers, test data factories
├── auth.spec.ts                  # US1: Registration + Login
├── create-request.spec.ts        # US2: Create payment request
├── dashboard.spec.ts             # US3: Dashboard tabs, filters, search
├── request-detail.spec.ts        # US4: Detail view + countdown
├── payment.spec.ts               # US5: Payment simulation
├── decline-cancel.spec.ts        # US6: Decline + Cancel
├── expiration.spec.ts            # US7: Expiration logic
└── shareable-link.spec.ts        # US8: Shareable links
```

**Structure Decision**: Single Next.js project (fullstack monorepo). API routes handle backend logic, App Router handles frontend. This is the standard pattern for Next.js applications and minimizes deployment complexity on Vercel.

## Data Model

### User Table

| Column | Type | Constraints |
|--------|------|-------------|
| id | String (CUID) | PK, auto-generated |
| email | String | UNIQUE, NOT NULL |
| name | String | nullable |
| passwordHash | String | NOT NULL |
| createdAt | DateTime | DEFAULT NOW() |
| updatedAt | DateTime | auto-updated |

### PaymentRequest Table

| Column | Type | Constraints |
|--------|------|-------------|
| id | String (CUID) | PK, auto-generated |
| senderId | String | FK → User.id, NOT NULL |
| recipientEmail | String | NOT NULL |
| recipientId | String | FK → User.id, nullable |
| amount | Decimal(10,2) | NOT NULL, CHECK > 0 |
| note | String | nullable, max 500 chars |
| status | Enum | DEFAULT 'PENDING' |
| shareableToken | String | UNIQUE, auto-generated |
| createdAt | DateTime | DEFAULT NOW() |
| expiresAt | DateTime | NOT NULL (created_at + 7 days) |
| updatedAt | DateTime | auto-updated |

### Status Enum

```
PENDING → PAID (recipient pays)
PENDING → DECLINED (recipient declines)
PENDING → CANCELLED (sender cancels)
PENDING → EXPIRED (7 days passed)
```

All other transitions are invalid.

### Indexes

- `payment_requests(senderId)` — for outgoing request queries
- `payment_requests(recipientEmail)` — for incoming request queries
- `payment_requests(status)` — for status filtering
- `payment_requests(shareableToken)` — for shareable link lookup

## API Contracts

### POST /api/register
- **Request**: `{ email: string, name?: string, password: string }`
- **Response 201**: `{ id: string, email: string, name: string }`
- **Response 400**: `{ error: string }` (validation failure)
- **Response 409**: `{ error: "Email already registered" }`

### POST /api/requests
- **Auth**: Required
- **Request**: `{ recipientEmail: string, amount: number, note?: string }`
- **Response 201**: `{ id, amount, recipientEmail, status, shareableToken, shareableLink, expiresAt }`
- **Response 400**: `{ error: string }` (validation failure)

### GET /api/requests?type=outgoing|incoming&status=PENDING&search=query
- **Auth**: Required
- **Response 200**: `{ requests: PaymentRequest[] }`

### GET /api/requests/[id]
- **Auth**: Required
- **Response 200**: `PaymentRequest` (with sender and recipient details)
- **Response 404**: `{ error: "Request not found" }`

### POST /api/requests/[id]/pay
- **Auth**: Required (must be recipient)
- **Response 200**: `{ success: true, request: PaymentRequest }`
- **Response 403**: `{ error: "Only the recipient can pay" }`
- **Response 400**: `{ error: "Request is not pending" }`

### POST /api/requests/[id]/decline
- **Auth**: Required (must be recipient)
- **Response 200**: `{ success: true, request: PaymentRequest }`

### POST /api/requests/[id]/cancel
- **Auth**: Required (must be sender)
- **Response 200**: `{ success: true, request: PaymentRequest }`

### GET /api/requests/shared/[token]
- **Auth**: Not required
- **Response 200**: `{ id, amount, note, senderName, senderEmail, status, createdAt, expiresAt }`

## Complexity Tracking

No constitution violations — the architecture follows standard Next.js patterns with minimal complexity.
