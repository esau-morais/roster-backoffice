import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const MOCK_REQRES_URL = `http://127.0.0.1:${process.env.E2E_MOCK_REQRES_PORT ?? 4010}`;

interface MockRequestEntry {
  method: string;
  path: string;
  authorization: string | null;
  hasApiKey: boolean;
  body: Record<string, unknown>;
}

async function mockRequests(request: APIRequestContext): Promise<MockRequestEntry[]> {
  const response = await request.get(`${MOCK_REQRES_URL}/__requests`);
  const payload = (await response.json()) as { requests: MockRequestEntry[] };
  return payload.requests;
}

async function signIn(page: Page) {
  const response = await page.request.post("/api/auth/login", {
    data: { email: "eve.holt@reqres.in", password: "cityslicka" },
  });
  expect(response.ok()).toBe(true);
}

function directory(page: Page) {
  return page.getByRole("region", { name: "User directory" });
}

function rows(page: Page) {
  return directory(page)
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
}

function uniqueEmail(prefix: string) {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("lists six users per page and keeps the page in the URL", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { level: 1, name: "Hello Eve" }),
  ).toBeVisible();
  await expect(rows(page)).toHaveCount(6);
  await expect(rows(page).first()).toContainText("George Bluth");
  await expect(directory(page)).toContainText("Showing 1–6 of 12");

  await page.getByRole("button", { name: "Page 2" }).click();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(rows(page)).toHaveCount(6);
  await expect(rows(page).first()).toContainText("Michael Lawson");
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();

  await page.reload();
  await expect(rows(page).first()).toContainText("Michael Lawson");

  await page.goBack();
  await expect(rows(page).first()).toContainText("George Bluth");

  const log = await mockRequests(page.request);
  expect(
    log.some(
      (entry) =>
        entry.method === "GET" &&
        entry.path === "/api/users" &&
        entry.authorization === "Bearer e2e-token-4",
    ),
  ).toBe(true);
});

test("creates a user, lists it first and discards it on reload", async ({ page }) => {
  const email = uniqueEmail("ada");
  await page.goto("/dashboard?page=2");

  await page.getByRole("button", { name: "Add user" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a user" });
  await dialog.getByLabel("Email").fill("JANET.WEAVER@reqres.in");
  await dialog.getByLabel("First name").fill("Ada");
  await dialog.getByLabel("Last name").fill("Lovelace");
  await dialog.getByRole("button", { name: "Add user" }).click();
  await expect(dialog.getByText("Another user already has this email.")).toBeVisible();

  await dialog.getByLabel("Email").fill(email);
  await dialog.getByRole("button", { name: "Add user" }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(rows(page).first()).toContainText("Ada Lovelace");
  await expect(rows(page).first()).toContainText("New");
  await expect(directory(page)).toContainText("13 users");
  await expect(directory(page)).toContainText("1 unsaved change.");

  const log = await mockRequests(page.request);
  const created = log.find(
    (entry) =>
      entry.method === "POST" &&
      entry.path === "/api/users" &&
      entry.body.email === email,
  );
  expect(created).toMatchObject({
    authorization: "Bearer e2e-token-4",
    hasApiKey: true,
    body: { first_name: "Ada", last_name: "Lovelace" },
  });

  await page.reload();
  await expect(directory(page)).toContainText("12 users");
  await expect(directory(page)).not.toContainText("Ada Lovelace");
});

test("edits a user's details in place", async ({ page }) => {
  const email = uniqueEmail("janet");
  await page.goto("/dashboard");

  await page.getByRole("button", { name: "Edit Janet Weaver" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit user" });
  await expect(dialog.getByLabel("First name")).toHaveValue("Janet");
  await dialog.getByLabel("Last name").fill("");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog.getByText("Last name is required.")).toBeVisible();

  await dialog.getByLabel("Last name").fill("Smith");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByRole("button", { name: "Save changes" }).click();

  await expect(dialog).toBeHidden();
  const row = rows(page).nth(1);
  await expect(row).toContainText("Janet Smith");
  await expect(row).toContainText(email);
  await expect(row).toContainText("Edited");

  const log = await mockRequests(page.request);
  expect(
    log.some(
      (entry) =>
        entry.method === "PUT" &&
        entry.path === "/api/users/2" &&
        entry.authorization === "Bearer e2e-token-4" &&
        entry.body.email === email,
    ),
  ).toBe(true);
});

test("removes a user after confirmation and refills the page", async ({ page }) => {
  await page.goto("/dashboard");

  await page.getByRole("button", { name: "Remove Emma Wong" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Remove Emma Wong?" });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(directory(page)).toContainText("Emma Wong");

  await page.getByRole("button", { name: "Remove Emma Wong" }).click();
  await dialog.getByRole("button", { name: "Remove user" }).click();

  await expect(dialog).toBeHidden();
  await expect(directory(page)).not.toContainText("Emma Wong");
  await expect(rows(page)).toHaveCount(6);
  await expect(rows(page).last()).toContainText("Michael Lawson");
  await expect(directory(page)).toContainText("11 users");

  await page.getByRole("button", { name: "Discard changes" }).click();
  await expect(directory(page)).toContainText("Emma Wong");
  await expect(directory(page)).toContainText("12 users");

  const log = await mockRequests(page.request);
  expect(
    log.some(
      (entry) =>
        entry.method === "DELETE" &&
        entry.path === "/api/users/3" &&
        entry.authorization === "Bearer e2e-token-4",
    ),
  ).toBe(true);
});

test("does not let the admin remove their own account and says why", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const self = page.getByRole("button", { name: "You can't remove your own account" });
  await expect(self).toHaveAttribute("aria-disabled", "true");

  await self.click({ force: true });

  await expect(
    page.getByText("You can't remove your own account", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

test("searches by name or email and restores the list when cleared", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const search = page.getByRole("searchbox", { name: "Search users" });

  await search.fill("FUNKE");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("Tobias Funke");
  await expect(page).toHaveURL(/\?q=FUNKE$/);

  await search.fill("nobody-here");
  await expect(directory(page)).toContainText("No users match your search");

  await page.getByRole("button", { name: "Clear search" }).first().click();
  await expect(rows(page)).toHaveCount(6);
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("has no detectable accessibility violations with a dialog open", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dashboard");
  await expect(rows(page)).toHaveCount(6);

  const axe = async () => {
    const results = await new AxeBuilder({ page }).analyze();
    return results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    }));
  };

  expect(await axe()).toEqual([]);
  await page.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByRole("dialog", { name: "Add a user" })).toBeVisible();
  expect(await axe()).toEqual([]);
});

test.describe("dashboard shell", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  test("the panel scrolls under a fixed header and the logo is not a link", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 520 });
    await page.goto("/dashboard?page=2");
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello Eve" }),
    ).toBeVisible();

    await expect(page.getByRole("link", { name: "Roster dashboard" })).toHaveCount(0);
    await expect(page).toHaveURL(/\?page=2$/);

    const main = page.locator("main");
    const header = page.locator("header").first();
    await main.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    expect(await main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    const headerBox = await header.boundingBox();
    const mainBox = await main.boundingBox();
    if (!headerBox || !mainBox) throw new Error("header or main has no bounding box");
    expect(Math.abs(mainBox.y - (headerBox.y + headerBox.height))).toBeLessThanOrEqual(
      1,
    );
  });
});
