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

function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true });
}

const SEED_ACCOUNT = {
  firstName: "Eve",
  lastName: "Holt",
  email: "eve.holt@reqres.in",
  password: "cityslicka",
};

async function fillSignUp(
  page: Page,
  values: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
  },
) {
  await field(page, "First name").fill(values.firstName);
  await field(page, "Last name").fill(values.lastName);
  await field(page, "Work email").fill(values.email);
  await field(page, "Password").fill(values.password);
  await field(page, "Confirm password").fill(values.confirmPassword);
}

test.describe("routing and auth screens", () => {
  test("signed-out visitors land on sign-up and can switch between auth screens", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/sign-up$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sign in to Roster" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Create an account", exact: true }).click();
    await expect(page).toHaveURL(/\/sign-up$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-up$/);

    await page.goto("/welcome");
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test("the demo credentials button fills the sign-up form", async ({ page }) => {
    await page.goto("/sign-up");

    await page.getByRole("button", { name: "Use demo credentials" }).click();

    await expect(field(page, "First name")).toHaveValue("Eve");
    await expect(field(page, "Last name")).toHaveValue("Holt");
    await expect(field(page, "Work email")).toHaveValue("eve.holt@reqres.in");
    await expect(field(page, "Password")).toHaveValue("cityslicka");
    await expect(field(page, "Confirm password")).toHaveValue("cityslicka");
    await expect(page.getByText("Passwords match")).toBeVisible();
    await expect(page.getByText("Strength:")).toContainText("Fair");
  });
});

test.describe("sign-up", () => {
  test("blocks mismatched passwords before any request, then registers the account", async ({
    page,
  }) => {
    const registerCalls: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/auth/register")) {
        registerCalls.push(request.url());
      }
    });

    await page.goto("/sign-up");
    await fillSignUp(page, {
      ...SEED_ACCOUNT,
      confirmPassword: "different-pass",
    });

    await expect(page.getByText("Passwords don't match yet")).toBeVisible();

    await page.getByRole("button", { name: "Create account", exact: true }).click();

    await expect(page.getByText("Passwords do not match.")).toBeVisible();
    await expect(field(page, "Confirm password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(registerCalls).toHaveLength(0);
    await expect(page).toHaveURL(/\/sign-up$/);

    await field(page, "Confirm password").fill("cityslicka");
    await expect(page.getByText("Passwords match")).toBeVisible();

    await page.getByRole("button", { name: "Create account", exact: true }).click();

    await expect(page.getByText("Welcome, Eve")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello Eve" }),
    ).toBeVisible();
    expect(registerCalls).toHaveLength(1);

    const cookies = await page.context().cookies();
    const session = cookies.find((cookie) => cookie.name === "roster_session");
    expect(session).toBeDefined();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");
    expect(session?.path).toBe("/");

    const sessionResponse = await page.request.get("/api/auth/session");
    expect(sessionResponse.status()).toBe(200);
    const sessionBody = await sessionResponse.text();
    expect(sessionBody).toContain('"authenticated":true');
    expect(sessionBody).toContain("eve.holt@reqres.in");
    expect(sessionBody).not.toContain("e2e-token");

    const log = await mockRequests(page.request);
    expect(
      log.some(
        (entry) =>
          entry.method === "POST" &&
          entry.path === "/api/register" &&
          entry.body.email === "eve.holt@reqres.in" &&
          entry.body.password === "[redacted]",
      ),
    ).toBe(true);
  });

  test("explains when ReqRes rejects a non-seed registration", async ({ page }) => {
    await page.goto("/sign-up");
    await fillSignUp(page, {
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      password: "cityslicka",
      confirmPassword: "cityslicka",
    });

    await page.getByRole("button", { name: "Create account", exact: true }).click();

    await expect(
      page.getByRole("form", { name: "Create your account" }).getByRole("alert"),
    ).toContainText(
      "We couldn't create an account with those details. The public ReqRes demo only accepts its seed emails.",
    );
    await expect(page).toHaveURL(/\/sign-up$/);
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => cookie.name === "roster_session")).toBe(false);
  });
});

test.describe("sign-in and session lifecycle", () => {
  test("signs in with demo credentials, bounces auth pages, and signs out", async ({
    page,
  }) => {
    await page.goto("/sign-in");

    await page.getByRole("button", { name: "Use demo credentials" }).click();
    await expect(field(page, "Work email")).toHaveValue("eve.holt@reqres.in");
    await expect(field(page, "Password")).toHaveValue("cityslicka");

    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page.getByText("Welcome back, Eve")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello Eve" }),
    ).toBeVisible();

    const cookies = await page.context().cookies();
    const session = cookies.find((cookie) => cookie.name === "roster_session");
    expect(session).toBeDefined();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");

    const sessionResponse = await page.request.get("/api/auth/session");
    expect(sessionResponse.status()).toBe(200);
    const sessionBody = await sessionResponse.text();
    expect(sessionBody).toContain('"firstName":"Eve"');
    expect(sessionBody).not.toContain("e2e-token");

    const log = await mockRequests(page.request);
    expect(
      log.some(
        (entry) =>
          entry.method === "POST" &&
          entry.path === "/api/login" &&
          entry.body.email === "eve.holt@reqres.in" &&
          entry.body.password === "[redacted]",
      ),
    ).toBe(true);

    for (const path of ["/sign-up", "/sign-in", "/", "/welcome"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(
        page.getByRole("heading", { level: 1, name: "Hello Eve" }),
      ).toBeVisible();
    }

    await page.getByRole("button", { name: "Sign out", exact: true }).click();

    await expect(page.getByText("Signed out")).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sign in to Roster" }),
    ).toBeVisible();
    const afterSignOut = await page.context().cookies();
    expect(afterSignOut.some((cookie) => cookie.name === "roster_session")).toBe(false);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test("shows an error for credentials ReqRes rejects", async ({ page }) => {
    await page.goto("/sign-in");
    await field(page, "Work email").fill("nobody@example.com");
    await field(page, "Password").fill("cityslicka");

    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(
      page.getByRole("form", { name: "Sign in" }).getByRole("alert"),
    ).toContainText("Email or password is incorrect.");
    await expect(page).toHaveURL(/\/sign-in$/);
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => cookie.name === "roster_session")).toBe(false);
  });
});

test.describe("appearance", () => {
  test("remembers the selected theme across reloads and new pages", async ({
    page,
    context,
  }) => {
    await page.goto("/sign-up");
    const root = page.locator("html");
    await expect(root).not.toHaveClass(/dark/);

    await page.getByRole("button", { name: /^Appearance:/ }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();

    await expect(root).toHaveClass(/dark/);
    await expect(root).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => localStorage.getItem("roster-theme"))).toBe(
      "dark",
    );
    await expect(page.getByRole("button", { name: "Appearance: dark" })).toBeVisible();

    await page.reload();
    await expect(root).toHaveClass(/dark/);
    await expect(page.getByRole("button", { name: "Appearance: dark" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();

    const secondPage = await context.newPage();
    await secondPage.goto("/sign-in");
    await expect(secondPage.locator("html")).toHaveClass(/dark/);
    await expect(
      secondPage.getByRole("heading", { level: 1, name: "Sign in to Roster" }),
    ).toBeVisible();
    await secondPage.close();

    await page.getByRole("button", { name: "Appearance: dark" }).click();
    await page.getByRole("menuitemradio", { name: "System" }).click();
    expect(await page.evaluate(() => localStorage.getItem("roster-theme"))).toBe(
      "system",
    );
    await expect(root).not.toHaveClass(/dark/);

    await page.getByRole("button", { name: "Appearance: system" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    expect(await page.evaluate(() => localStorage.getItem("roster-theme"))).toBe(
      "light",
    );
    await page.reload();
    await expect(root).not.toHaveClass(/dark/);
    await expect(page.getByRole("button", { name: "Appearance: light" })).toBeVisible();
  });
});

test.describe("security and quality gates", () => {
  test("serves CSP and security headers and renders without console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto("/sign-up");
    expect(response?.status()).toBe(200);
    const headers = response?.headers() ?? {};

    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toMatch(
      /script-src 'self' 'nonce-[^']+' 'strict-dynamic'/,
    );
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).not.toContain(
      "upgrade-insecure-requests",
    );
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["cache-control"]).not.toContain("public");

    const nonce = headers["content-security-policy"]?.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    const html = (await response?.text()) ?? "";
    expect(html).toContain("roster-theme");
    expect(html).toContain(`nonce="${nonce}"`);

    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const health = await page.request.get("/api/health");
    expect(health.status()).toBe(200);
    expect(health.headers()["cache-control"]).toBe("no-store");
    const healthBody = (await health.json()) as {
      status: string;
      service: string;
      reqres: Record<string, boolean>;
    };
    expect(healthBody.status).toBe("ok");
    expect(healthBody.service).toBe("roster-backoffice");
    expect(healthBody.reqres).toEqual({
      baseUrlConfigured: true,
      apiKeyConfigured: true,
      fallback: false,
    });

    expect(errors).toEqual([]);
  });

  test("auth screens pass automated accessibility checks", async ({ page }) => {
    // Disable entrance animations so axe samples final colors, not mid-fade opacity.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["/sign-up", "/sign-in"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const results = await new AxeBuilder({ page }).analyze();
      expect(
        results.violations.map((violation) => ({
          id: violation.id,
          nodes: violation.nodes.map((node) => node.target.join(" ")),
        })),
      ).toEqual([]);
    }
  });

  test("the dashboard passes automated accessibility checks in dark mode", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Use demo credentials" }).click();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello Eve" }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^Appearance:/ }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        nodes: violation.nodes.map((node) => node.target.join(" ")),
      })),
    ).toEqual([]);
  });
});

test.describe("desktop viewport fit", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
  ];
  const themes = ["light", "dark"] as const;
  const screens = [
    { path: "/sign-up", submit: "Create account" },
    { path: "/sign-in", submit: "Sign in" },
  ];

  for (const viewport of viewports) {
    for (const theme of themes) {
      for (const screen of screens) {
        test(`${screen.path} fits ${viewport.width}x${viewport.height} in ${theme} mode`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          await page.addInitScript((value) => {
            localStorage.setItem("roster-theme", value);
          }, theme);
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.goto(screen.path);

          const submit = page.getByRole("button", { name: screen.submit, exact: true });
          await expect(submit).toBeVisible();

          const metrics = await page.evaluate(() => ({
            scrollHeight: document.scrollingElement?.scrollHeight ?? 0,
            innerHeight: window.innerHeight,
          }));
          expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight);

          const box = await submit.boundingBox();
          if (!box) throw new Error("submit button has no bounding box");
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);

          const outside = await page.evaluate(() => {
            const panel = document.querySelector("aside");
            if (!panel) return ["aside"];
            const frame = panel.getBoundingClientRect();
            return [...panel.querySelectorAll("h2, figure, p, li, figure ~ div")]
              .filter((node) => node.getClientRects().length > 0)
              .filter((node) => {
                const box = node.getBoundingClientRect();
                return box.top < frame.top - 0.5 || box.bottom > frame.bottom + 0.5;
              })
              .map((node) => node.tagName.toLowerCase());
          });
          expect(outside).toEqual([]);
        });
      }
    }
  }
});

test("the theme trigger shows the stored preference icon before any client script runs", async ({
  page,
}) => {
  await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem("roster-theme", "dark");
  });
  await page.goto("/sign-in", { waitUntil: "domcontentloaded" });

  const trigger = page.getByTitle("Change theme");
  await expect(trigger.locator("svg.lucide-moon")).toBeVisible();
  await expect(trigger.locator("svg.lucide-monitor")).toBeHidden();
  await expect(trigger.locator("svg.lucide-sun")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "dark");
});
