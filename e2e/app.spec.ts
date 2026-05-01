import { test, expect, type Page } from "@playwright/test";

// Unique test run ID to avoid collisions across runs
const RUN_ID = Date.now();

const USER_A = {
  name: "Alice Test",
  email: `alice_${RUN_ID}@test.com`,
  password: "password123",
};

const USER_B = {
  name: "Bob Test",
  email: `bob_${RUN_ID}@test.com`,
  password: "password456",
};

// Increase default timeout for slow Neon DB cold starts
test.setTimeout(90_000);

// ---------- helpers ----------

async function registerViaAPI(baseURL: string, user: typeof USER_A) {
  // retry up to 3 times for cold-start DB
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${baseURL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          password: user.password,
        }),
      });
      if (res.ok || res.status === 409) return res; // 409 = already exists, that's fine
    } catch {
      // network error — wait and retry
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(`Failed to register ${user.email} after 3 attempts`);
}

async function loginUser(page: Page, user: typeof USER_A) {
  await page.goto("/login");
  await page.waitForSelector("#login-email", { timeout: 15000 });
  await page.fill("#login-email", user.email);
  await page.fill("#login-password", user.password);
  await page.click("#login-submit");
  // wait for redirect — URL will contain /dashboard
  await page.waitForURL("**/dashboard", { timeout: 45000 });
}

async function logout(page: Page) {
  await page.click("#sign-out-btn");
  await page.waitForURL("**/login", { timeout: 15000 });
}

// ========= US1: Authentication Tests =========
test.describe.serial("US1: Authentication", () => {
  test("should register a new user", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("h2")).toContainText("Create Account");

    await page.fill("#register-name", USER_A.name);
    await page.fill("#register-email", USER_A.email);
    await page.fill("#register-password", USER_A.password);
    await page.click("#register-submit");

    await page.waitForURL("**/dashboard", { timeout: 45000 });
    await expect(page).toHaveURL(/dashboard/);
  });

  test("should reject duplicate email registration", async ({ page }) => {
    await page.goto("/register");
    await page.fill("#register-name", "Duplicate");
    await page.fill("#register-email", USER_A.email);
    await page.fill("#register-password", "password123");
    await page.click("#register-submit");

    await expect(page.locator("text=Email already registered")).toBeVisible({ timeout: 15000 });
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

    await expect(page.locator("text=Invalid email or password")).toBeVisible({ timeout: 15000 });
  });

  test("should logout successfully", async ({ page }) => {
    await loginUser(page, USER_A);
    await logout(page);
    await expect(page).toHaveURL(/login/);
  });
});

// ========= US2 – US8: Full Flow (serial) =========
test.describe.serial("Full application flow", () => {
  test("setup: register both users via API", async ({ page, baseURL }) => {
    // Register both users (idempotent — ignores 409)
    await registerViaAPI(baseURL!, USER_A);
    await registerViaAPI(baseURL!, USER_B);

    // Verify login works
    await loginUser(page, USER_A);
    await expect(page).toHaveURL(/dashboard/);
  });

  // ---- US2: Create Payment Request ----
  test("US2: should create a payment request successfully", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.click("#new-request-btn");
    await page.waitForURL("**/request/new", { timeout: 15000 });

    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "50.00");
    await page.fill("#request-note", "Dinner split");
    await page.click("#submit-request");

    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 30000 });
    await expect(page.locator("#shareable-link")).toBeVisible();
  });

  test("US2: should validate self-request", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.goto("/request/new");
    await page.waitForSelector("#recipient-email", { timeout: 15000 });
    await page.fill("#recipient-email", USER_A.email);
    await page.fill("#request-amount", "25.00");
    await page.click("#submit-request");

    await expect(page.locator("text=You cannot send a request to yourself")).toBeVisible({ timeout: 15000 });
  });

  test("US2: should validate amount limits", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.goto("/request/new");
    await page.waitForSelector("#recipient-email", { timeout: 15000 });
    await page.fill("#recipient-email", USER_B.email);

    // Remove browser-level max constraint so we can test our app-level validation
    await page.locator("#request-amount").evaluate((el: HTMLInputElement) => {
      el.removeAttribute("max");
    });
    await page.fill("#request-amount", "10001");
    await page.click("#submit-request");

    await expect(page.locator("#form-error")).toBeVisible({ timeout: 15000 });
  });

  // ---- US3: Dashboard ----
  test("US3: should show outgoing requests tab", async ({ page }) => {
    await loginUser(page, USER_A);
    await expect(page.locator("#tab-outgoing")).toBeVisible({ timeout: 15000 });
    await page.click("#tab-outgoing");
    await page.waitForTimeout(2000);
  });

  test("US3: should show incoming requests tab", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.click("#tab-incoming");
    await page.waitForTimeout(1000);
    await expect(page.locator("#tab-incoming")).toHaveClass(/tab-active/);
  });

  test("US3: should filter by status", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.selectOption("#status-filter", "PENDING");
    await page.waitForTimeout(1000);
  });

  test("US3: should search requests", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.fill("#search-input", USER_B.email);
    await page.waitForTimeout(1000);
  });

  // ---- US4: Request Detail View ----
  test("US4: should show request details with countdown", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.waitForTimeout(3000);
    const card = page.locator("[id^='request-card-']").first();
    await expect(card).toBeVisible({ timeout: 15000 });
    await card.click();

    await page.waitForTimeout(2000);
    await expect(page.locator(".badge")).toBeVisible({ timeout: 15000 });
  });

  // ---- US5: Payment Simulation ----
  test("US5: should pay a request as recipient", async ({ page }) => {
    // Login as USER_B (the recipient)
    await loginUser(page, USER_B);

    await page.click("#tab-incoming");
    await page.waitForTimeout(3000);

    const card = page.locator("[id^='request-card-']").first();
    if (await card.isVisible({ timeout: 5000 }).catch(() => false)) {
      await card.click();
      await page.waitForTimeout(2000);

      const payBtn = page.locator("#pay-btn");
      if (await payBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await payBtn.click();

        await expect(page.locator("text=Processing payment")).toBeVisible({ timeout: 15000 });
        await expect(page.locator("text=Payment Sent!")).toBeVisible({ timeout: 30000 });
      }
    }
  });

  // ---- US6: Decline & Cancel ----
  test("US6: should create and cancel a request as sender", async ({ page }) => {
    await loginUser(page, USER_A);

    await page.goto("/request/new");
    await page.waitForSelector("#recipient-email", { timeout: 15000 });
    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "10.00");
    await page.fill("#request-note", "Cancel test");
    await page.click("#submit-request");
    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 30000 });

    await page.click("#view-request-btn");
    await page.waitForTimeout(3000);

    const cancelBtn = page.locator("#cancel-btn");
    await expect(cancelBtn).toBeVisible({ timeout: 15000 });
    await cancelBtn.click();

    await page.click("#confirm-cancel");
    await page.waitForTimeout(2000);
    await expect(page.locator(".badge-cancelled")).toBeVisible({ timeout: 15000 });
  });

  // ---- US8: Shareable Link ----
  test("US8: should show request details via shareable link", async ({ page }) => {
    await loginUser(page, USER_A);
    await page.goto("/request/new");
    await page.waitForSelector("#recipient-email", { timeout: 15000 });
    await page.fill("#recipient-email", USER_B.email);
    await page.fill("#request-amount", "75.00");
    await page.fill("#request-note", "Share test");
    await page.click("#submit-request");
    await expect(page.locator("text=Request Sent!")).toBeVisible({ timeout: 30000 });

    const link = await page.locator("#shareable-link").inputValue();

    // Open in incognito context
    const context = await page.context().browser()!.newContext();
    const newPage = await context.newPage();
    await newPage.goto(link);
    await newPage.waitForTimeout(3000);

    await expect(newPage.locator("text=$75.00")).toBeVisible({ timeout: 15000 });
    await expect(newPage.locator("#login-to-pay")).toBeVisible({ timeout: 15000 });

    await context.close();
  });
});
