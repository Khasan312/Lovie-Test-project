# Feature Specification: P2P Payment Request

**Feature Branch**: `feat/p2p-payment-request`  
**Created**: 2026-05-01  
**Status**: Approved  
**Input**: User description: "Build a consumer fintech app feature that allows users to request money from friends — similar to Venmo's Request or Cash App payment requests."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - User Registration & Authentication (Priority: P1)

A new user visits the app and creates an account using their email and a password. Returning users log in with their credentials. Upon successful authentication, users are redirected to their dashboard.

**Why this priority**: Authentication is the foundational gate — no other feature works without it. Every action in the app requires knowing who the user is.

**Independent Test**: Can be fully tested by registering a new user, logging out, then logging back in. Delivers a secure session management system.

**Acceptance Scenarios**:

1. **Given** an unregistered user, **When** they submit email + password on the register form, **Then** a new account is created and they are redirected to the dashboard
2. **Given** a registered user, **When** they submit correct credentials on the login form, **Then** they are authenticated and redirected to the dashboard
3. **Given** a user, **When** they submit an invalid email format, **Then** an error message "Please enter a valid email address" is displayed
4. **Given** a user, **When** they submit a password shorter than 8 characters, **Then** an error message "Password must be at least 8 characters" is displayed
5. **Given** a user, **When** they click "Sign out", **Then** their session is destroyed and they are redirected to the login page

---

### User Story 2 - Create Payment Request (Priority: P1)

An authenticated user creates a payment request by entering the recipient's email address, an amount, and an optional note. The system validates all inputs, creates the request with a unique ID and shareable link, and provides confirmation.

**Why this priority**: This is the core value proposition of the app — without request creation, no other features have meaning.

**Independent Test**: Can be tested by logging in, filling the request form, submitting it, and verifying the request appears in the outgoing list. Delivers the primary user value.

**Acceptance Scenarios**:

1. **Given** an authenticated user on the "New Request" page, **When** they enter a valid email, amount ($50.00), and note ("Dinner split"), **Then** a payment request is created with status "Pending" and a shareable link is generated
2. **Given** a user creating a request, **When** they enter amount `0` or negative, **Then** an error "Amount must be greater than $0.00" is shown
3. **Given** a user creating a request, **When** they enter amount with more than 2 decimal places (e.g., $50.123), **Then** the amount is rounded to 2 decimal places ($50.12)
4. **Given** a user creating a request, **When** they enter an invalid email format, **Then** an error "Please enter a valid email address" is shown
5. **Given** a user creating a request, **When** they enter their own email as recipient, **Then** an error "You cannot send a request to yourself" is shown
6. **Given** a user creating a request, **When** they enter amount exceeding $10,000.00, **Then** an error "Maximum request amount is $10,000.00" is shown
7. **Given** a successful request creation, **When** the confirmation is shown, **Then** display the unique shareable link and a "Copy Link" button
8. **Given** a successful request creation, **Then** the request `expires_at` is set to exactly 7 days from creation time

---

### User Story 3 - Request Management Dashboard (Priority: P1)

An authenticated user views their dashboard showing two tabs: "Outgoing" (requests they sent) and "Incoming" (requests sent to them). Each tab displays request cards with status, amount, and recipient/sender info. Users can filter by status and search by name/email.

**Why this priority**: The dashboard is the hub of the app — users need to see and manage their requests to take action on them.

**Independent Test**: Can be tested by creating multiple requests with different statuses, then verifying correct tab display, filtering, and search. Delivers the management interface.

**Acceptance Scenarios**:

1. **Given** a user with outgoing requests, **When** they navigate to the Dashboard and select "Outgoing" tab, **Then** all requests they sent are displayed with status badges (Pending 🟡, Paid ✅, Declined ❌, Expired ⏰)
2. **Given** a user with incoming requests, **When** they select "Incoming" tab, **Then** all requests sent to their email are displayed with "Pay" and "Decline" action buttons for pending requests
3. **Given** a user on any tab, **When** they select a status filter (e.g., "Pending"), **Then** only requests with that status are displayed
4. **Given** a user on any tab, **When** they type in the search box, **Then** requests are filtered by sender/recipient email or name in real-time
5. **Given** a user with no requests, **When** they view either tab, **Then** an empty state message is shown: "No requests yet" with a CTA to create one
6. **Given** multiple requests, **Then** they are sorted by creation date (newest first)

---

### User Story 4 - Request Detail View (Priority: P2)

A user clicks on a request card to see full details including amount, note, sender/recipient info, timestamps, status, and expiration countdown. For incoming pending requests, "Pay" and "Decline" buttons are shown. For outgoing pending requests, a "Cancel" button is shown.

**Why this priority**: Detail view enables users to take action on requests and provides the complete information needed for decision-making.

**Independent Test**: Can be tested by navigating to a request's detail page and verifying all information and action buttons are correct based on the user's role (sender vs recipient).

**Acceptance Scenarios**:

1. **Given** a request detail page, **Then** the following information is displayed: amount, note (if any), sender email/name, recipient email/name, creation date, expiration date, current status
2. **Given** an incoming pending request, **When** the recipient views details, **Then** "Pay" and "Decline" buttons are visible and enabled
3. **Given** an outgoing pending request, **When** the sender views details, **Then** a "Cancel" button is visible and enabled
4. **Given** a pending request, **Then** a countdown timer shows time remaining until expiration (e.g., "Expires in 5 days 3 hours")
5. **Given** a non-pending request (paid/declined/expired/cancelled), **Then** no action buttons are shown, only the final status
6. **Given** a request with no note, **Then** the note section displays "No note added"

---

### User Story 5 - Payment Fulfillment Simulation (Priority: P2)

When a recipient clicks "Pay" on an incoming pending request, the system simulates payment processing with a loading state (2-3 seconds), then shows a success confirmation animation. The request status updates to "Paid" and is reflected on both the sender's and recipient's dashboards.

**Why this priority**: Payment fulfillment completes the core transaction loop — it's the primary call-to-action for request recipients.

**Independent Test**: Can be tested by creating a request between two users, logging in as the recipient, clicking "Pay", verifying the loading animation, success screen, and status update on both users' dashboards.

**Acceptance Scenarios**:

1. **Given** a recipient viewing an incoming pending request, **When** they click "Pay", **Then** a loading spinner is displayed for 2-3 seconds with text "Processing payment..."
2. **Given** payment processing completes, **Then** a success animation is shown with a checkmark and text "Payment sent! $XX.XX has been paid to [sender]"
3. **Given** a successful payment, **Then** the request status changes to "Paid" in the database
4. **Given** a successful payment, **When** the sender views their dashboard, **Then** the request shows status "Paid" ✅
5. **Given** a successful payment, **When** the recipient views their dashboard, **Then** the request shows status "Paid" ✅
6. **Given** an expired request, **When** the recipient tries to pay, **Then** an error "This request has expired and cannot be paid" is shown

---

### User Story 6 - Decline & Cancel Requests (Priority: P2)

Recipients can decline incoming pending requests. Senders can cancel their own outgoing pending requests. Both actions update the request status immediately.

**Why this priority**: Users need the ability to refuse or withdraw requests to have complete control over their payment interactions.

**Independent Test**: Can be tested by creating a request, then declining as the recipient (or cancelling as the sender), and verifying the status update.

**Acceptance Scenarios**:

1. **Given** a recipient viewing an incoming pending request, **When** they click "Decline", **Then** a confirmation dialog asks "Are you sure you want to decline this request?"
2. **Given** the recipient confirms decline, **Then** the request status changes to "Declined" and the page updates
3. **Given** a sender viewing an outgoing pending request, **When** they click "Cancel", **Then** a confirmation dialog asks "Are you sure you want to cancel this request?"
4. **Given** the sender confirms cancel, **Then** the request status changes to "Cancelled" and the page updates
5. **Given** a non-pending request, **Then** decline/cancel buttons are not shown

---

### User Story 7 - Request Expiration (Priority: P3)

Requests automatically expire after 7 days if not paid or declined. The expiration is checked on every request load. Expired requests display an "Expired" status and cannot be paid.

**Why this priority**: Expiration prevents stale requests from cluttering dashboards and creates urgency for recipients to act.

**Independent Test**: Can be tested by creating a request with a manually set short expiration, waiting for it to pass, and verifying the status changes to "Expired".

**Acceptance Scenarios**:

1. **Given** a pending request that has passed its `expires_at` timestamp, **When** any user views this request, **Then** the status is automatically updated to "Expired"
2. **Given** an expired request, **When** the recipient tries to click "Pay", **Then** the button is disabled and shows "Request expired"
3. **Given** a pending request, **Then** the detail view shows a countdown: "Expires in X days Y hours"
4. **Given** a request expiring within 24 hours, **Then** the countdown is displayed in red with urgency styling

---

### User Story 8 - Shareable Request Link (Priority: P3)

Each payment request has a unique shareable link. When a non-authenticated user opens the link, they see request details and are prompted to log in to take action. When an authenticated recipient opens the link, they can directly pay or decline.

**Why this priority**: Shareable links enable request distribution via messaging apps, email, etc. — expanding the reach beyond in-app interactions.

**Independent Test**: Can be tested by creating a request, copying the shareable link, opening it in an incognito window, and verifying the correct information is displayed.

**Acceptance Scenarios**:

1. **Given** a shareable link URL, **When** any user opens it, **Then** the request details (amount, note, sender) are displayed publicly
2. **Given** an unauthenticated user on a shareable link page, **Then** a "Log in to Pay" button is shown
3. **Given** an authenticated recipient on a shareable link page, **Then** "Pay" and "Decline" buttons are shown
4. **Given** an expired/paid/declined request shareable link, **Then** the current status is shown and no action buttons are displayed

---

### Edge Cases

- **Concurrent payments**: Two users try to pay the same request simultaneously → only one should succeed (optimistic locking)
- **Self-request**: User tries to create a request to their own email → rejected with clear error
- **Non-existent recipient**: Request sent to an email with no account → request is still created, visible when that user signs up
- **Decimal edge cases**: Amounts like $0.01, $9999.99, $10000.00 (boundary), $10000.01 (exceeds limit)
- **Long notes**: Notes at exactly 500 characters, 501 characters (rejected)
- **Session expiry**: User's session expires while filling the form → redirect to login, preserve form data if possible
- **Database unavailable**: Graceful error handling if PostgreSQL connection fails
- **Empty search**: Search with empty string returns all results
- **Special characters**: Email with `+` symbol (e.g., `user+tag@email.com`) should be accepted

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to register with email and password
- **FR-002**: System MUST authenticate users and manage sessions via NextAuth.js
- **FR-003**: System MUST validate email format using RFC 5322 standard
- **FR-004**: System MUST validate amounts: > $0.00, ≤ $10,000.00, exactly 2 decimal places
- **FR-005**: System MUST create payment requests with unique IDs and shareable tokens
- **FR-006**: System MUST store all monetary values as `Decimal(10,2)` in PostgreSQL
- **FR-007**: System MUST display requests in two tabs: Outgoing and Incoming
- **FR-008**: System MUST support filtering by status (All, Pending, Paid, Declined, Expired, Cancelled)
- **FR-009**: System MUST support real-time search by sender/recipient email
- **FR-010**: System MUST simulate payment processing with a 2-3 second loading state
- **FR-011**: System MUST automatically expire requests 7 days after creation
- **FR-012**: System MUST prevent payment on expired requests
- **FR-013**: System MUST generate shareable links for each request
- **FR-014**: System MUST be responsive: mobile (320px+) and desktop (1024px+)
- **FR-015**: System MUST hash passwords using bcrypt before storage

### Key Entities

- **User**: Represents an app user. Attributes: id, email, name, passwordHash, createdAt, updatedAt
- **PaymentRequest**: Represents a money request between two users. Attributes: id, senderId, recipientEmail, recipientId (nullable — filled when recipient has an account), amount, note, status, shareableToken, createdAt, expiresAt, updatedAt

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can complete registration and login flow in under 30 seconds
- **SC-002**: Users can create a payment request in under 15 seconds (form fill + submit)
- **SC-003**: Dashboard loads within 2 seconds with up to 100 requests
- **SC-004**: Payment simulation completes within 3 seconds with clear visual feedback
- **SC-005**: All 8 user stories pass E2E testing with video evidence
- **SC-006**: App works on mobile (375px) and desktop (1440px) viewports without horizontal scroll
- **SC-007**: All E2E tests produce automated video recordings

## Assumptions

- Users have modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Users have stable internet connectivity (no offline mode required)
- USD is the only supported currency for v1
- There is no real payment gateway — payment fulfillment is simulated
- Users are identified by email — one account per email
- No notification system (email/push) in v1 — users check dashboard manually
- No rate limiting in v1 (acceptable for demo purposes)
- The app will be deployed on Vercel with a Neon PostgreSQL database
- Maximum of ~100 concurrent users for demo purposes
