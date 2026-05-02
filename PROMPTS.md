# AI Prompts & Development Process

The prompts below document how I directed the AI assistant throughout the project. Each prompt reflects a deliberate decision about architecture, UX, or testing strategy.

---

## Phase 1: Project Setup & Specification

**Prompt 1:**
> I need to build a P2P Payment Request feature for a take-home assignment, something like "Request Money" in Venmo or Cash App. The assignment requires using GitHub Spec-Kit. Figure out how it works and generate all the necessary files: constitution, spec, plan, and tasks. The spec should cover: creating a payment request, a dashboard with tabs and filters, a request detail page, payment simulation, decline/cancel flows, 7-day expiration, and shareable links.

**Prompt 2:**
> Set up a Next.js project with TypeScript. Use PostgreSQL via Neon (serverless) for the database, Prisma as the ORM, and NextAuth.js for authentication. Configure the database schema for users and payment requests, store amounts as Decimal(10,2), and implement statuses as a state machine: PENDING → PAID / DECLINED / CANCELLED / EXPIRED.

---

## Phase 2: Core Feature Development

**Prompt 3:**
> Build the authentication flow: a registration page (name, email, password), login page, and the API routes for both. Hash passwords with bcrypt, use JWT sessions. Add form validation with Zod and clear error messages.

**Prompt 4:**
> Build the payment request creation form. Fields: recipient email, amount ($0.01 to $10,000), optional note. On creation, generate a unique shareable token with a 7-day expiration. After successful creation, show a screen with a copyable link.

**Prompt 5:**
> Now the dashboard. I need two tabs: "Outgoing" (requests I sent) and "Incoming" (requests sent to me). Add a status filter (All, Pending, Paid, Declined, Expired, Cancelled) and a search input. Each request card should display the amount, recipient/sender, status badge, and creation time.

**Prompt 6:**
> Build the request detail page. Show all info with a countdown timer until expiration. For the sender show the QR code and shareable link. For the recipient show "Pay" and "Decline" buttons. For the sender on pending requests show a "Cancel" button with a confirmation dialog. Simulate payment with a 2-3 second delay and confetti animation on success.

**Prompt 7:**
> Build a public page for the shareable link (`/request/shared/[token]`). It should load the request data by token, show the amount and sender info. If the user isn't logged in show a "Log in to Pay" button. If logged in and it's the recipient show Pay/Decline buttons.

---

## Phase 3: Design

**Prompt 8:**
> Check out lovie.co and style our app to match. Extract their color palette, typography, and component styles. I need a clean light theme: white background, their brand colors.

**Prompt 9:**
> The navbar and card backgrounds are hard to read, there are leftover dark theme styles. Switch everything to a proper light mode: white navbar with blur effect, visible card shadows/borders on white background, normal text contrast.

---

## Phase 4: Logic Fixes

**Prompt 10:**
> The QR code placement is wrong. Right now it shows up for the recipient when they open the request details, that's illogical. The QR should be shown to the sender so they can show it to the recipient to scan. Move the QR code to: (1) the success screen after creating a request, and (2) the request detail page but only for the sender. Don't show it to the recipient at all.

**Prompt 11:**
> Fix the React error: "Cannot update a component (Router) while rendering a different component". The `router.push` call is happening during render. Move the auth check into a `useEffect` and show a spinner while the session is loading.

---

## Phase 5: E2E Testing & Deployment

**Prompt 12:**
> Write Playwright E2E tests covering all user stories: registration, login, logout, invalid credentials, creating a request, self-request validation, amount limits, dashboard tabs filters search, detail page, payment simulation, cancelling a request, and shareable link.

**Prompt 13:**
> Tests are failing due to Neon DB cold starts (ETIMEDOUT) and because each test block creates a new browser context and loses the session. Fix it: (1) use `test.describe.serial` so tests run sequentially, (2) register users via API with retry logic, (3) increase timeouts for the remote DB, (4) in the amount validation test, programmatically remove the HTML5 `max` attribute to test our JS validation instead of the browser's built-in validation.

**Prompt 14:**
> Deploy the final version to Vercel with all the changes.

---

## Phase 6: Fintech UI Enhancements

**Prompt 15:**
> Let's make the main dashboard more visually appealing, similar to popular fintech apps like PayPal or Venmo. Add a user greeting and implement a "Recent Contacts" feature as a horizontal carousel with circular avatars, so I can click on a friend and quickly send them a request (prefilling their email).

**Prompt 16:**
> Let's further improve the dashboard by adding a notification bell (Actionable Alerts) next to the PayRequest logo. If the user has unpaid incoming requests (PENDING status), the bell should display a red badge with the number of requests. Clicking the bell should redirect the user to the "Incoming" tab filtered by "PENDING". The bell itself should always be visible.
