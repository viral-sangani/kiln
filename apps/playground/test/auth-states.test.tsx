// The auth and empty-state blocks: Sign in steps, Passkey login, Sign up card, Painted login, Empty scenes and Not
// found. Each one's steps, validation, focus, controlled state and keyboard, with axe on the states the demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EmptyScenes,
  NotFound,
  PaintedLogin,
  PasskeyLogin,
  SignInSteps,
  SignUpCard,
  type EmptyScenesScene,
  type NotFoundVariant,
} from "@kiln/ui/porcelain/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Fields repeat their message in a live region, so a message can be found twice. */
const shows = (text: string | RegExp) => screen.queryAllByText(text).length > 0;

/** Lets promises, effects, zero-length timers and reduced-motion exits settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

/** Types a whole code into an OtpInput: a change on the first cell that holds every digit fills them all. */
const typeCode = (code: string) => fireEvent.change(screen.getByLabelText(`Character 1 of ${code.length}`), { target: { value: code } });

const MIRA = { email: "mira.chen@harbor.dev", name: "Mira Chen" };

afterEach(() => {
  vi.restoreAllMocks();
});

/* Sign in steps ---------------------------------------------------------------------------------- */

describe("Sign in steps", () => {
  it("checks the email, offers a fix for a mistyped domain, then sends a code", async () => {
    const request = deferred();
    const onEmailSubmit = vi.fn(() => request.promise);
    const { container } = mount(<SignInSteps onEmailSubmit={onEmailSubmit} />);
    const email = screen.getByLabelText("Email");

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(shows("Enter your email address.")).toBe(true);
    expect(document.activeElement).toBe(email);
    expect(onEmailSubmit).not.toHaveBeenCalled();

    fireEvent.change(email, { target: { value: "mira@gmial.com" } });
    fireEvent.blur(email);
    fireEvent.click(screen.getByRole("button", { name: "Use mira@gmail.com" }));
    expect((email as HTMLInputElement).value).toBe("mira@gmail.com");
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onEmailSubmit).toHaveBeenCalledWith("mira@gmail.com");
    expect(screen.getByRole("button", { name: /Continue/ }).getAttribute("aria-busy")).toBe("true");
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    await settle();
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeTruthy();
    expect(screen.getByText("mira@gmail.com")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Character 1 of 6"));
    // The resend button waits out its countdown, and says so.
    const resend = screen.getByRole("button", { name: "Resend code, available in 30 seconds" });
    expect(resend.getAttribute("aria-disabled")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("verifies the code once every digit is in, shows a rejection under the cells, then welcomes the person back", async () => {
    const onCodeSubmit = vi.fn((code: string) => (code === "123456" ? MIRA : Promise.reject(new Error("That code has expired."))));
    const onSignIn = vi.fn();
    const { container } = mount(
      <SignInSteps defaultStep="code" defaultEmail={MIRA.email} onCodeSubmit={onCodeSubmit} onSignIn={onSignIn} details={[{ label: "Workspace", value: "Harbor Studio" }]} onSignOut={() => {}} />,
    );
    typeCode("111111");
    await settle();
    expect(onCodeSubmit).toHaveBeenCalledWith("111111", MIRA.email);
    expect(shows("That code has expired.")).toBe(true);
    expect(await violations(container)).toEqual([]);

    typeCode("123456");
    await settle();
    const welcome = screen.getByRole("heading", { name: "Welcome back, Mira" });
    expect(document.activeElement).toBe(welcome);
    expect(onSignIn).toHaveBeenCalledWith({ ...MIRA }, "email");
    const rows = within(container.querySelector("dl")!);
    expect(rows.getByText("Email code")).toBeTruthy();
    expect(rows.getByText("Harbor Studio")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    // Signing out goes back to the email step with the address kept and focused.
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await settle();
    const email = screen.getByLabelText("Email") as HTMLInputElement;
    expect(email.value).toBe(MIRA.email);
    expect(document.activeElement).toBe(email);
  });

  it("signs in with a passkey or a provider, and names the method", async () => {
    const onPasskey = vi.fn(async () => MIRA);
    const onSignIn = vi.fn();
    const { unmount } = mount(<SignInSteps onPasskey={onPasskey} onSignIn={onSignIn} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in with a passkey" }));
    await settle();
    expect(onSignIn).toHaveBeenCalledWith(MIRA, "passkey");
    expect(screen.getByText("Passkey")).toBeTruthy();
    unmount();

    const onProviderSelect = vi.fn(() => MIRA);
    mount(<SignInSteps providers={[{ id: "sso", name: "SSO" }]} onProviderSelect={onProviderSelect} />);
    const list = screen.getByRole("list", { name: "Single sign-on" });
    fireEvent.click(within(list).getByRole("button", { name: "Continue with SSO" }));
    await settle();
    expect(onProviderSelect).toHaveBeenCalledWith({ id: "sso", name: "SSO" });
    expect(screen.getByRole("heading", { name: "Welcome back, Mira" })).toBeTruthy();
    expect(screen.getByText("SSO")).toBeTruthy();
  });

  it("follows a controlled step and asks for changes through onStepChange", async () => {
    const onStepChange = vi.fn();
    mount(<SignInSteps step="code" defaultEmail={MIRA.email} onStepChange={onStepChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Change email" }));
    await settle();
    expect(onStepChange).toHaveBeenCalledWith("email");
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeTruthy();
  });
});

/* Passkey login ---------------------------------------------------------------------------------- */

describe("Passkey login", () => {
  it("waits for the passkey, and Cancel aborts the request and gives focus back", async () => {
    let signal: AbortSignal | undefined;
    const onPasskey = vi.fn((given: AbortSignal) => {
      signal = given;
      return new Promise<typeof MIRA>(() => {});
    });
    const { container } = mount(<PasskeyLogin onPasskey={onPasskey} legalLinks={[{ label: "Terms", href: "#terms" }]} />);
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeTruthy();
    const passkey = screen.getByRole("button", { name: "Sign in with passkey" });
    fireEvent.click(passkey);
    expect(passkey.getAttribute("aria-busy")).toBe("true");
    expect(passkey.textContent).toContain("Waiting for your device");
    expect(within(screen.getByRole("navigation", { name: "Legal" })).getByRole("link", { name: "Terms" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(signal?.aborted).toBe(true);
    expect(passkey.textContent).toContain("Sign in with passkey");
    expect(document.activeElement).toBe(passkey);
  });

  it("shows a refused passkey, then signs in by emailed code", async () => {
    const onSignIn = vi.fn();
    const { container } = mount(
      <PasskeyLogin
        onPasskey={() => Promise.reject(new Error("No passkey on this device."))}
        onEmailSubmit={() => undefined}
        onCodeSubmit={(code) => (code === "123456" ? undefined : Promise.reject(new Error("Wrong code.")))}
        onSignIn={onSignIn}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sign in with passkey" }));
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("No passkey on this device.");
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Use email instead" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Sign in with email" })).toBeTruthy();
    const email = screen.getByLabelText("Email");
    expect(document.activeElement).toBe(email);
    fireEvent.change(email, { target: { value: "Mira.Chen@harbor.dev" } });
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeTruthy();
    typeCode("123456");
    await settle();
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Welcome back" }));
    expect(onSignIn).toHaveBeenCalledWith({ account: { email: "mira.chen@harbor.dev" }, method: "email", mode: "sign-in" });
    expect(await violations(container)).toEqual([]);
  });

  it("switches to sign up, uncontrolled or controlled, and starts on email without a passkey handler", async () => {
    const onModeChange = vi.fn();
    const { unmount } = mount(<PasskeyLogin onPasskey={() => MIRA} onModeChange={onModeChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    await settle();
    expect(onModeChange).toHaveBeenCalledWith("sign-up");
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeTruthy();
    expect(screen.getByLabelText("Work email")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
    unmount();

    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <PasskeyLogin mode="sign-in" onModeChange={onModeChange} />
      </MotionConfig>,
    );
    expect(screen.getByRole("heading", { name: "Sign in with email" })).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <PasskeyLogin mode="sign-up" onModeChange={onModeChange} />
      </MotionConfig>,
    );
    await settle();
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeTruthy();
  });
});

/* Sign up card ----------------------------------------------------------------------------------- */

describe("Sign up card", () => {
  it("shows every problem after a submit, focuses the first one and never submits", async () => {
    const onSubmit = vi.fn();
    const { container } = mount(<SignUpCard termsLabel="I agree to the terms" confirmPassword onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(shows("Enter your name.")).toBe(true);
    expect(shows("Enter your email address.")).toBe(true);
    expect(shows("Choose a password.")).toBe(true);
    expect(shows("Confirm your password.")).toBe(true);
    expect(shows("Accept the terms to continue.")).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText("Full name"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "harbor-2026" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "harbor-2027" } });
    expect(shows("Passwords don't match.")).toBe(true);
  });

  it("is pending while the submit runs, shows a rejection, and welcomes the person once it resolves", async () => {
    let request = deferred();
    const onSubmit = vi.fn(() => request.promise);
    const { container } = mount(<SignUpCard termsLabel="I agree to the terms" onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Mira Chen" } });
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "mira.chen@harbor.dev" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "harbor-2026" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Email me product updates" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "I agree to the terms" }));
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(onSubmit).toHaveBeenCalledWith({ name: "Mira Chen", email: "mira.chen@harbor.dev", password: "harbor-2026", confirmPassword: "", updates: true, terms: true });
    expect(screen.getByRole("button", { name: /Create account/ }).getAttribute("aria-busy")).toBe("true");

    await act(async () => {
      request.reject(new Error("That email already has an account."));
      await request.promise.catch(() => {});
    });
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("That email already has an account.");
    expect(await violations(container)).toEqual([]);

    request = deferred();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Welcome, Mira" }));
    const rows = within(container.querySelector("dl")!);
    expect(rows.getByText("Email")).toBeTruthy();
    expect(rows.getByText("On")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("finishes through a provider that fills in the name, and takes controlled values", async () => {
    mount(<SignUpCard providers={[{ id: "sso", name: "SSO" }]} onProviderSelect={() => ({ name: "Mira Chen", email: MIRA.email })} />);
    fireEvent.click(within(screen.getByRole("list", { name: "Sign up with" })).getByRole("button", { name: "Sign up with SSO" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Welcome, Mira" })).toBeTruthy();
    expect(screen.getByText("SSO")).toBeTruthy();
  });

  it("reports edits through onValuesChange and keeps showing the controlled values", () => {
    const onValuesChange = vi.fn();
    const values = { name: "Mira", email: "", password: "", confirmPassword: "", updates: false, terms: false };
    mount(<SignUpCard values={values} onValuesChange={onValuesChange} />);
    const name = screen.getByLabelText("Full name") as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Mira Chen" } });
    expect(onValuesChange).toHaveBeenCalledWith({ ...values, name: "Mira Chen" });
    expect(name.value).toBe("Mira");
  });
});

/* Painted login ---------------------------------------------------------------------------------- */

describe("Painted login", () => {
  it("shows the arrow only once both fields have text, and Enter still asks for what is missing", async () => {
    const onSubmit = vi.fn();
    const { container } = mount(<PaintedLogin eyebrow="Log in to" title="Fernleaf" onSubmit={onSubmit} />);
    const email = screen.getByLabelText("Email");
    expect(screen.queryByRole("button", { name: "Log in" })).toBeNull();
    fireEvent.keyDown(email, { key: "Enter" });
    expect(shows("Enter your email address.")).toBe(true);
    expect(shows("Enter your password.")).toBe(true);
    expect(document.activeElement).toBe(email);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);

    fireEvent.change(email, { target: { value: "mira@harbor.dev" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "tidepool-42" } });
    expect(screen.getByRole("button", { name: "Log in" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("is pending while the submit runs, shows a rejection, then says who is signed in", async () => {
    let request = deferred();
    const onSubmit = vi.fn(() => request.promise);
    const { container } = mount(<PaintedLogin defaultEmail="mira@harbor.dev" onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "tidepool-42" } });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(onSubmit).toHaveBeenCalledWith({ email: "mira@harbor.dev", password: "tidepool-42" });
    expect(screen.getByRole("button", { name: "Log in" }).getAttribute("aria-busy")).toBe("true");
    expect(shows("Logging in…")).toBe(true);

    await act(async () => {
      request.reject(new Error("That email and password don't match."));
      await request.promise.catch(() => {});
    });
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("That email and password don't match.");
    expect(await violations(container)).toEqual([]);

    request = deferred();
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    await settle();
    const done = screen.getByText(/Signed in as/).closest("[role=status]");
    expect(done?.textContent).toContain("mira@harbor.dev");
    expect(document.activeElement).toBe(done);
    expect(await violations(container)).toEqual([]);
  });

  it("goes back by link or by button, and names the section after the headline", () => {
    const onBack = vi.fn();
    const { unmount } = mount(<PaintedLogin title="Welcome back" backHref="/" />);
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("region", { name: "Welcome back" })).toBeTruthy();
    unmount();
    mount(<PaintedLogin onBack={onBack} backLabel="All notebooks" />);
    fireEvent.click(screen.getByRole("button", { name: "All notebooks" }));
    expect(onBack).toHaveBeenCalled();
  });
});

/* Empty scenes ----------------------------------------------------------------------------------- */

const quick = (overrides: Partial<EmptyScenesScene> = {}): EmptyScenesScene => ({
  id: "offline",
  label: "Offline",
  idle: { title: "You’re offline", description: "Edits stay on this device.", actionLabel: "Try again" },
  done: { title: "Back online", description: "Three edits synced.", actionLabel: "Go offline" },
  loading: "Reconnecting…",
  ...overrides,
});

describe("Empty scenes", () => {
  it("picks a scene from a radio group, which the arrow keys move through, and redraws the picture", async () => {
    const onSceneChange = vi.fn();
    const { container } = mount(<EmptyScenes onSceneChange={onSceneChange} />);
    const group = screen.getByRole("radiogroup", { name: "Empty state" });
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("img", { name: "A magnifying glass over three empty result rows" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "No results for “launch plan”" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.click(within(group).getByRole("radio", { name: "Offline" }));
    await settle();
    expect(onSceneChange).toHaveBeenCalledWith("offline");
    expect(screen.getByRole("heading", { name: "You’re offline" })).toBeTruthy();
    expect(within(group).getByRole("radio", { name: "Offline" }).getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(within(group).getByRole("radio", { name: "Offline" }), { key: "ArrowRight" });
    await settle();
    expect(screen.getByRole("heading", { name: "All caught up" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("switches between idle and done by default, and announces the outcome", async () => {
    mount(<EmptyScenes />);
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await settle();
    expect(screen.getByRole("heading", { name: "9 results for “launch plan”" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "A results list with a search field and two results" })).toBeTruthy();
    expect(document.querySelector("[aria-live=polite]")?.textContent).toContain("Filters cleared.");
    fireEvent.click(screen.getByRole("button", { name: "Restore filters" }));
    await settle();
    expect(screen.getByRole("heading", { name: "No results for “launch plan”" })).toBeTruthy();
  });

  it("shows the loading line while an action's promise runs, lands where it resolves, and returns on a rejection", async () => {
    let request = deferred<void | "idle" | "done">();
    const onAction = vi.fn(() => request.promise);
    const onPhaseChange = vi.fn();
    const { container } = mount(<EmptyScenes scenes={[quick({ onAction })]} onPhaseChange={onPhaseChange} />);
    // One scene: no picker.
    expect(screen.queryByRole("radiogroup")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onAction).toHaveBeenCalledWith("idle");
    expect(onPhaseChange).toHaveBeenLastCalledWith("loading");
    expect(screen.getByRole("button", { name: /Try again/ }).getAttribute("aria-busy")).toBe("true");
    expect(shows("Reconnecting…")).toBe(true);
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      request.reject(new Error("Still no connection."));
      await request.promise.catch(() => {});
    });
    await settle();
    expect(onPhaseChange).toHaveBeenLastCalledWith("idle");
    expect(screen.getByRole("heading", { name: "You’re offline" })).toBeTruthy();
    expect(document.querySelector("[aria-live=polite]")?.textContent).toBe("Still no connection.");

    request = deferred();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    await settle();
    expect(onPhaseChange).toHaveBeenLastCalledWith("done");
    expect(screen.getByRole("heading", { name: "Back online" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled phase and scene", async () => {
    const onPhaseChange = vi.fn();
    const onSceneChange = vi.fn();
    mount(<EmptyScenes scene="inbox" phase="done" onPhaseChange={onPhaseChange} onSceneChange={onSceneChange} />);
    expect(screen.getByRole("heading", { name: "Still all caught up" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await settle();
    expect(onPhaseChange).toHaveBeenCalledWith("idle");
    expect(screen.getByRole("heading", { name: "Still all caught up" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Not found" }));
    await settle();
    expect(onSceneChange).toHaveBeenCalledWith("map");
    expect(screen.getByRole("radio", { name: "Caught up" }).getAttribute("aria-checked")).toBe("true");
  });
});

/* Not found -------------------------------------------------------------------------------------- */

const VARIANTS: NotFoundVariant[] = ["glitch", "magnetic", "spotlight", "stacked", "terminal"];

describe("Not found", () => {
  it.each(VARIANTS)("%s: the heading carries the code, the big code is decoration, and the way out is a link", async (variant) => {
    const { container } = mount(<NotFound variant={variant} secondaryAction={{ label: "Search the docs", href: "/docs" }} />);
    const heading = screen.getByRole("heading", { name: "Error 404: Page not found" });
    expect(screen.getByRole("region", { name: "Error 404: Page not found" })).toBeTruthy();
    expect(heading.tagName).toBe("H2");
    expect(screen.getByRole("link", { name: "Back home" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Search the docs" }).getAttribute("href")).toBe("/docs");
    expect(await violations(container)).toEqual([]);
  });

  it("types the terminal's lines, which read whole, and takes a path, a code and button actions", async () => {
    const onClick = vi.fn();
    const { container } = mount(<NotFound variant="terminal" code="410" title="This guide is gone" path="/guides/tide-tables" headingLevel={3} primaryAction={{ label: "Go back", onClick }} />);
    expect(screen.getByRole("heading", { level: 3, name: "Error 410: This guide is gone" })).toBeTruthy();
    expect(container.textContent).toContain("cd: no such file or directory: /guides/tide-tables");
    expect(container.textContent).toContain("$ status 410");
    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(onClick).toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });
});
