// The forms track: Select's morph opening and Billing toggle, and what folded into Radio group (tiles, the gliding ring),
// Filter chips ("+N more"), Password input (the eyes, counts) and Theme toggle (one button, page transitions).
// Keys, roles and names, controlled and uncontrolled use, and axe on the states the mount test never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  BillingToggle,
  BillingTogglePrice,
  FilterChips,
  Select,
  PasswordInput,
  RadioGroup,
  ThemeToggle,
  type SelectGroup,
  type SelectOption,
  type RadioOption,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactElement) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const press = async (el: Element, key: string) => {
  await act(async () => {
    fireEvent.keyDown(el, { key });
  });
};
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
};
/** Escape as the browser sends it to the focused element; returns whether something cancelled it. */
const escape = async () => {
  const target = document.activeElement ?? document.body;
  const down = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  await act(async () => {
    target.dispatchEvent(down);
  });
  return down.defaultPrevented;
};

/* Morph select ---------------------------------------------------------------------------------------------------- */

const STATUSES: SelectOption[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "overdue", label: "Overdue", disabled: true },
  { value: "paid", label: "Paid", meta: "Closes it" },
  { value: "void", label: "Void" },
];

const CURRENCIES: SelectGroup[] = [
  {
    label: "Common",
    options: [
      { value: "USD", label: "US dollar", keywords: "United States" },
      { value: "EUR", label: "Euro", keywords: "Germany France" },
      { value: "GBP", label: "British pound" },
    ],
  },
  {
    label: "More currencies",
    options: [
      { value: "CHF", label: "Swiss franc" },
      { value: "DKK", label: "Danish krone", keywords: "Denmark" },
      { value: "NOK", label: "Norwegian krone" },
      { value: "SEK", label: "Swedish krona" },
      { value: "INR", label: "Indian rupee" },
      { value: "MXN", label: "Mexican peso" },
    ],
  },
];

const trigger = (name: string) => screen.getAllByRole("combobox", { name }).find((el) => el.tagName === "BUTTON")!;

describe("Select opening in place (morph)", () => {
  it("opens from the keyboard, walks past disabled options and commits with Enter", async () => {
    const onValueChange = vi.fn();
    still(<Select opening="morph" label="Status" options={STATUSES} defaultValue="sent" onValueChange={onValueChange} name="status" />);
    const field = trigger("Status");
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(field.textContent).toContain("Sent");

    await act(async () => field.focus());
    await press(field, "ArrowDown");
    expect(field.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox", { name: "Status" });
    // The picked option is active, and the trigger keeps focus while it points at it.
    const activeName = () => document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent;
    expect(activeName()).toBe("Sent");
    expect(within(list).getByRole("option", { name: "Sent" }).getAttribute("aria-selected")).toBe("true");

    // Overdue is disabled, so the arrow skips it.
    await press(field, "ArrowDown");
    expect(activeName()).toContain("Paid");
    await press(field, "End");
    expect(activeName()).toBe("Void");
    await press(field, "Home");
    expect(activeName()).toBe("Draft");

    await press(field, "ArrowDown");
    await press(field, "ArrowDown");
    await press(field, "Enter");
    expect(onValueChange).toHaveBeenCalledWith("paid", expect.objectContaining({ value: "paid", label: "Paid" }));
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(field);
    expect((document.querySelector('input[name="status"]') as HTMLInputElement).value).toBe("paid");
  });

  it("jumps to an option by its first letters, and a click picks one", async () => {
    still(<Select opening="morph" label="Status" options={STATUSES} />);
    const field = trigger("Status");
    expect(field.textContent).toContain("Choose…");
    await act(async () => field.focus());
    await press(field, "v");
    expect(field.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent).toBe("Void");
    await click(screen.getByRole("option", { name: "Draft" }));
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(field.textContent).toContain("Draft");
  });

  it("works in a form: posts while enabled, goes back on reset, can be required, and hands its ref to the field", async () => {
    const ref = { current: null as HTMLButtonElement | null };
    const onValueChange = vi.fn();
    still(
      <form aria-label="Invoice">
        <Select opening="morph" label="Status" name="status" options={STATUSES} defaultValue="sent" onValueChange={onValueChange} ref={ref} />
        <Select opening="morph" label="Owner" name="owner" options={STATUSES} defaultValue="draft" disabled />
        <Select opening="morph" label="Next step" name="next" options={STATUSES} required />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Invoice" });
    const posted = () => [...new FormData(form).entries()].map(([k, v]) => `${k}=${String(v)}`);
    expect(ref.current).toBe(trigger("Status"));
    // An empty required field posts "", as a native select does; a disabled one posts nothing.
    expect(posted()).toEqual(["status=sent", "next="]);
    expect(form.checkValidity()).toBe(false);
    await click(trigger("Status"));
    await click(screen.getByRole("option", { name: /^Paid/ }));
    expect(onValueChange).toHaveBeenCalledWith("paid", expect.objectContaining({ value: "paid", label: "Paid" }));
    expect(posted()).toEqual(["status=paid", "next="]);
    await act(async () => form.reset());
    expect(posted()).toEqual(["status=sent", "next="]);
    expect(trigger("Status").textContent).toContain("Sent");
  });

  it("leaves the value to its owner when controlled", async () => {
    const onValueChange = vi.fn();
    still(<Select opening="morph" label="Status" options={STATUSES} value="draft" onValueChange={onValueChange} />);
    const field = trigger("Status");
    await click(field);
    await click(screen.getByRole("option", { name: "Void" }));
    expect(onValueChange).toHaveBeenCalledWith("void", expect.anything());
    expect(field.textContent).toContain("Draft");
  });

  it("claims Escape only while it is open, so a dialog around it stays open", async () => {
    still(<Select opening="morph" label="Status" options={STATUSES} defaultValue="draft" />);
    const field = trigger("Status");
    await act(async () => field.focus());
    await press(field, "ArrowDown");
    expect(await escape()).toBe(true);
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(field);
    // Closed, the key is left for whatever is around it.
    expect(await escape()).toBe(false);
  });

  it("searches a long list: typing opens it with the query, filters by label and keywords, and says what it found", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<Select opening="morph" label="Currency" options={CURRENCIES} defaultValue="EUR" onValueChange={onValueChange} />);
    const field = trigger("Currency");
    await act(async () => field.focus());
    await press(field, "d");
    const search = screen.getByRole("combobox", { name: "Search currency" }) as HTMLInputElement;
    expect(document.activeElement).toBe(search);
    expect(search.value).toBe("d");
    await act(async () => {
      fireEvent.change(search, { target: { value: "denmark" } });
    });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Danish krone"]);
    expect(screen.getByRole("status").textContent).toBe("1 option");
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.change(search, { target: { value: "zzz" } });
    });
    // The message sits beside the listbox, which holds only options and groups.
    const list = screen.getByRole("listbox", { name: "Currency" });
    expect(within(list).queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No matches for “zzz”")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("No matches");
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.change(search, { target: { value: "kr" } });
    });
    // The first match is active as soon as the list narrows, so one step down is the second.
    expect(document.getElementById(search.getAttribute("aria-activedescendant") ?? "")?.textContent).toBe("Danish krone");
    await press(search, "ArrowDown");
    await press(search, "Enter");
    expect(onValueChange).toHaveBeenCalledWith("NOK", expect.anything());
    expect(field.textContent).toContain("Norwegian krone");
  });

  it("passes axe with its grouped list open", async () => {
    const { container } = still(<Select opening="morph" label="Status" options={[{ label: "Open", options: STATUSES.slice(0, 3) }, { label: "Closed", options: STATUSES.slice(3) }]} defaultOpen />);
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
  });
});

/* Billing toggle -------------------------------------------------------------------------------------------------- */

const PERIODS = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "Save $72" },
];

function Pricing() {
  const [period, setPeriod] = useState("monthly");
  return (
    <div>
      <BillingToggle value={period} onValueChange={setPeriod} options={PERIODS} name="period" />
      <BillingTogglePrice amount={period === "yearly" ? 24 : 30} was={period === "yearly" ? 30 : undefined} period="per month" />
    </div>
  );
}

describe("Billing toggle", () => {
  it("is a named radio group whose savings note rewords itself once its period is picked", async () => {
    const { container } = still(<Pricing />);
    const group = screen.getByRole("radiogroup", { name: "Billing period" });
    const yearly = within(group).getByRole("radio", { name: /Yearly/ });
    // Screen readers get the note once; the copies that hold its width are hidden.
    expect(within(group).getByRole("radio", { name: "Yearly Save 20%" })).toBe(yearly);
    expect(screen.queryByText(/^Was/)).toBeNull();

    await click(yearly);
    expect(yearly.getAttribute("aria-checked")).toBe("true");
    expect(within(group).getByRole("radio", { name: "Yearly Save $72" })).toBe(yearly);
    // The old price is struck through and named for screen readers.
    expect(container.querySelector("del")?.textContent).toBe("Was $30");
    expect((container.querySelector('input[name="period"]') as HTMLInputElement).value).toBe("yearly");
    expect(await violations(container)).toEqual([]);

    await press(yearly, "ArrowLeft");
    expect(within(group).getByRole("radio", { name: "Monthly" }).getAttribute("aria-checked")).toBe("true");
  });

  it("works uncontrolled, with Monthly and Yearly by default", async () => {
    const onValueChange = vi.fn();
    still(<BillingToggle defaultValue="yearly" onValueChange={onValueChange} />);
    expect(screen.getByRole("radio", { name: /Yearly/ }).getAttribute("aria-checked")).toBe("true");
    await click(screen.getByRole("radio", { name: "Monthly" }));
    expect(onValueChange).toHaveBeenCalledWith("monthly");
    expect(screen.getByRole("radio", { name: "Monthly" }).getAttribute("aria-checked")).toBe("true");
  });
});

/* Radio group: tiles -------------------------------------------------------------------------------------------- */

const PACKAGING: RadioOption[] = [
  { value: "box", label: "Recycled box", description: "Paper filler", meta: "Free", icon: <svg data-testid="box-icon" /> },
  { value: "gift", label: "Gift wrap", description: "With a card", meta: "$6.00" },
  { value: "mailer", label: "Eco mailer", description: "Compostable pouch", disabledReason: "Too small for this order", meta: "$2.00", disabled: true },
];

describe("Radio group tiles", () => {
  it("shows a disabled tile's reason in place of its description, and arrows skip it", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<RadioGroup label="Packaging" layout="tiles" options={PACKAGING} defaultValue="box" onValueChange={onValueChange} />);
    expect(screen.getByText("Too small for this order")).toBeTruthy();
    expect(screen.queryByText("Compostable pouch")).toBeNull();
    expect(screen.getByTestId("box-icon")).toBeTruthy();
    // The tiles get the gliding ring by default.
    expect(container.querySelector('[role="radiogroup"] > span[aria-hidden]')).not.toBeNull();

    const box = screen.getByRole("radio", { name: /Recycled box/ });
    await act(async () => box.focus());
    await press(box, "ArrowDown");
    expect(onValueChange).toHaveBeenLastCalledWith("gift");
    await press(screen.getByRole("radio", { name: /Gift wrap/ }), "ArrowDown");
    expect(onValueChange).toHaveBeenLastCalledWith("box");
    expect(await violations(container)).toEqual([]);
  });

  it("leaves the ring out with glide={false}, and cards keep their look unless asked", () => {
    const { container, unmount } = still(<RadioGroup label="Packaging" layout="tiles" glide={false} options={PACKAGING} />);
    expect(container.querySelector('[role="radiogroup"] > span[aria-hidden]')).toBeNull();
    unmount();
    const cards = still(<RadioGroup label="Packaging" layout="cards" options={PACKAGING} />);
    expect(cards.container.querySelector('[role="radiogroup"] > span[aria-hidden]')).toBeNull();
  });
});

/* Filter chips: "+N more" ----------------------------------------------------------------------------------------- */

const STAGES = [
  { value: "lead", label: "Lead", count: 48 },
  { value: "qualified", label: "Qualified", count: 31 },
  { value: "proposal", label: "Proposal", count: 14 },
  { value: "negotiation", label: "Negotiation", count: 7 },
  { value: "won", label: "Won", count: 9 },
];

describe("Filter chips folding", () => {
  it("folds the chips past maxVisible behind a fold chip, and keeps a picked one out once folded again", async () => {
    const { container } = still(<FilterChips aria-label="Filter by stage" options={STAGES} maxVisible={3} />);
    const group = screen.getByRole("group", { name: "Filter by stage" });
    expect(within(group).queryByRole("button", { name: /Won/ })).toBeNull();
    const more = within(group).getByRole("button", { name: "+2 more" });
    expect(more.getAttribute("aria-expanded")).toBe("false");

    await click(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(more.textContent).toContain("Show less");
    await click(within(group).getByRole("button", { name: "Won 9" }));
    expect(within(group).getByRole("button", { name: "Won 9" }).getAttribute("aria-pressed")).toBe("true");

    await click(more);
    expect(within(group).getByRole("button", { name: "Won 9" })).toBeTruthy();
    expect(within(group).queryByRole("button", { name: /Negotiation/ })).toBeNull();
    expect(within(group).getByRole("button", { name: "+1 more" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("puts the fold chip in the arrow-key order without selecting it, one at a time", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<FilterChips aria-label="Owner" options={STAGES} maxVisible={2} multiple={false} onValueChange={onValueChange} moreLabel={(n) => `${n} more stages`} />);
    const group = screen.getByRole("radiogroup", { name: "Owner" });
    const qualified = within(group).getByRole("radio", { name: "Qualified 31" });
    await act(async () => qualified.focus());
    await press(qualified, "ArrowLeft");
    expect(onValueChange).toHaveBeenLastCalledWith(["lead"]);
    await press(document.activeElement!, "ArrowRight");
    expect(onValueChange).toHaveBeenLastCalledWith(["qualified"]);
    await press(document.activeElement!, "ArrowRight");
    const more = within(group).getByRole("button", { name: "3 more stages" });
    expect(document.activeElement).toBe(more);
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await press(more, "ArrowRight");
    // Round to All.
    expect(document.activeElement).toBe(within(group).getByRole("radio", { name: /^All/ }));
    expect(await violations(container)).toEqual([]);
  });

  it("shows every chip and no fold chip without maxVisible", () => {
    still(<FilterChips aria-label="Filter by stage" options={STAGES} />);
    expect(screen.getAllByRole("button")).toHaveLength(6);
    expect(screen.queryByRole("button", { expanded: false })).toBeNull();
  });
});

/* Password input ------------------------------------------------------------------------------------------------- */

const RULES = [
  { label: "At least 12 characters", test: (v: string) => v.length >= 12, remaining: (v: string) => Math.max(0, 12 - v.length) },
  { label: "One number or symbol", test: (v: string) => /[\d\W_]/.test(v) },
];

describe("Password input folds", () => {
  it("keeps one name on the show toggle and says with aria-pressed whether the password shows", async () => {
    for (const eye of ["slash", "lids"] as const) {
      const { container, unmount } = still(<PasswordInput label="Password" eye={eye} />);
      const toggle = screen.getByRole("button", { name: "Show password" });
      const field = screen.getByLabelText("Password") as HTMLInputElement;
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(field.type).toBe("password");
      await click(toggle);
      expect(screen.getByRole("button", { name: "Show password" }).getAttribute("aria-pressed")).toBe("true");
      expect(field.type).toBe("text");
      expect(await violations(container)).toEqual([]);
      unmount();
    }
  });

  it("counts the characters a rule still needs, and drops the count once it is met", async () => {
    const { container } = still(<PasswordInput label="Password" rules={RULES} />);
    const field = screen.getByLabelText("Password");
    await act(async () => {
      fireEvent.change(field, { target: { value: "maple7" } });
    });
    const rule = screen.getByText("At least 12 characters").closest("li")!;
    expect(rule.textContent).toContain("6 more");
    await act(async () => {
      fireEvent.change(field, { target: { value: "maple7orchard" } });
    });
    expect(rule.textContent).not.toContain("more");
    expect(await violations(container)).toEqual([]);
  });

  it("shows no counts for rules without `remaining`", async () => {
    still(<PasswordInput label="Password" />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Password"), { target: { value: "abc" } });
    });
    expect(screen.queryByText(/\d+ more/)).toBeNull();
  });
});

/* Theme toggle --------------------------------------------------------------------------------------------------- */

describe("Theme toggle folds", () => {
  it("as one button, is a toggle named for Dark mode", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<ThemeToggle variant="button" defaultValue="light" onValueChange={onValueChange} />);
    const button = screen.getByRole("button", { name: "Dark mode" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    await click(button);
    expect(onValueChange).toHaveBeenCalledWith("dark");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("applies the change at once where the browser has no view transitions", async () => {
    // jsdom has no document.startViewTransition, like an older browser.
    expect("startViewTransition" in document).toBe(false);
    const onValueChange = vi.fn();
    still(<ThemeToggle transition="eclipse" value="light" onValueChange={onValueChange} />);
    await click(screen.getByRole("radio", { name: "Dark" }));
    expect(onValueChange).toHaveBeenCalledWith("dark");
  });

  it("runs the update inside a view transition when there is one, then animates the new page in", async () => {
    const animate = vi.fn();
    const root = document.documentElement as HTMLElement & { animate: typeof animate };
    const original = root.animate;
    root.animate = animate;
    let finish = () => {};
    const start = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.resolve(), finished: new Promise<void>((resolve) => (finish = resolve)) };
    });
    Object.defineProperty(document, "startViewTransition", { value: start, configurable: true });
    try {
      const onValueChange = vi.fn();
      // Full motion: with reduced motion the change is applied at once.
      render(<ThemeToggle transition="reveal" defaultValue="light" onValueChange={onValueChange} />);
      await click(screen.getByRole("radio", { name: "Dark" }));
      expect(start).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith("dark");
      expect(root.hasAttribute("data-kiln-theme-transition")).toBe(true);
      expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ pseudoElement: "::view-transition-new(root)" }));
      await act(async () => {
        finish();
      });
      expect(root.hasAttribute("data-kiln-theme-transition")).toBe(false);
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition;
      root.animate = original;
    }
  });
});

describe("Billing, theme and filter words come from labels", () => {
  it("Billing toggle price: the price's name and the earlier price, word order and all", async () => {
    const price = (amount: number) => (
      <MotionConfig reducedMotion="always">
        <BillingTogglePrice amount={amount} was={30} period="pro Monat" labels={{ pricePer: "Preis {period}", was: "{price} vorher" }} />
      </MotionConfig>
    );
    const { container, rerender } = render(price(24));
    expect(container.querySelector("del")?.textContent).toBe("$30 vorher");
    rerender(price(20));
    expect(await screen.findByText(/^Preis pro Monat/)).toBeTruthy();
    expect(container.textContent).not.toContain("Price");
  });

  it("Theme toggle: the group's name, and the button's name made from the dark label", () => {
    const { unmount } = still(<ThemeToggle lightLabel="Hell" darkLabel="Dunkel" labels={{ theme: "Design" }} />);
    expect(screen.getByRole("radiogroup", { name: "Design" })).toBeTruthy();
    unmount();
    still(<ThemeToggle variant="button" darkLabel="Dunkel" labels={{ darkMode: "{dark}-Modus" }} />);
    expect(screen.getByRole("button", { name: "Dunkel-Modus" })).toBeTruthy();
  });

  it("Filter chips: the All chip and the clear link's full name", async () => {
    still(<FilterChips options={[{ value: "open", label: "Offen" }]} defaultValue={["open"]} clearLabel="Löschen" labels={{ all: "Alle", clearName: "Filter {clear}" }} />);
    expect(screen.getByRole("button", { name: /^Alle/ })).toBeTruthy();
    const clear = screen.getByRole("button", { name: "Filter Löschen" });
    expect(clear.textContent).toBe("Löschen");
  });
});
