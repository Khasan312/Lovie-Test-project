# P2P Payment Request Constitution

## Core Principles

### I. Financial Data Integrity (NON-NEGOTIABLE)
- All monetary amounts MUST use `Decimal(10,2)` — never floating-point types
- Currency operations MUST preserve precision (no rounding errors)
- All financial state changes MUST be atomic (database transactions)
- Payment status transitions MUST follow a strict state machine: `pending → paid|declined|expired|cancelled`
- No status can transition backwards (e.g., `paid` cannot become `pending`)

### II. Security-First
- All API endpoints MUST require authentication (except shareable link view)
- Users can only modify their own resources (sender cancels, recipient pays/declines)
- Input validation MUST happen on both client and server side
- SQL injection, XSS, and CSRF protections are mandatory
- Sensitive data (passwords) MUST be hashed with bcrypt
- Environment secrets MUST never be committed to version control

### III. Type Safety
- TypeScript strict mode enabled across the entire codebase
- No `any` types — use proper interfaces and type guards
- API request/response types MUST be explicitly defined
- Database queries MUST use Prisma's type-safe client

### IV. Test-Driven Quality
- E2E tests MUST cover all critical user journeys
- Tests MUST be independently runnable and deterministic
- Test data MUST be isolated — no shared state between tests
- All tests MUST produce video recordings for review

### V. User Experience First
- All interactions MUST provide immediate visual feedback
- Loading states MUST be shown for async operations
- Error messages MUST be user-friendly (not technical stack traces)
- Mobile-responsive design is mandatory — mobile-first approach
- Accessibility: semantic HTML, ARIA labels, keyboard navigation

### VI. Simplicity Over Cleverness
- Prefer explicit code over abstractions
- Use established patterns (REST API, server components)
- Minimize external dependencies — use framework built-ins when possible
- No premature optimization — ship working code first
- YAGNI: Don't build features that aren't in the spec

## Technology Constraints

- **Runtime**: Node.js 18+ with TypeScript 5+
- **Framework**: Next.js 14 (App Router) — fullstack
- **Database**: PostgreSQL via Prisma ORM
- **Authentication**: NextAuth.js with Credentials provider
- **UI**: shadcn/ui + Tailwind CSS
- **Testing**: Playwright for E2E with video recording
- **Deployment**: Vercel (serverless)

## Development Workflow

1. Spec-first: Write/update specification before any code changes
2. Branch per feature: All work happens on feature branches
3. Atomic commits: Each commit should represent a single logical change
4. Test before merge: All E2E tests must pass before deployment
5. Code review: All changes must be reviewed (self-review acceptable for solo)

## Governance

- This constitution supersedes all ad-hoc decisions
- Any changes to core principles require explicit documentation
- Financial integrity principles (Section I) are immutable

**Version**: 1.0.0 | **Ratified**: 2026-05-01 | **Last Amended**: 2026-05-01
