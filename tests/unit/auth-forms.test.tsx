import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "@/components/auth/sign-in-form";
import { SignUpForm } from "@/components/auth/sign-up-form";

const { pushMock, refreshMock, replaceMock, toastSuccessMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  replaceMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock, replace: replaceMock }),
}));

vi.mock("sonner", () => ({
  toast: { success: toastSuccessMock, error: vi.fn() },
}));

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillSignUp(
  overrides: Partial<
    Record<"firstName" | "lastName" | "email" | "password" | "confirmPassword", string>
  > = {},
) {
  const values = {
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@example.com",
    password: "cityslicka",
    confirmPassword: "cityslicka",
    ...overrides,
  };
  change("First name", values.firstName);
  change("Last name", values.lastName);
  change("Work email", values.email);
  change("Password", values.password);
  change("Confirm password", values.confirmPassword);
  return values;
}

beforeEach(() => {
  pushMock.mockReset();
  refreshMock.mockReset();
  replaceMock.mockReset();
  toastSuccessMock.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SignUpForm", () => {
  it("renders the sign-up copy, links to sign-in and fills the demo account", () => {
    render(<SignUpForm />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Get started")).toBeInTheDocument();
    expect(screen.getByLabelText("First name")).toHaveAttribute(
      "autocomplete",
      "given-name",
    );
    expect(screen.getByLabelText("Last name")).toHaveAttribute(
      "autocomplete",
      "family-name",
    );
    expect(screen.getByLabelText("Work email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    expect(
      screen.getByText(
        "Use 8+ characters. Mixing case, numbers and symbols makes it stronger.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Use demo credentials" }));

    expect(screen.getByLabelText("First name")).toHaveValue("Eve");
    expect(screen.getByLabelText("Last name")).toHaveValue("Holt");
    expect(screen.getByLabelText("Work email")).toHaveValue("eve.holt@reqres.in");
    expect(screen.getByLabelText("Password")).toHaveValue("cityslicka");
    expect(screen.getByLabelText("Confirm password")).toHaveValue("cityslicka");
    expect(screen.getByText("Passwords match")).toBeInTheDocument();
  });

  it("moves focus to Create account and announces the next step after the demo fill", () => {
    render(<SignUpForm />);

    fireEvent.click(screen.getByRole("button", { name: "Use demo credentials" }));

    expect(screen.getByRole("button", { name: "Create account" })).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Demo details added" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Press Create account to continue.")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("returns the demo button to normal when a filled field is edited and refills on the next click", () => {
    render(<SignUpForm />);
    fireEvent.click(screen.getByRole("button", { name: "Use demo credentials" }));

    change("Work email", "someone@example.com");

    expect(
      screen.getByRole("button", { name: "Use demo credentials" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Press Create account to continue.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Use demo credentials" }));

    expect(screen.getByLabelText("Work email")).toHaveValue("eve.holt@reqres.in");
  });

  it("shows live password strength and match hints as the user types", async () => {
    render(<SignUpForm />);

    change("Password", "cityslicka");
    expect(screen.getByText("Fair")).toBeInTheDocument();

    change("Confirm password", "cityslick");
    const mismatchHint = await screen.findByText("Passwords don't match yet");
    expect(mismatchHint).toHaveAttribute("id", "sign-up-confirm-password-hint");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "aria-describedby",
      "sign-up-confirm-password-hint",
    );

    change("Confirm password", "cityslicka");
    expect(await screen.findByText("Passwords match")).toBeInTheDocument();

    change("Password", "Str0ng!Passw0rd");
    expect(screen.getByText("Strong")).toBeInTheDocument();
    expect(await screen.findByText("Passwords don't match yet")).toBeInTheDocument();
  });

  it("blocks a mismatched password pair before any request is sent", async () => {
    render(<SignUpForm />);
    fillSignUp({ confirmPassword: "different-pass" });

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    const confirm = screen.getByLabelText("Confirm password");
    expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(confirm).toHaveAttribute(
      "aria-describedby",
      "sign-up-confirm-password-error",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("blocks empty submissions and invalid fields client-side", async () => {
    render(<SignUpForm />);

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("First name is required.")).toBeInTheDocument();
    expect(screen.getByText("Last name is required.")).toBeInTheDocument();
    expect(screen.getByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(screen.getByText("Confirm your password.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fillSignUp({ email: "bad", password: "short", confirmPassword: "short" });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(
      await screen.findByText("Password must be at least 8 characters."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("registers a valid account, toasts, and navigates to the dashboard", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          user: { email: "ada@example.com", firstName: "Ada", lastName: "Lovelace" },
          redirectTo: "/dashboard",
        },
        201,
      ),
    );
    render(<SignUpForm />);
    const values = fillSignUp();

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/register");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("same-origin");
    expect(JSON.parse(String(init.body))).toEqual(values);

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard"));
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(toastSuccessMock).toHaveBeenCalledWith("Welcome, Ada", {
      description: "Your workspace is ready.",
    });
  });

  it("shows a loading state while the registration request is in flight", async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    render(<SignUpForm />);
    fillSignUp();

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    const pending = await screen.findByRole("button", { name: "Creating account…" });
    expect(pending).toBeDisabled();
    expect(pending).toHaveAttribute("aria-busy", "true");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows the server banner and maps field errors from a 422 response", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "validation_error",
            message: "Please check the highlighted fields.",
            fieldErrors: {
              email: ["Email is already registered."],
              firstName: ["First name is already taken."],
              confirmPassword: ["Passwords do not match."],
            },
          },
        },
        422,
      ),
    );
    render(<SignUpForm />);
    fillSignUp();

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please check the highlighted fields.",
    );
    expect(await screen.findByText("Email is already registered.")).toBeInTheDocument();
    expect(screen.getByLabelText("Work email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Work email")).toHaveAttribute(
      "aria-describedby",
      "sign-up-email-error",
    );
    expect(screen.getByText("First name is already taken.")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("surfaces network failures in the form banner", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<SignUpForm />);
    fillSignUp();

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't reach the server. Check your connection and try again.",
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("toggles password visibility independently for both password fields", () => {
    render(<SignUpForm />);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "password",
    );

    const toggles = screen.getAllByRole("button", { name: "Show password" });
    expect(toggles).toHaveLength(2);
    expect(toggles[0]).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggles[0]);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "password",
    );
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(hide);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });
});

describe("SignInForm", () => {
  function fillSignIn(email = "eve.holt@reqres.in", password = "cityslicka") {
    change("Work email", email);
    change("Password", password);
  }

  it("renders the sign-in copy, links to sign-up and fills the demo account", () => {
    render(<SignInForm />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Sign in to Roster" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(screen.getByLabelText("Work email")).toHaveAttribute(
      "autocomplete",
      "email",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/sign-up",
    );

    fireEvent.click(screen.getByRole("button", { name: "Use demo credentials" }));

    expect(screen.getByLabelText("Work email")).toHaveValue("eve.holt@reqres.in");
    expect(screen.getByLabelText("Password")).toHaveValue("cityslicka");
  });

  it("validates email and password before calling the API", async () => {
    render(<SignInForm />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fillSignIn("not-an-email", "cityslicka");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in, toasts a welcome back, and navigates to the dashboard", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
        redirectTo: "/dashboard",
      }),
    );
    render(<SignInForm />);
    fillSignIn();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/login");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "eve.holt@reqres.in",
      password: "cityslicka",
    });

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard"));
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(toastSuccessMock).toHaveBeenCalledWith("Welcome back, Eve", {
      description: "You're signed in.",
    });
  });

  it("shows a loading state while signing in", async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    render(<SignInForm />);
    fillSignIn();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const pending = await screen.findByRole("button", { name: "Signing in…" });
    expect(pending).toBeDisabled();
    expect(pending).toHaveAttribute("aria-busy", "true");
  });

  it("shows the server message for rejected credentials", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "invalid_credentials",
            message: "Email or password is incorrect.",
          },
        },
        401,
      ),
    );
    render(<SignInForm />);
    fillSignIn("eve.holt@reqres.in", "wrong-password");

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email or password is incorrect.",
    );
    expect(pushMock).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("maps field errors from a 422 response and ignores unrelated keys", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "validation_error",
            message: "Please check the highlighted fields.",
            fieldErrors: {
              email: ["Email is not registered."],
              password: ["Password is too common."],
              ignored: ["Nope."],
            },
          },
        },
        422,
      ),
    );
    render(<SignInForm />);
    fillSignIn();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is not registered.")).toBeInTheDocument();
    expect(screen.getByText("Password is too common.")).toBeInTheDocument();
    expect(screen.getByLabelText("Work email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please check the highlighted fields.",
    );
    expect(screen.queryByText("Nope.")).not.toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("surfaces network failures in the form banner", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    render(<SignInForm />);
    fillSignIn();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't reach the server. Check your connection and try again.",
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("toggles password visibility", () => {
    render(<SignInForm />);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });
});
