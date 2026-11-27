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
  });

  test("4 & 12 & 13: Warehouse 5x5 map, dashboard statistics/7-day charts, and shuttle page", async ({
    page,
  }) => {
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

  test("6, 7, 10 & 11: Technician load/unload workflow, invalid data, and duplicate rejection", async ({
    page,
  }) => {
    await loginAs(page, TECH_USER, TECH_PASS);
    await page.getByRole("link", { name: "Warehouse Map" }).click();
    await expect(page.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

    const uniqueSuffix = Date.now().toString().slice(-6);
    const palletNo = `PLT-E2E-${uniqueSuffix}`;
    const barcode = `BC-E2E-${uniqueSuffix}`;

    // 10. Invalid pallet data rejected (Transfer point A1 and zero quantity)
    await page.getByTestId("open-load-pallet-modal").click();
    await page.fill('input[name="pallet_number"]', palletNo);
    await page.fill('input[name="barcode"]', barcode);
    await page.fill('input[name="item_name"]', "E2E Hydraulic Pump");
    await page.fill('input[name="quantity"]', "0");
    await page.selectOption('select[name="location_code"]', "A3");
    await page.click('[data-testid="submit-load-pallet"]');
    await expect(page.getByTestId("load-pallet-error")).toContainText("greater than 0");

    await page.fill('input[name="quantity"]', "12");
    await page.selectOption('select[name="location_code"]', "A1");
    await page.click('[data-testid="submit-load-pallet"]');
    await expect(page.getByTestId("load-pallet-error")).toContainText("Transfer Point");

    // 6. Technician successfully loads a pallet into A3
    await page.selectOption('select[name="location_code"]', "A3");
    await page.click('[data-testid="submit-load-pallet"]');
    await expect(page.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "OCCUPIED");

    // Verify persistence across full page reload
    await page.reload();
    await expect(page.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "OCCUPIED");
    await page.getByTestId("grid-cell-A3").click();
    await expect(page.getByTestId("detail-pallet-number")).toHaveText(palletNo);

    // 11. Duplicate pallet number and duplicate barcode rejected
    await page.getByTestId("open-load-pallet-modal").click();
    await page.fill('input[name="pallet_number"]', palletNo);
    await page.fill('input[name="barcode"]', `BC-NEW-${uniqueSuffix}`);
    await page.fill('input[name="item_name"]', "Duplicate Pallet Test");
    await page.fill('input[name="quantity"]', "5");
    await page.selectOption('select[name="location_code"]', "E5");
    await page.click('[data-testid="submit-load-pallet"]');
    await expect(page.getByTestId("load-pallet-error")).toContainText("already active");

    await page.fill('input[name="pallet_number"]', `PLT-NEW-${uniqueSuffix}`);
    await page.fill('input[name="barcode"]', barcode);
    await page.click('[data-testid="submit-load-pallet"]');
    await expect(page.getByTestId("load-pallet-error")).toContainText("already assigned");
    await page.getByRole("button", { name: "Cancel" }).click();

    // 7. Technician unloads pallet from A3 and verifies persistence
    await page.getByTestId("grid-cell-A3").click();
    await page.getByTestId("unload-pallet-button").click();
    await page.getByTestId("confirm-unload-button").click();
    await expect(page.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");

    await page.reload();
    await expect(page.getByTestId("grid-cell-A3")).toHaveAttribute("data-status", "EMPTY");
  });

  test("5: Admin can create a user and manage access", async ({ page }) => {
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole("link", { name: "User Management" }).click();
    await expect(page).toHaveURL(/\/users/);

    const username = `e2e_op_${Date.now().toString().slice(-6)}`;
    const userPass = "TempE2E#Pass2026!";

    await page.getByTestId("open-create-user-modal").click();
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="full_name"]', "E2E Created Operator");
    await page.fill('input[name="email"]', `${username}@example.com`);
    await page.selectOption('select[name="role"]', "TECHNICIAN");
    await page.fill('input[name="password"]', userPass);
    await page.click('[data-testid="submit-create-user"]');

    const row = page.getByTestId(`user-row-${username}`);
    await expect(row).toBeVisible();

    // Verify new user can log in
    await logout(page);
    await loginAs(page, username, userPass);
    await logout(page);

    // Clean up temporary user as Admin
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole("link", { name: "User Management" }).click();
    await page.getByRole("button", { name: `Delete ${username}` }).click();
    await page.getByRole("button", { name: "Remove Access" }).click();
    await expect(page.getByTestId(`user-row-${username}`)).toHaveCount(0);
  });
});
