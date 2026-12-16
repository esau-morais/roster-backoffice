import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { QueryProvider } from "@/components/providers/query-provider";
import { UserDirectory } from "@/components/users/user-directory";
import type { DirectoryUser } from "@/lib/reqres/types";

const { LOCATION_CHANGE } = vi.hoisted(() => ({
  LOCATION_CHANGE: "test:locationchange",
}));

vi.mock("next/navigation", async () => {
  const { useMemo, useSyncExternalStore } = await import("react");
  const subscribe = (notify: () => void) => {
    window.addEventListener(LOCATION_CHANGE, notify);
    window.addEventListener("popstate", notify);
    return () => {
      window.removeEventListener(LOCATION_CHANGE, notify);
      window.removeEventListener("popstate", notify);
    };
  };
  return {
    useSearchParams: () => {
      const search = useSyncExternalStore(
        subscribe,
        () => window.location.search,
        () => "",
      );
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();

const SELF_EMAIL = "User2@Example.COM";

type Route = (body: unknown) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function apiError(status: number, message: string, fieldErrors?: object): Response {
  return jsonResponse(
    { error: { code: "upstream_error", message, fieldErrors } },
    status,
  );
}

function makeUsers(count: number): DirectoryUser[] {
  return Array.from({ length: count }, (_, index) => {
    const id = index + 1;
    return {
      id: String(id),
      email: `user${id}@example.com`,
      firstName: `First${id}`,
      lastName: `Last${id}`,
      avatar: null,
    };
  });
}

function serve(routes: Record<string, Route>) {
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`;
    const route = routes[key];
    if (!route) return apiError(404, `Unmocked request ${key}`);
    return route(init?.body ? JSON.parse(String(init.body)) : undefined);
  });
}

function sentRequests() {
  return fetchMock.mock.calls.map(([url, init]) => ({
    method: init?.method ?? "GET",
    url,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  }));
}

function renderDirectory(initialUsers: DirectoryUser[] | null = makeUsers(12)) {
  return render(
    <QueryProvider>
      <UserDirectory initialUsers={initialUsers} currentUserEmail={SELF_EMAIL} />
    </QueryProvider>,
  );
}

function listedNames(): string[] {
  return screen
    .queryAllByRole("button", { name: /^Edit / })
    .map((button) => (button.getAttribute("aria-label") ?? "").replace("Edit ", ""));
}

function fill(dialog: HTMLElement, label: string, value: string) {
  return userEvent.clear(within(dialog).getByLabelText(label)).then(() => {
    if (value) return userEvent.type(within(dialog).getByLabelText(label), value);
  });
}

async function dialogClosed(role: "dialog" | "alertdialog") {
  await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument());
}

beforeEach(() => {
  window.history.replaceState(null, "", "/dashboard");
  const pushState = window.history.pushState.bind(window.history);
  const replaceState = window.history.replaceState.bind(window.history);
  vi.spyOn(window.history, "pushState").mockImplementation((...args) => {
    pushState(...args);
    window.dispatchEvent(new Event(LOCATION_CHANGE));
  });
  vi.spyOn(window.history, "replaceState").mockImplementation((...args) => {
    replaceState(...args);
    window.dispatchEvent(new Event(LOCATION_CHANGE));
  });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("UserDirectory", () => {
  it("shows six users per page, puts the second page in the URL and lists the rest there", async () => {
    const user = userEvent.setup();
    renderDirectory();

    expect(listedNames()).toEqual([
      "First1 Last1",
      "First2 Last2",
      "First3 Last3",
      "First4 Last4",
      "First5 Last5",
      "First6 Last6",
    ]);
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–6 of 12");

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    await waitFor(() => expect(listedNames()[0]).toBe("First7 Last7"));
    expect(window.location.search).toBe("?page=2");
    expect(listedNames()).toEqual([
      "First7 Last7",
      "First8 Last8",
      "First9 Last9",
      "First10 Last10",
      "First11 Last11",
      "First12 Last12",
    ]);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Previous page" }));

    await waitFor(() => expect(listedNames()[0]).toBe("First1 Last1"));
    expect(window.location.search).toBe("");
  });

  it("filters by email, and clearing a search with no match brings the full list back and drops q from the URL", async () => {
    const user = userEvent.setup();
    renderDirectory();
    const searchBox = screen.getByRole("searchbox", { name: "Search users" });

    await user.type(searchBox, "USER7@");
    await waitFor(() => expect(listedNames()).toEqual(["First7 Last7"]));
    expect(window.location.search).toBe("?q=USER7%40");

    await user.clear(searchBox);
    await user.type(searchBox, "nobody-here");
    expect(await screen.findByText("No users match your search")).toBeInTheDocument();
    expect(listedNames()).toEqual([]);

    await user.click(screen.getByText("Clear search", { selector: "button" }));

    await waitFor(() => expect(listedNames()).toHaveLength(6));
    expect(searchBox).toHaveValue("");
    expect(window.location.search).toBe("");
  });

  it("blocks a duplicate email without calling the API, then adds the user first with the New marker and a local-changes banner", async () => {
    window.history.replaceState(null, "", "/dashboard?page=2");
    const user = userEvent.setup();
    serve({
      "POST /api/users": (body) =>
        jsonResponse({ user: { id: "99", avatar: null, ...(body as object) } }, 201),
    });
    renderDirectory();

    await user.click(screen.getByRole("button", { name: "Add user" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a user" });
    await fill(dialog, "First name", "Ada");
    await fill(dialog, "Last name", "Lovelace");
    await fill(dialog, "Email", "  USER3@Example.com ");
    await user.click(within(dialog).getByRole("button", { name: "Add user" }));

    expect(
      await within(dialog).findByText("Another user already has this email."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await fill(dialog, "Email", "ada@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Add user" }));
    await dialogClosed("dialog");

    expect(sentRequests()).toEqual([
      {
        method: "POST",
        url: "/api/users",
        body: { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" },
      },
    ]);
    expect(window.location.search).toBe("");
    expect(listedNames()[0]).toBe("Ada Lovelace");
    const firstRow = screen.getAllByRole("row")[1];
    expect(within(firstRow).getByText("New")).toBeInTheDocument();
    expect(screen.getByText(/1 unsaved change\./)).toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–6 of 13");
  });

  it("puts a server email error on the email field, keeps the dialog open and saves once the email is corrected", async () => {
    const user = userEvent.setup();
    let attempts = 0;
    serve({
      "PUT /api/users/3": (body) => {
        attempts += 1;
        if (attempts === 1) {
          return apiError(422, "Check the highlighted fields.", {
            email: ["That email belongs to another account."],
            unknownField: ["ignored"],
          });
        }
        return jsonResponse({ user: { id: "3", avatar: null, ...(body as object) } });
      },
    });
    renderDirectory();

    await user.click(screen.getByRole("button", { name: "Edit First3 Last3" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit user" });
    expect(within(dialog).getByLabelText("Email")).toHaveValue("user3@example.com");
    await fill(dialog, "Email", "taken@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    const email = within(dialog).getByLabelText("Email");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription("That email belongs to another account.");
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Check the highlighted fields.",
    );

    await fill(dialog, "Email", "fresh@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await dialogClosed("dialog");

    const row = screen
      .getByRole("button", { name: "Edit First3 Last3" })
      .closest("tr")!;
    expect(row).toHaveTextContent("fresh@example.com");
    expect(within(row).getByText("Edited")).toBeInTheDocument();
  });

  it("removes the confirmed user, refills the page from the next one and restores it on Discard changes", async () => {
    const user = userEvent.setup();
    serve({
      "DELETE /api/users/3": () => jsonResponse({ id: "3" }),
      "GET /api/users": () => jsonResponse({ users: makeUsers(12) }),
    });
    renderDirectory();

    await user.click(screen.getByRole("button", { name: "Remove First3 Last3" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Remove First3 Last3?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Remove user" }));
    await dialogClosed("alertdialog");

    expect(listedNames()).toEqual([
      "First1 Last1",
      "First2 Last2",
      "First4 Last4",
      "First5 Last5",
      "First6 Last6",
      "First7 Last7",
    ]);
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–6 of 11");
    expect(screen.getByText(/1 unsaved change\./)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Discard changes" }));

    await waitFor(() => expect(listedNames()).toContain("First3 Last3"));
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–6 of 12");
    expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument();
    expect(sentRequests().map(({ method, url }) => `${method} ${url}`)).toContain(
      "GET /api/users",
    );
  });

  it("keeps the row and shows the server message when the delete fails", async () => {
    const user = userEvent.setup();
    serve({
      "DELETE /api/users/3": () => apiError(502, "ReqRes did not accept the delete."),
    });
    renderDirectory();

    await user.click(screen.getByRole("button", { name: "Remove First3 Last3" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Remove First3 Last3?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Remove user" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "ReqRes did not accept the delete.",
    );
    expect(within(dialog).getByRole("button", { name: "Remove user" })).toBeEnabled();

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await dialogClosed("alertdialog");

    expect(listedNames()).toContain("First3 Last3");
    expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument();
  });

  it("explains why the signed-in user cannot be removed and never opens the dialog", async () => {
    const user = userEvent.setup();
    renderDirectory();

    const self = screen.getByRole("button", {
      name: "You can't remove your own account",
    });
    expect(self).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Remove First1 Last1" })).toBeEnabled();

    await user.click(self);

    expect(await screen.findByText("You can't remove your own account")).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows the load error without initial users and recovers on Try again", async () => {
    const user = userEvent.setup();
    let failing = true;
    serve({
      "GET /api/users": () =>
        failing
          ? apiError(502, "ReqRes is unavailable right now.")
          : jsonResponse({ users: makeUsers(12) }),
    });
    renderDirectory(null);

    expect(await screen.findByRole("alert", {}, { timeout: 4000 })).toHaveTextContent(
      "ReqRes is unavailable right now.",
    );
    expect(listedNames()).toEqual([]);

    failing = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(listedNames()).toHaveLength(6));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–6 of 12");
  });
});
