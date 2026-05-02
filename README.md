# PayRequest — P2P Payment Request Feature

> A consumer fintech web application for peer-to-peer payment requests. Built as a spec-driven interview assignment for Lovie.

## 🚀 Live Demo

- **URL**: [https://interview-assignment-seven.vercel.app](https://interview-assignment-seven.vercel.app)

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 **Authentication** | Email/password registration & login with JWT sessions |
| 💸 **Create Requests** | Send payment requests with amount, note, and 7-day expiration |
| 📊 **Dashboard** | Outgoing/Incoming tabs with status filters and real-time search |
| 💳 **Payment Simulation** | Simulated payment processing with loading animation |
| ❌ **Decline/Cancel** | Recipients decline, senders cancel — with confirmation dialogs |
| ⏰ **Auto-Expiration** | Requests expire after 7 days with countdown timers |
| 🔗 **Shareable Links** | Unique links for sharing requests via messaging apps |
| 👥 **Recent Contacts** | Horizontal carousel of recent contacts for quick 1-tap pre-filled requests |
| 🔔 **Actionable Alerts** | Smart notification bell indicating unpaid incoming requests |
| 📱 **Responsive Design** | Mobile-first design (375px → 1440px) |
| 🎬 **E2E Tests** | Playwright tests with video recordings |

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database | PostgreSQL via Neon (serverless) |
| ORM | Prisma 7 |
| Auth | NextAuth.js v5 (Credentials + JWT) |
| Styling | Tailwind CSS + Custom CSS Design System |
| Icons | Lucide React |
| Validation | Zod v4 |
| Testing | Playwright (E2E with video recording) |
| Deployment | Vercel |

## 📁 Project Structure

```
specs/p2p-payment-request/     # Spec-Kit artifacts
├── constitution.md            # Project governing principles
├── spec.md                    # Feature specification (8 user stories)
├── plan.md                    # Technical implementation plan
└── tasks.md                   # Task breakdown (71 tasks)

src/
├── app/                       # Next.js App Router
│   ├── api/                   # API routes (REST)
│   │   ├── register/          # POST /api/register
│   │   └── requests/          # CRUD payment requests
│   ├── dashboard/             # Main dashboard page
│   ├── login/                 # Login page
│   ├── register/              # Registration page
│   └── request/               # Request detail + shareable link
├── lib/                       # Core utilities
│   ├── auth.ts                # NextAuth.js config
│   ├── prisma.ts              # Prisma client singleton
│   ├── utils.ts               # Formatting + helpers
│   └── validators.ts          # Zod schemas
└── types/                     # TypeScript definitions

prisma/
├── schema.prisma              # Database schema
└── migrations/                # SQL migrations

e2e/
└── app.spec.ts                # Playwright E2E tests
```

## 🚦 Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database (Neon recommended)

### Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd Interview_Assignment

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL

# 4. Run database migrations
npx prisma migrate dev

# 5. Generate Prisma client
npx prisma generate

# 6. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests

```bash
# Install Playwright browsers
npx playwright install chromium

# Run E2E tests with video recording
npx playwright test

# View test report
npx playwright show-report
```

## 📐 Architecture Decisions

### State Machine
Payment requests follow a strict state machine:
```
PENDING → PAID      (recipient pays)
PENDING → DECLINED  (recipient declines)
PENDING → CANCELLED (sender cancels)
PENDING → EXPIRED   (7 days elapsed)
```
All other transitions are invalid — enforced at the API level.

### Financial Data Integrity
- All amounts stored as `Decimal(10,2)` in PostgreSQL
- Amount validation: > $0.00, ≤ $10,000.00
- Atomic database transactions for status changes
- Optimistic locking via status check during payment

### Security
- Passwords hashed with bcrypt (12 rounds)
- JWT-based session management
- Server-side validation on all API endpoints
- Role-based access control (sender vs recipient)
- CSRF protection via NextAuth.js

## 🤖 AI Tools Used

- **Gemini (Antigravity)** — Architecture design, code generation, spec writing, debugging

## 📝 Spec-Kit Workflow

This project follows the Spec-Kit SDD (Spec-Driven Development) workflow:

1. **Constitution** → `specs/p2p-payment-request/constitution.md`
2. **Specification** → `specs/p2p-payment-request/spec.md`
3. **Plan** → `specs/p2p-payment-request/plan.md`
4. **Tasks** → `specs/p2p-payment-request/tasks.md`
5. **Implementation** → Source code in `src/`
6. **Verification** → E2E tests in `e2e/`

## License

MIT — Built for Lovie interview assignment.
