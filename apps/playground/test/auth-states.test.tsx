// The auth and empty-state blocks: Passwordless sign in, Sign up, Empty scenes and Not found. Each one's steps, validation, focus, controlled state and keyboard, with axe on the states the demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EmptyScenes,
  NotFound,
  PasswordlessSignIn,
  SignUp,
  type EmptyScenesScene,
  type NotFoundVariant,
  type PasswordlessSignInLabels,
  type SignUpLabels,
} from "@kilnui/react/porcelain/blocks";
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

/* Passwordless sign in ---------------------------------------------------------------------------------- */

describe("Passwordless sign in", () => {
  it("checks the email, offers a fix for a mistyped domain, then sends a code", async () => {
    const request = deferred();
    const onEmailSubmit = vi.fn(() => request.promise);
    const { container } = mount(<PasswordlessSignIn onEmailSubmit={onEmailSubmit} />);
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
      <PasswordlessSignIn defaultStep="code" defaultEmail={MIRA.email} onCodeSubmit={onCodeSubmit} onSignIn={onSignIn} details={[{ label: "Workspace", value: "Harbor Studio" }]} onSignOut={() => {}} />,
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
    const { unmount } = mount(<PasswordlessSignIn onPasskey={onPasskey} onSignIn={onSignIn} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in with a passkey" }));
    await settle();
    expect(onSignIn).toHaveBeenCalledWith(MIRA, "passkey");
    expect(screen.getByText("Passkey")).toBeTruthy();
    unmount();

    const onProviderSelect = vi.fn(() => MIRA);
    mount(<PasswordlessSignIn providers={[{ id: "sso", name: "SSO" }]} onProviderSelect={onProviderSelect} />);
    const list = screen.getByRole("list", { name: "Single sign-on" });
    fireEvent.click(within(list).getByRole("button", { name: "Continue with SSO" }));
    await settle();
    expect(onProviderSelect).toHaveBeenCalledWith({ id: "sso", name: "SSO" });
    expect(screen.getByRole("heading", { name: "Welcome back, Mira" })).toBeTruthy();
    expect(screen.getByText("SSO")).toBeTruthy();
  });

  it("follows a controlled step and asks for changes through onStepChange", async () => {
    const onStepChange = vi.fn();
    mount(<PasswordlessSignIn step="code" defaultEmail={MIRA.email} onStepChange={onStepChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Change email" }));
    await settle();
    expect(onStepChange).toHaveBeenCalledWith("email");
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeTruthy();
  });
});

/* Sign up ---------------------------------------------------------------------------------------- */

describe("Sign up", () => {
  it("shows every problem after a submit, focuses the first one and never submits", async () => {
    const onSubmit = vi.fn();
    const { container } = mount(<SignUp termsLabel="I agree to the terms" confirmPassword onSubmit={onSubmit} />);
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
    const { container } = mount(<SignUp termsLabel="I agree to the terms" onSubmit={onSubmit} />);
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
    mount(<SignUp providers={[{ id: "sso", name: "SSO" }]} onProviderSelect={() => ({ name: "Mira Chen", email: MIRA.email })} />);
    fireEvent.click(within(screen.getByRole("list", { name: "Sign up with" })).getByRole("button", { name: "Sign up with SSO" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Welcome, Mira" })).toBeTruthy();
    expect(screen.getByText("SSO")).toBeTruthy();
  });

  it("reports edits through onValuesChange and keeps showing the controlled values", () => {
    const onValuesChange = vi.fn();
    const values = { name: "Mira", email: "", password: "", confirmPassword: "", updates: false, terms: false };
    mount(<SignUp values={values} onValuesChange={onValuesChange} />);
    const name = screen.getByLabelText("Full name") as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Mira Chen" } });
    expect(onValuesChange).toHaveBeenCalledWith({ ...values, name: "Mira Chen" });
    expect(name.value).toBe("Mira");
  });
});


/* Every word through labels ---------------------------------------------------------------------------- */

describe("every word through labels", () => {
  it("Passwordless sign in: each step, its messages and what it announces", async () => {
    const labels: PasswordlessSignInLabels = {
      intro: "Wir senden Ihnen einen {length}-stelligen Code.",
      email: "E-Mail",
      emailPlaceholder: "name@beispiel.de",
      emailRequired: "Geben Sie Ihre E-Mail ein.",
      emailInvalid: "Geben Sie eine ganze Adresse ein.",
      didYouMean: "Meinten Sie {email}?",
      useEmail: "{email} verwenden",
      emailChanged: "E-Mail geändert zu {email}",
      continue: "Weiter",
      or: "oder",
      passkey: "Mit Passkey anmelden",
      providerList: "Einmalanmeldung",
      continueWith: "Weiter mit {provider}",
      checkEmail: "Prüfen Sie Ihre E-Mail",
      enterCode: "Geben Sie den {length}-stelligen Code ein.",
      change: "Ändern",
      changeEmail: "E-Mail ändern",
      code: "Bestätigungscode",
      verify: "Bestätigen",
      codeIncomplete: "Geben Sie alle {length} Ziffern ein.",
      resend: "Code erneut senden",
      resendIn: "Erneut senden in {time}",
      resendAvailableIn: "Code erneut senden, möglich in {seconds} Sekunden",
      resending: "Neuer Code wird gesendet…",
      sendFailed: "Code nicht gesendet. Erneut versuchen.",
      codeFailed: "Der Code passt nicht.",
      resendFailed: "Neuer Code nicht gesendet.",
      passkeyFailed: "Passkey abgebrochen",
      providerFailed: "{provider} nicht abgeschlossen",
      sending: "Code wird gesendet",
      sent: "Code gesendet an {email}",
      notSent: "Code nicht gesendet",
      checking: "Code wird geprüft",
      noMatch: "Code passt nicht",
      resent: "Neuer Code gesendet",
      notResent: "Neuer Code nicht gesendet",
      editEmail: "E-Mail bearbeiten",
      waitingForPasskey: "Warte auf Passkey",
      opening: "{provider} wird geöffnet",
      signedIn: "Angemeldet mit {method}",
      withEmailCode: "einem E-Mail-Code",
      withPasskey: "einem Passkey",
      signedOut: "Abgemeldet",
      welcomeBack: (firstName) => (firstName ? `Willkommen zurück, ${firstName}` : "Willkommen zurück"),
      signedInWith: "Angemeldet mit",
      emailCodeMethod: "E-Mail-Code",
      passkeyMethod: "Passkey",
      signOut: "Abmelden",
      otpInput: { cell: "Ziffer {index} von {length}" },
    };
    const send = deferred();
    const onCodeSubmit = vi.fn((code: string) => (code === "123456" ? MIRA : Promise.reject(new Error(""))));
    const { container } = mount(
      <PasswordlessSignIn
        providers={[{ id: "sso", name: "SSO" }]}
        onPasskey={() => Promise.reject(new Error(""))}
        onEmailSubmit={() => send.promise}
        onCodeSubmit={onCodeSubmit}
        onSignOut={() => {}}
        labels={labels}
      />,
    );
    expect(shows("Wir senden Ihnen einen 6-stelligen Code.")).toBe(true);
    const email = screen.getByLabelText("E-Mail");
    expect(email.getAttribute("placeholder")).toBe("name@beispiel.de");
    expect(shows("oder")).toBe(true);
    expect(within(screen.getByRole("list", { name: "Einmalanmeldung" })).getByRole("button", { name: "Weiter mit SSO" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mit Passkey anmelden" }));
    expect(shows("Warte auf Passkey")).toBe(true);
    await settle();
    expect(shows("Passkey abgebrochen")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(shows("Geben Sie Ihre E-Mail ein.")).toBe(true);
    fireEvent.change(email, { target: { value: "mira@" } });
    expect(shows("Geben Sie eine ganze Adresse ein.")).toBe(true);
    fireEvent.change(email, { target: { value: "mira@gmial.com" } });
    fireEvent.blur(email);
    expect(screen.getByRole("button", { name: "mira@gmail.com verwenden" }).parentElement?.textContent).toBe("Meinten Sie mira@gmail.com?");
    fireEvent.click(screen.getByRole("button", { name: "mira@gmail.com verwenden" }));
    expect(shows("E-Mail geändert zu mira@gmail.com")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(shows("Code wird gesendet")).toBe(true);
    await act(async () => {
      send.resolve();
      await send.promise;
    });
    await settle();

    expect(shows("Code gesendet an mira@gmail.com")).toBe(true);
    expect(screen.getByRole("heading", { name: "Prüfen Sie Ihre E-Mail" })).toBeTruthy();
    expect(shows("Geben Sie den 6-stelligen Code ein.")).toBe(true);
    expect(screen.getByRole("button", { name: "E-Mail ändern" }).textContent).toBe("Ändern");
    expect(screen.getByRole("group", { name: "Bestätigungscode" })).toBeTruthy();
    const resend = screen.getByRole("button", { name: "Code erneut senden, möglich in 30 Sekunden" });
    expect(resend.textContent).toMatch(/^Erneut senden in/);
    fireEvent.click(screen.getByRole("button", { name: "Bestätigen" }));
    expect(shows("Geben Sie alle 6 Ziffern ein.")).toBe(true);
    fireEvent.change(screen.getByLabelText("Ziffer 1 von 6"), { target: { value: "111111" } });
    await settle();
    expect(shows("Der Code passt nicht.")).toBe(true);
    expect(shows("Code passt nicht")).toBe(true);
    expect(await violations(container)).toEqual([]);

    fireEvent.change(screen.getByLabelText("Ziffer 1 von 6"), { target: { value: "123456" } });
    await settle();
    expect(screen.getByRole("heading", { name: "Willkommen zurück, Mira" })).toBeTruthy();
    expect(shows("Angemeldet mit einem E-Mail-Code")).toBe(true);
    const rows = within(container.querySelector("dl")!);
    expect(rows.getByText("Angemeldet mit")).toBeTruthy();
    expect(rows.getByText("E-Mail-Code")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Abmelden" }));
    await settle();
    expect(shows("Abgemeldet")).toBe(true);
  });

  it("Sign up: fields, every message, providers and the welcome step", async () => {
    const labels: SignUpLabels = {
      name: "Vollständiger Name",
      namePlaceholder: "Erika Muster",
      email: "Arbeits-E-Mail",
      emailPlaceholder: "name@beispiel.de",
      password: "Passwort",
      passwordPlaceholder: "Passwort wählen",
      confirmPassword: "Passwort bestätigen",
      confirmPasswordPlaceholder: "Noch einmal eingeben",
      nameRequired: "Geben Sie Ihren Namen ein.",
      nameTooShort: "Geben Sie den vollen Namen ein.",
      emailRequired: "Geben Sie Ihre E-Mail ein.",
      emailInvalid: "Geben Sie eine ganze Adresse ein.",
      passwordRequired: "Wählen Sie ein Passwort.",
      passwordNeeds: (rule) => `Dem Passwort fehlt: ${rule}.`,
      confirmRequired: "Bestätigen Sie das Passwort.",
      passwordsDiffer: "Die Passwörter weichen ab.",
      termsRequired: "Stimmen Sie den Bedingungen zu.",
      submitFailed: "Konto nicht angelegt. Erneut versuchen.",
      providerList: "Registrieren mit",
      signUpWith: "Registrieren mit {provider}",
      or: "oder",
      opening: "{provider} wird geöffnet",
      providerFailed: "{provider} nicht abgeschlossen",
      creating: "Konto wird angelegt",
      notCreated: "Konto nicht angelegt",
      created: "Konto angelegt mit {method}",
      yourEmail: "Ihrer E-Mail",
      welcome: (firstName) => `Willkommen, ${firstName || "du"}`,
      ready: "Ihr Konto ist bereit.",
      confirmationSent: "Wir haben eine Bestätigung an {email} gesendet.",
      signedUpWith: "Registriert mit",
      emailMethod: "E-Mail",
      productUpdates: "Neuigkeiten",
      on: "An",
      off: "Aus",
      passwordInput: { show: "Passwort zeigen" },
    };
    const request = deferred();
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error("")).mockReturnValue(request.promise);
    const { container } = mount(
      <SignUp
        providers={[{ id: "sso", name: "SSO" }]}
        onProviderSelect={() => Promise.reject(new Error(""))}
        confirmPassword
        termsLabel="Ich stimme zu"
        updatesLabel="Neuigkeiten per E-Mail"
        submitLabel="Konto anlegen"
        onSubmit={onSubmit}
        labels={labels}
      />,
    );
    const list = screen.getByRole("list", { name: "Registrieren mit" });
    fireEvent.click(within(list).getByRole("button", { name: "Registrieren mit SSO" }));
    expect(shows("SSO wird geöffnet")).toBe(true);
    await settle();
    expect(shows("SSO nicht abgeschlossen")).toBe(true);
    expect(shows("oder")).toBe(true);
    expect(screen.getByLabelText("Vollständiger Name").getAttribute("placeholder")).toBe("Erika Muster");
    expect(screen.getByLabelText("Arbeits-E-Mail").getAttribute("placeholder")).toBe("name@beispiel.de");
    expect(screen.getByLabelText("Passwort").getAttribute("placeholder")).toBe("Passwort wählen");
    expect(screen.getByLabelText("Passwort bestätigen").getAttribute("placeholder")).toBe("Noch einmal eingeben");
    expect(screen.getAllByRole("button", { name: "Passwort zeigen" })).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Konto anlegen" }));
    for (const message of ["Geben Sie Ihren Namen ein.", "Geben Sie Ihre E-Mail ein.", "Wählen Sie ein Passwort.", "Bestätigen Sie das Passwort.", "Stimmen Sie den Bedingungen zu."])
      expect(shows(message)).toBe(true);
    fireEvent.change(screen.getByLabelText("Vollständiger Name"), { target: { value: "M" } });
    fireEvent.change(screen.getByLabelText("Arbeits-E-Mail"), { target: { value: "mira@" } });
    fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "harbor" } });
    fireEvent.change(screen.getByLabelText("Passwort bestätigen"), { target: { value: "harbour" } });
    expect(shows("Geben Sie den vollen Namen ein.")).toBe(true);
    expect(shows("Geben Sie eine ganze Adresse ein.")).toBe(true);
    expect(shows("Dem Passwort fehlt: At least 8 characters.")).toBe(true);
    expect(shows("Die Passwörter weichen ab.")).toBe(true);

    fireEvent.change(screen.getByLabelText("Vollständiger Name"), { target: { value: "Mira Chen" } });
    fireEvent.change(screen.getByLabelText("Arbeits-E-Mail"), { target: { value: "mira.chen@harbor.dev" } });
    fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "harbor-2026" } });
    fireEvent.change(screen.getByLabelText("Passwort bestätigen"), { target: { value: "harbor-2026" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Ich stimme zu" }));
    fireEvent.click(screen.getByRole("button", { name: "Konto anlegen" }));
    expect(shows("Konto wird angelegt")).toBe(true);
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("Konto nicht angelegt. Erneut versuchen.");
    expect(shows("Konto nicht angelegt")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Konto anlegen" }));
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    await settle();
    expect(screen.getByRole("heading", { name: "Willkommen, Mira" })).toBeTruthy();
    expect(shows("Konto angelegt mit Ihrer E-Mail")).toBe(true);
    expect(container.textContent).toContain("Ihr Konto ist bereit. Wir haben eine Bestätigung an mira.chen@harbor.dev gesendet.");
    const rows = within(container.querySelector("dl")!);
    for (const word of ["Registriert mit", "E-Mail", "Neuigkeiten", "Aus"]) expect(rows.getByText(word)).toBeTruthy();
    expect(await violations(container)).toEqual([]);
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

  it("takes the words it writes itself from labels", () => {
    const { container } = mount(
      <NotFound variant="terminal" title="Seite nicht gefunden" path="/preise" labels={{ error: "Fehler {code}:", noSuchPath: "cd: Datei oder Verzeichnis nicht gefunden: {path}" }} />,
    );
    expect(screen.getByRole("heading", { name: "Fehler 404: Seite nicht gefunden" })).toBeTruthy();
    expect(container.textContent).toContain("cd: Datei oder Verzeichnis nicht gefunden: /preise");
  });
});
