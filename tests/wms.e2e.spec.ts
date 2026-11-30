import { expect, test, type Page } from "@playwright/test";

const API_URL = (process.env.E2E_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");

const ADMIN_USER = process.env.E2E_ADMIN_USER || "";
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || "";
const TECH_USER = process.env.E2E_TECH_USER || "";
const TECH_PASS = process.env.E2E_TECH_PASS || "";
const AUDITOR_USER = process.env.E2E_AUDITOR_USER || "";
const AUDITOR_PASS = process.env.E2E_AUDITOR_PASS || "";

function assertCredentialsConfigured() {
  if (!ADMIN_USER || !ADMIN_PASS || !TECH_USER || !TECH_PASS || !AUDITOR_USER || !AUDITOR_PASS) {
    throw new Error(
      "Missing E2E_* credentials in environment. Configure E2E_ADMIN_USER/PASS, E2E_TECH_USER/PASS, and E2E_AUDITOR_USER/PASS."
    );
  }
}

function attachConsoleErrorTracker(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Ignore expected browser network logs for intentional negative API tests (400/401/403/409).
      if (!text.includes("Failed to load resource: the server responded with a status of")) {
        errors.push(`console.error: ${text}`);
      }
    }
  });
  return errors;
}

async function loginAs(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', password);
  await page.click('[data-testid="login-submit"]');
  await expect(page).toHaveURL(/\/dashboard/);
}

async function logout(page: Page) {
  await page.click('[data-testid="topbar-logout"]');
  await expect(page).toHaveURL(/\/login/);
}

test.describe("GridSync WMS End-to-End Suite", () => {
  test.beforeAll(() => {
    assertCredentialsConfigured();
  });

  test("1-3 & 14: Role-based login, navigation, and unauthorized endpoint enforcement", async ({
    page,
    request,
  }) => {
    const errors = attachConsoleErrorTracker(page);

    // 14a. Unauthenticated user redirected to login
    await page.goto("/warehouse");
    await expect(page).toHaveURL(/\/login/);

    // 14b. Unauthenticated API calls return 401
    const unauthLocations = await request.get(`${API_URL}/locations/`);
    expect(unauthLocations.status()).toBe(401);
    const unauthUsers = await request.get(`${API_URL}/users/`);
    expect(unauthUsers.status()).toBe(401);
    const unauthDashboard = await request.get(`${API_URL}/dashboard/`);
    expect(unauthDashboard.status()).toBe(401);

    // 1. Login as Admin
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await expect(page.getByRole("link", { name: "User Management" })).toBeVisible();
    await logout(page);

    // 2. Login as Technician
    await loginAs(page, TECH_USER, TECH_PASS);
    await expect(page.getByRole("link", { name: "User Management" })).toHaveCount(0);
    const techToken = await page.evaluate(() => localStorage.getItem("wms_access_token"));
    const techUsersRes = await request.get(`${API_URL}/users/`, {
      headers: { Authorization: `Bearer ${techToken}` },
    });
    expect(techUsersRes.status()).toBe(403);
    await logout(page);

    // 3. Login as Auditor
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);
    await expect(page.getByRole("link", { name: "User Management" })).toHaveCount(0);
    const audToken = await page.evaluate(() => localStorage.getItem("wms_access_token"));
    const audUsersRes = await request.get(`${API_URL}/users/`, {
      headers: { Authorization: `Bearer ${audToken}` },
    });
    expect(audUsersRes.status()).toBe(403);

    expect(errors).toEqual([]);
  });

  test("4 & 12 & 13: Warehouse 5x5 map, dashboard statistics/7-day charts, and shuttle page", async ({
    page,
  }) => {
    const errors = attachConsoleErrorTracker(page);
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);

    // 12. Dashboard statistics & 7-day trend charts
    await expect(page.getByTestId("kpi-total-locations")).toHaveText("24");
    const occupiedText = await page.getByTestId("kpi-occupied").textContent();
    const freeText = await page.getByTestId("kpi-free").textContent();
    expect(Number(occupiedText) + Number(freeText)).toBe(24);
    await expect(page.getByRole("img", { name: "7-day occupancy percentage trend" })).toBeVisible();
    await expect(page.getByRole("img", { name: "7-day free capacity trend" })).toBeVisible();
    await expect(page.getByText("Recent Load / Unload Activities")).toBeVisible();

    // 4. Warehouse map loads with 25 cells, A1 Transfer Point, legend, and detail panel
    await page.getByRole("link", { name: "Warehouse Map" }).click();
    await expect(page).toHaveURL(/\/warehouse/);

    const cols = ["A", "B", "C", "D", "E"];
    const rows = [1, 2, 3, 4, 5];
    for (const r of rows) {
      for (const c of cols) {
        await expect(page.getByTestId(`grid-cell-${c}${r}`)).toBeVisible();
      }
    }
    await expect(page.getByTestId("grid-cell-A1")).toHaveAttribute("data-status", "TRANSFER");

    // Select seeded occupied location A2 and inspect pallet details
    await page.getByTestId("grid-cell-A2").click();
    await expect(page.getByTestId("detail-pallet-number")).toHaveText("PLT-1001");
    await expect(page.getByTestId("detail-barcode")).toHaveText("890100100101");

    // 8 & 9. Auditor cannot load or unload pallets via UI
    await expect(page.getByTestId("open-load-pallet-modal")).toHaveCount(0);
    await expect(page.getByTestId("unload-pallet-button")).toHaveCount(0);

    // 13. Shuttle status page loads
    await page.getByRole("link", { name: "Shuttle Status" }).click();
    await expect(page).toHaveURL(/\/shuttle/);
    await expect(page.getByTestId("shuttle-card-SH-01")).toBeVisible();
    await expect(page.getByText("Battery Level").first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("8 & 9: Auditor is blocked from load/unload operations in backend API", async ({
    page,
    request,
  }) => {
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);
    const token = await page.evaluate(() => localStorage.getItem("wms_access_token"));

    const loadRes = await request.post(`${API_URL}/pallets/load/`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        pallet_number: "PLT-AUD-BLOCK",
        barcode: "BC-AUD-BLOCK",
        item_name: "Blocked Pallet",
        quantity: 5,
        location_code: "A3",
      },
    });
    expect(loadRes.status()).toBe(403);

    const unloadRes = await request.post(`${API_URL}/locations/A2/unload/`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {},
    });
    expect(unloadRes.status()).toBe(403);
  });

  test("6, 7, 10 & 11: Technician load/unload workflow, invalid data, duplicate & live cross-session sync", async ({
    browser,
  }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    const techErrors = attachConsoleErrorTracker(techPage);
    const auditorErrors = attachConsoleErrorTracker(auditorPage);

    try {
      await loginAs(auditorPage, AUDITOR_USER, AUDITOR_PASS);
      await auditorPage.getByRole("link", { name: "Warehouse Map" }).click();
      await expect(auditorPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

      await loginAs(techPage, TECH_USER, TECH_PASS);
      await techPage.getByRole("link", { name: "Warehouse Map" }).click();
      await expect(techPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

      const uniqueSuffix = Date.now().toString().slice(-6);
      const palletNo = `PLT-E2E-${uniqueSuffix}`;
      const barcode = `BC-E2E-${uniqueSuffix}`;

      // 10. Invalid pallet data rejected (zero quantity and Transfer Point A1)
      await techPage.getByTestId("open-load-pallet-modal").click();
      await techPage.fill('input[name="pallet_number"]', palletNo);
      await techPage.fill('input[name="barcode"]', barcode);
      await techPage.fill('input[name="item_name"]', "E2E Hydraulic Pump");
      await techPage.fill('input[name="quantity"]', "0");
      await techPage.selectOption('select[name="location_code"]', "A3");
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("load-pallet-error")).toContainText("greater than 0");

      await techPage.fill('input[name="quantity"]', "12");
      await techPage.selectOption('select[name="location_code"]', "A1");
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("load-pallet-error")).toContainText("Transfer Point");

      // 6. Technician successfully loads a pallet into A3
      await techPage.selectOption('select[name="location_code"]', "A3");
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "OCCUPIED");

      // Cross-session live polling: Auditor sees A3 turn OCCUPIED within 5 seconds without reload
      await expect(auditorPage.getByTestId("grid-cell-A3")).toHaveAttribute(
        "data-status",
        "OCCUPIED",
        { timeout: 6000 }
      );

      // Verify persistence across full page reload
      await techPage.reload();
      await expect(techPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "OCCUPIED");
      await techPage.getByTestId("grid-cell-A3").click();
      await expect(techPage.getByTestId("detail-pallet-number")).toHaveText(palletNo);

      // 11. Duplicate pallet number, duplicate barcode, and occupied location rejected
      await techPage.getByTestId("open-load-pallet-modal").click();
      await techPage.fill('input[name="pallet_number"]', palletNo);
      await techPage.fill('input[name="barcode"]', `BC-NEW-${uniqueSuffix}`);
      await techPage.fill('input[name="item_name"]', "Duplicate Pallet Test");
      await techPage.fill('input[name="quantity"]', "5");
      await techPage.selectOption('select[name="location_code"]', "E5");
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("load-pallet-error")).toContainText("already active");

      await techPage.fill('input[name="pallet_number"]', `PLT-NEW-${uniqueSuffix}`);
      await techPage.fill('input[name="barcode"]', barcode);
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("load-pallet-error")).toContainText("already assigned");

      await techPage.fill('input[name="barcode"]', `BC-UNIQ-${uniqueSuffix}`);
      await techPage.selectOption('select[name="location_code"]', "A3");
      await techPage.click('[data-testid="submit-load-pallet"]');
      await expect(techPage.getByTestId("load-pallet-error")).toContainText("already occupied");
      await techPage.getByRole("button", { name: "Cancel" }).click();

      // 7. Technician unloads pallet from A3 and verifies cross-session sync & persistence
      await techPage.getByTestId("grid-cell-A3").click();
      await techPage.getByTestId("unload-pallet-button").click();
      await techPage.getByTestId("confirm-unload-button").click();
      await expect(techPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

      await expect(auditorPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY", {
        timeout: 6000,
      });

      await techPage.reload();
      await expect(techPage.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

      expect(techErrors).toEqual([]);
      expect(auditorErrors).toEqual([]);
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });

  test("5: Admin user lifecycle (create, search, reset password, deactivate, delete)", async ({
    page,
  }) => {
    const errors = attachConsoleErrorTracker(page);
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole("link", { name: "User Management" }).click();
    await expect(page).toHaveURL(/\/users/);

    const username = `e2e_op_${Date.now().toString().slice(-6)}`;
    const initialPass = "TempE2E#Pass2026!";
    const updatedPass = "ResetE2E#Pass2026!";

    await page.getByTestId("open-create-user-modal").click();
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="full_name"]', "E2E Created Operator");
    await page.fill('input[name="email"]', `${username}@example.com`);
    await page.selectOption('select[name="role"]', "TECHNICIAN");
    await page.fill('input[name="password"]', initialPass);
    await page.click('[data-testid="submit-create-user"]');

    const row = page.getByTestId(`user-row-${username}`);
    await expect(row).toBeVisible();

    // Search filter finds the user
    await page.fill('[data-testid="user-search-input"]', username);
    await expect(row).toBeVisible();

    // Reset password
    await row.getByRole("button", { name: "Reset PW" }).click();
    const resetInputs = page.locator('div[role="dialog"] input[type="password"]');
    await resetInputs.nth(0).fill(updatedPass);
    await resetInputs.nth(1).fill(updatedPass);
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByText("Password Reset")).toBeVisible();

    // Verify new password works at login
    await logout(page);
    await loginAs(page, username, updatedPass);
    await logout(page);

    // Deactivate user and verify login is blocked
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole("link", { name: "User Management" }).click();
    await page.getByTestId(`user-row-${username}`).getByRole("button", { name: "Deactivate" }).click();
    await expect(page.getByTestId(`user-row-${username}`).getByText("Inactive")).toBeVisible();

    await logout(page);
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="password"]', updatedPass);
    await page.click('[data-testid="login-submit"]');
    await expect(page.getByTestId("login-error")).toContainText("deactivated");

    // Clean up temporary user as Admin
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole("link", { name: "User Management" }).click();
    await page.getByRole("button", { name: `Delete ${username}` }).click();
    await page.getByRole("button", { name: "Remove Access" }).click();
    await expect(page.getByTestId(`user-row-${username}`)).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("Additional auth, shuttle admin, and mobile navigation checks", async ({ page, request }) => {
    const errors = attachConsoleErrorTracker(page);

    await page.goto("/login");
    await page.click('[data-testid="login-submit"]');
    await expect(page.getByTestId("login-error")).toContainText("both");

    await page.fill('input[name="username"]', "wrong-user");
    await page.fill('input[name="password"]', "wrong-password");
    await page.click('[data-testid="login-submit"]');
    await expect(page.getByTestId("login-error")).toContainText("Invalid");

    await page.fill('input[name="username"]', ADMIN_USER);
    await page.fill('input[name="password"]', ADMIN_PASS);
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.locator('input[name="password"]')).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(page.locator('input[name="password"]')).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Copy ADMIN username" }).click();
    await expect(page.getByRole("button", { name: "Copy ADMIN username" }).locator("svg")).toBeVisible();

    await page.click('[data-testid="login-submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/users");
    await expect(page).toHaveURL(/\/users/);

    await page.goto("/shuttle");
    await expect(page).toHaveURL(/\/shuttle/);
    await page.getByRole("button", { name: "Update" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Refresh Status" }).click();
    await expect(page.getByTestId("shuttle-card-SH-01")).toBeVisible();

    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(page.getByRole("navigation", { name: "Primary navigation" })).toHaveCount(0);

    await logout(page);

    await loginAs(page, TECH_USER, TECH_PASS);
    await page.goto("/users");
    await expect(page).not.toHaveURL(/\/users/);
    await expect(page).toHaveURL(/\/dashboard/);

    const techToken = await page.evaluate(() => localStorage.getItem("wms_access_token"));
    const shuttlePatch = await request.patch(`${API_URL}/shuttles/1/`, {
      headers: { Authorization: `Bearer ${techToken}` },
      data: { battery_percentage: 50 },
    });
    expect(shuttlePatch.status()).toBe(403);

    await logout(page);
    expect(errors).toEqual([]);
  });

  test("Responsive layout check across desktop, tablet, and mobile viewports", async ({ page }) => {
    const errors = attachConsoleErrorTracker(page);
    await loginAs(page, ADMIN_USER, ADMIN_PASS);

    for (const vp of [
      { name: "desktop", width: 1440, height: 900 },
      { name: "tablet", width: 768, height: 1024 },
      { name: "mobile", width: 375, height: 812 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/dashboard");
      await expect(page.getByTestId("kpi-total-locations")).toBeVisible();
      const dashOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(dashOverflow, `${vp.name} dashboard horizontal overflow`).toBe(false);

      await page.goto("/warehouse");
      await expect(page.getByTestId("grid-cell-A1")).toBeVisible();
      const mapOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(mapOverflow, `${vp.name} warehouse horizontal overflow`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
