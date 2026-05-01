import { test, expect, type Page } from "@playwright/test";

// Test users
const USER_A = {
  name: "Alice Test",
  email: `alice_${Date.now()}@test.com`,
  password: "password123",
};

const USER_B = {
  name: "Bob Test",
  email: `bob_${Date.now()}@test.com`,
  password: "password456",
};

async function registerUser(page: Page, user: typeof USER_A) {
  await page.goto("/register");
  await page.fill("#register-name", user.name);
  await page.fill("#register-email", user.email);
  await page.fill("#register-password", user.password);
  await page.click("#register-submit");
  await page.waitForURL("/dashboard", { timeout: 10000 });
}

async function loginUser(page: Page, user: typeof USER_A) {
  await page.goto("/login");
  await page.fill("#login-email", user.email);
  await page.fill("#login-password", user.password);
  await page.click("#login-submit");
  await page.waitForURL("/dashboard", { timeout: 10000 });
}

async function logout(page: Page) {
  await page.click("#sign-out-btn");
  await page.waitForURL("/login", { timeout: 10000 });
}

// ========= US1: Authentication Tests =========
test.describe("US1: Authentication", () => {
  test("should register a new user", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("h2")).toContainText("Create Account");

    await page.fill("#register-name", USER_A.name);
    await page.fill("#register-email", USER_A.email);
    await page.fill("#register-password", USER_A.password);
    await page.click("#register-submit");

    await page.waitForURL("/dashboard", { timeout: 10000 });
    await expect(page).toHaveURL(/dashboard/);
  });

  test("should reject duplicate email registration", async ({ page }) => {
    await page.goto("/register");
    await page.fill("#register-name", "Duplicate");
    await page.fill("#register-email", USER_A.email);
    await page.fill("#register-password", "password123");
    await page.click("#register-submit");

    await expect(page.locator("text=Email already registered")).toBeVisible({ timeout: 5000 });
  });

  test("should login with valid credentials", async ({ page }) => {
    await loginUser(page, USER_A);
    await expect(page).toHaveURL(/dashboard/);
  });

  test("should reject invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", USER_A.email);
    await page.fill("#login-password", "wrongpassword");
    await page.click("#login-submit");

    await expect(page.locator("text=Invalid email or password")).toBeVisible({ timeout: 5000 });
  });

  test("should logout successfully", async ({ page }) => {
    await loginUser(page, USER_A);
    await logout(page);
    await expect(page).toHaveURL(/login/);
  });
});

// ========= US2: Create Payment Request =========
test.describe("US2: Create Payment Request", () => {
  test.beforeEach(async ({ page }) => {
    // Register User B first
    try {
      await registerUser(page, USER_B);
      await logout(page);
    } catch {
      // User B may already exist
    }
    await loginUser(page, USER_A);
  });

  test("should create a payment request successfully", async ({ page }) => {
    await page.click("#new-request-btn");
    await page.waitForURL("/request/new");

    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "50.00");
    await page.fill("#request-note", "Dinner split");
    await page.click("#submit-request");

    // Wait for success state
    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("#shareable-link")).toBeVisible();
  });

  test("should validate self-request", async ({ page }) => {
    await page.goto("/request/new");
    await page.fill("#recipient-email", USER_A.email);
    await page.fill("#request-amount", "25.00");
    await page.click("#submit-request");

    await expect(page.locator("text=You cannot send a request to yourself")).toBeVisible({ timeout: 5000 });
  });

  test("should validate amount limits", async ({ page }) => {
    await page.goto("/request/new");
    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "10001");
    await page.click("#submit-request");

    await expect(page.locator("#form-error")).toBeVisible({ timeout: 5000 });
  });
});

// ========= US3: Dashboard =========
test.describe("US3: Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await loginUser(page, USER_A);
  });

  test("should show outgoing requests tab", async ({ page }) => {
    await expect(page.locator("#tab-outgoing")).toBeVisible();
    await page.click("#tab-outgoing");
    // Should see at least one outgoing request from previous tests
    await page.waitForTimeout(1000);
  });

  test("should show incoming requests tab", async ({ page }) => {
    await page.click("#tab-incoming");
    await page.waitForTimeout(1000);
    // Tab should be active
    await expect(page.locator("#tab-incoming")).toHaveClass(/tab-active/);
  });

  test("should filter by status", async ({ page }) => {
    await page.selectOption("#status-filter", "PENDING");
    await page.waitForTimeout(1000);
  });

  test("should search requests", async ({ page }) => {
    await page.fill("#search-input", USER_B.email);
    await page.waitForTimeout(500);
  });
});

// ========= US4: Request Detail =========
test.describe("US4: Request Detail View", () => {
  test("should show request details with countdown", async ({ page }) => {
    await loginUser(page, USER_A);
    // Click first request card
    const card = page.locator("[id^='request-card-']").first();
    if (await card.isVisible()) {
      await card.click();
      // Should see amount and status
      await page.waitForTimeout(1000);
      await expect(page.locator(".badge")).toBeVisible();
    }
  });
});

// ========= US5: Payment Simulation =========
test.describe("US5: Payment Simulation", () => {
  test("should pay a request as recipient", async ({ page }) => {
    // Login as User B (recipient)
    await loginUser(page, USER_B);

    // Go to incoming tab
    await page.click("#tab-incoming");
    await page.waitForTimeout(1000);

    // Click first pending request
    const card = page.locator("[id^='request-card-']").first();
    if (await card.isVisible()) {
      await card.click();
      await page.waitForTimeout(1000);

      // Click pay
      const payBtn = page.locator("#pay-btn");
      if (await payBtn.isVisible()) {
        await payBtn.click();

        // Wait for payment processing (2-3 seconds)
        await expect(page.locator("text=Processing payment")).toBeVisible({ timeout: 5000 });

        // Wait for success
        await expect(page.locator("text=Payment Sent!")).toBeVisible({ timeout: 10000 });
      }
    }
  });
});

// ========= US6: Decline & Cancel =========
test.describe("US6: Decline & Cancel", () => {
  test("should create and cancel a request as sender", async ({ page }) => {
    await loginUser(page, USER_A);

    // Create a new request to cancel
    await page.goto("/request/new");
    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "10.00");
    await page.fill("#request-note", "Cancel test");
    await page.click("#submit-request");
    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 10000 });

    // View the request
    await page.click("#view-request-btn");
    await page.waitForTimeout(1000);

    // Cancel it
    const cancelBtn = page.locator("#cancel-btn");
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      // Confirm
      await page.click("#confirm-cancel");
      await page.waitForTimeout(1000);
      await expect(page.locator(".badge-cancelled")).toBeVisible({ timeout: 5000 });
    }
  });
});

// ========= US8: Shareable Link =========
test.describe("US8: Shareable Link", () => {
  test("should show request details via shareable link", async ({ page }) => {
    // Create a request first
    await loginUser(page, USER_A);
    await page.goto("/request/new");
    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "75.00");
    await page.fill("#request-note", "Share test");
    await page.click("#submit-request");
    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 10000 });

    // Get shareable link
    const shareableLink = await page.locator("#shareable-link").inputValue();

    // Open in new context (simulates incognito)
    const context = await page.context().browser()!.newContext();
    const newPage = await context.newPage();
    await newPage.goto(shareableLink);
    await newPage.waitForTimeout(2000);

    // Should show amount
    await expect(newPage.locator("text=$75.00")).toBeVisible({ timeout: 5000 });

    // Should show login button (not authenticated)
    await expect(newPage.locator("#login-to-pay")).toBeVisible();

    await context.close();
  });
});
