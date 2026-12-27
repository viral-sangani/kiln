// The inputs track: scrub input, mention input, shortcut recorder, signature pad, color picker and rich text editor.
// Each is driven from the keyboard the way a person would, checked for its value, and run through axe once opened.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ChipInput,
  ColorPicker,
  FileDropzone,
  RichTextEditor as Editor,
  MentionInput,
  MorphingSearch,
  RichTextEditor,
  ScrubInput,
  SearchInput,
  ShortcutRecorder,
  SignaturePad,
  type MentionInputValue,
  type SignaturePadValue,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;
const frame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
const last = <T,>(spy: { mock: { calls: T[][] } }) => spy.mock.calls.at(-1)?.[0];

describe("Scrub input", () => {
  it("steps from the keyboard, with Shift and Alt multipliers and Home and End", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(<ScrubInput label="W" aria-label="Width" defaultValue={240} min={0} max={1000} unit="px" onValueChange={onValueChange} />),
    );
    const field = screen.getByRole("spinbutton", { name: "Width" });
    const now = () => Number(field.getAttribute("aria-valuenow"));
    expect(now()).toBe(240);
    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(now()).toBe(241);
    // Coarse steps land on the coarse grid, as in design tools: 241 goes to 250, not 251.
    fireEvent.keyDown(field, { key: "ArrowUp", shiftKey: true });
    expect(now()).toBe(250);
    fireEvent.keyDown(field, { key: "ArrowDown", altKey: true });
    expect(now()).toBeCloseTo(249.9);
    fireEvent.keyDown(field, { key: "PageDown" });
    expect(now()).toBe(240);
    fireEvent.keyDown(field, { key: "Home" });
    expect(now()).toBe(0);
    fireEvent.keyDown(field, { key: "End" });
    expect(now()).toBe(1000);
    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(now()).toBe(1000);
    expect(last(onValueChange)).toBe(1000);
    expect(field.getAttribute("aria-valuemin")).toBe("0");
    expect(field.getAttribute("aria-valuemax")).toBe("1000");
    expect(await violations(container)).toEqual([]);
  });

  it("accepts a typed sum on Enter, shakes off text it cannot read and drops a draft on Escape", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ScrubInput label="W" aria-label="Width" defaultValue={240} unit="px" onValueChange={onValueChange} />));
    const field = screen.getByRole("spinbutton", { name: "Width" }) as HTMLInputElement;
    await act(async () => field.focus());
    fireEvent.change(field, { target: { value: "120 + 8" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field.getAttribute("aria-valuenow")).toBe("128");
    expect(field.value).toBe("128");
    expect(last(onValueChange)).toBe(128);

    // Text that is not a number or a sum flags the field and keeps the old value.
    fireEvent.change(field, { target: { value: "twelve" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.value).toBe("128");
    expect(await violations(container)).toEqual([]);

    fireEvent.change(field, { target: { value: "300" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(field.value).toBe("128");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("stays put when controlled until the owner takes the change", () => {
    const onValueChange = vi.fn();
    render(still(<ScrubInput label="W" aria-label="Width" value={240} onValueChange={onValueChange} />));
    const field = screen.getByRole("spinbutton", { name: "Width" });
    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(last(onValueChange)).toBe(241);
    expect(field.getAttribute("aria-valuenow")).toBe("240");
  });
});

const PEOPLE = [
  { id: "u1", name: "Maya Ortiz", role: "Design" },
  { id: "u2", name: "Marcus Lee", role: "Engineering" },
  { id: "u3", name: "Priya Nair", role: "Support" },
];
const CHANNELS = [
  { id: "c1", name: "launch", description: "Release coordination" },
  { id: "c2", name: "design-review" },
];

describe("Mention input", () => {
  it("opens suggestions at @, moves through them by keyboard and stores the mention", async () => {
    const onValueChange = vi.fn();
    render(still(<MentionInput label="Comment" people={PEOPLE} channels={CHANNELS} onValueChange={onValueChange} />));
    const box = screen.getByRole("combobox", { name: "Comment" }) as HTMLTextAreaElement;
    expect(box.getAttribute("aria-expanded")).toBe("false");
    await act(async () => {
      box.focus();
    });
    await act(async () => {
      fireEvent.change(box, { target: { value: "Ping @ma" } });
    });
    expect(box.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox", { name: "People" });
    const options = within(list).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([expect.stringContaining("Maya Ortiz"), expect.stringContaining("Marcus Lee")]);
    expect(box.getAttribute("aria-controls")).toBe(list.id);
    expect(box.getAttribute("aria-activedescendant")).toBe(options[0].id);
    expect(options[0].getAttribute("aria-selected")).toBe("true");
    expect(await violations(document.body)).toEqual([]);

    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box.getAttribute("aria-activedescendant")).toBe(options[1].id);
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box.getAttribute("aria-activedescendant")).toBe(options[0].id);
    fireEvent.keyDown(box, { key: "ArrowUp" });
    expect(box.getAttribute("aria-activedescendant")).toBe(options[1].id);
    fireEvent.keyDown(box, { key: "ArrowUp" });
    await act(async () => {
      fireEvent.keyDown(box, { key: "Enter" });
    });

    const value: MentionInputValue = last(onValueChange);
    expect(value).toEqual({
      text: "Ping @Maya Ortiz ",
      mentions: [{ kind: "person", id: "u1", label: "Maya Ortiz", start: 5, end: 16 }],
    });
    expect(box.value).toBe("Ping @Maya Ortiz ");
    expect(box.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("lists channels at # and closes on Escape", async () => {
    render(still(<MentionInput label="Comment" people={PEOPLE} channels={CHANNELS} />));
    const box = screen.getByRole("combobox", { name: "Comment" });
    await act(async () => {
      box.focus();
    });
    await act(async () => {
      fireEvent.change(box, { target: { value: "See #la" } });
    });
    const list = screen.getByRole("listbox", { name: "Channels" });
    expect(within(list).getAllByRole("option")[0].textContent).toContain("launch");
    await act(async () => {
      fireEvent.keyDown(box, { key: "Escape" });
    });
    expect(box.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("follows a controlled value", () => {
    function Controlled() {
      const [value, setValue] = useState<MentionInputValue>({
        text: "Thanks @Priya Nair",
        mentions: [{ kind: "person", id: "u3", label: "Priya Nair", start: 7, end: 18 }],
      });
      return (
        <>
          <MentionInput label="Comment" people={PEOPLE} value={value} onValueChange={setValue} />
          <output>{value.mentions.map((m) => m.id).join(",")}</output>
        </>
      );
    }
    render(still(<Controlled />));
    expect((screen.getByRole("combobox", { name: "Comment" }) as HTMLTextAreaElement).value).toBe("Thanks @Priya Nair");
    expect(document.querySelector("output")?.textContent).toBe("u3");
  });
});

describe("Shortcut recorder", () => {
  const bindings = [{ shortcut: "mod+shift+p", label: "Command palette" }];

  it("records a combination with Ctrl outside a Mac and shows it as keys", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ShortcutRecorder label="Open command menu" platform="other" onValueChange={onValueChange} />));
    const button = screen.getByRole("button", { name: /Open command menu/ });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      fireEvent.click(button);
    });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.keyDown(button, { key: "k", code: "KeyK", ctrlKey: true });
    });
    expect(onValueChange).toHaveBeenLastCalledWith("mod+k", expect.anything());
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.textContent).toContain("Ctrl");
    expect(screen.getByRole("status").textContent).toContain("Control K");
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear shortcut" }));
    });
    expect(last(onValueChange)).toBeNull();
  });

  it("cancels with Escape and keeps the old shortcut", async () => {
    const onValueChange = vi.fn();
    render(still(<ShortcutRecorder label="Toggle focus mode" platform="mac" defaultValue="mod+shift+f" onValueChange={onValueChange} />));
    const button = screen.getByRole("button", { name: /Toggle focus mode/ });
    expect(button.textContent).toContain("⌘");
    await act(async () => {
      fireEvent.click(button);
    });
    await act(async () => {
      fireEvent.keyDown(button, { key: "Escape", code: "Escape" });
    });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toContain("Recording canceled");
    expect(button.textContent).toContain("⌘");
  });

  it("asks for a modifier, refuses reserved combinations and asks before taking a used one", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(<ShortcutRecorder label="Open command menu" platform="other" bindings={bindings} onValueChange={onValueChange} />),
    );
    const button = screen.getByRole("button", { name: /Open command menu/ });
    await act(async () => {
      fireEvent.click(button);
    });
    await act(async () => {
      fireEvent.keyDown(button, { key: "k", code: "KeyK" });
    });
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toContain("Include Ctrl or Alt");
    expect(button.getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      fireEvent.keyDown(button, { key: "w", code: "KeyW", ctrlKey: true });
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toMatch(/reserved/);
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(button);
    });
    await act(async () => {
      fireEvent.keyDown(button, { key: "P", code: "KeyP", ctrlKey: true, shiftKey: true });
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Use anyway" }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith("mod+shift+p", { replaced: bindings[0] });
  });
});

/** Draws one stroke across the pad with a pointer. */
async function draw(pad: HTMLElement, from: number) {
  await act(async () => {
    fireEvent.pointerDown(pad, { pointerId: 1, pointerType: "pen", button: 0, buttons: 1, isPrimary: true, clientX: from, clientY: 120, pressure: 0.5 });
  });
  for (const step of [1, 2, 3, 4]) {
    await act(async () => {
      fireEvent.pointerMove(pad, { pointerId: 1, pointerType: "pen", buttons: 1, isPrimary: true, clientX: from + step * 30, clientY: 120 + (step % 2) * 20, pressure: 0.5 });
    });
  }
  await act(async () => {
    fireEvent.pointerUp(pad, { pointerId: 1, pointerType: "pen", button: 0, isPrimary: true, clientX: from + 150, clientY: 120 });
  });
}

describe("Signature pad", () => {
  it("draws, undoes, redoes and clears", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<SignaturePad label="Tenant signature" onValueChange={onValueChange} />));
    const pad = screen.getByRole("img", { name: /^Tenant signature: empty/ });
    await draw(pad, 40);
    await draw(pad, 260);
    const strokes = () => (last(onValueChange) as SignaturePadValue & { kind: "drawn" }).strokes.length;
    expect(strokes()).toBe(2);
    expect(pad.getAttribute("aria-label")).toMatch(/2 strokes/);
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    });
    expect(strokes()).toBe(1);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Redo" }));
    });
    expect(strokes()).toBe(2);
    await act(async () => {
      fireEvent.keyDown(pad, { key: "z", code: "KeyZ", ctrlKey: true, metaKey: true });
    });
    expect(strokes()).toBe(1);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear signature" }));
    });
    expect(strokes()).toBe(0);
    expect(pad.getAttribute("aria-label")).toMatch(/^Tenant signature: empty/);
  });

  it("offers a typed name as the accessible alternative", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<SignaturePad label="Tenant signature" onValueChange={onValueChange} />));
    const tab = screen.getByRole("tab", { name: "Type" });
    await act(async () => {
      fireEvent.click(tab);
    });
    expect(tab.getAttribute("aria-selected")).toBe("true");
    const name = screen.getByRole("textbox", { name: "Type your full name" });
    await act(async () => {
      fireEvent.change(name, { target: { value: "Jordan Avery" } });
    });
    expect(last(onValueChange)).toEqual({ kind: "typed", name: "Jordan Avery" });
    expect(await violations(container)).toEqual([]);
  });
});

describe("Color picker", () => {
  it("moves the area and the sliders from the keyboard", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ColorPicker label="Accent" inline defaultValue="#2F6BFF" onValueChange={onValueChange} />));
    const area = screen.getByRole("slider", { name: "Accent saturation and brightness" });
    const now = (el: HTMLElement) => Number(el.getAttribute("aria-valuenow"));
    const start = now(area);
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    expect(now(area)).toBe(start - 1);
    fireEvent.keyDown(area, { key: "ArrowLeft", shiftKey: true });
    expect(now(area)).toBe(start - 11);
    fireEvent.keyDown(area, { key: "Home" });
    expect(now(area)).toBe(0);
    fireEvent.keyDown(area, { key: "End" });
    expect(now(area)).toBe(100);
    fireEvent.keyDown(area, { key: "PageDown" });
    expect(area.getAttribute("aria-valuetext")).toMatch(/brightness 90%/);

    const hue = screen.getByRole("slider", { name: "Accent hue" });
    fireEvent.keyDown(hue, { key: "Home" });
    expect(now(hue)).toBe(0);
    fireEvent.keyDown(hue, { key: "ArrowRight" });
    expect(now(hue)).toBe(1);
    fireEvent.keyDown(hue, { key: "End" });
    expect(hue.getAttribute("aria-valuetext")).toBe("360 degrees");

    const opacity = screen.getByRole("slider", { name: "Accent opacity" });
    fireEvent.keyDown(opacity, { key: "ArrowDown", shiftKey: true });
    expect(now(opacity)).toBe(90);
    expect(last(onValueChange)).toMatch(/^#[0-9A-F]{8}$/);
    expect(await violations(container)).toEqual([]);
  });

  it("takes a typed colour on Enter and flags text it cannot read", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ColorPicker label="Accent" inline defaultValue="#2F6BFF" onValueChange={onValueChange} />));
    const input = screen.getByRole("textbox", { name: "Accent value" }) as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: "rgb(255 0 0)" } });
    });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    expect(last(onValueChange)).toBe("#FF0000");
    expect(input.value).toBe("#FF0000");

    await act(async () => {
      fireEvent.change(input, { target: { value: "not a colour" } });
    });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter a hex, RGB, HSL or OKLCH color")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.keyDown(input, { key: "Escape" });
    });
    expect(input.value).toBe("#FF0000");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("opens as an anchored panel, focuses the area and closes on Escape", async () => {
    render(still(<ColorPicker label="Label color" alpha={false} swatches={["#E5484D", "#30A46C"]} />));
    const trigger = screen.getByRole("button", { name: /Label color/ });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await act(async () => {
      fireEvent.click(trigger);
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByRole("dialog", { name: "Label color picker" });
    await frame();
    expect(document.activeElement).toBe(within(panel).getByRole("slider", { name: "Label color saturation and brightness" }));
    expect(within(panel).queryByRole("slider", { name: "Label color opacity" })).toBeNull();
    const swatch = within(panel).getByRole("button", { name: "#30A46C" });
    await act(async () => {
      fireEvent.click(swatch);
    });
    expect(swatch.getAttribute("aria-pressed")).toBe("true");
    expect(await violations(document.body)).toEqual([]);
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? panel, { key: "Escape" });
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // Focus goes back once the panel has unmounted, which can be a tick later on a busy machine.
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(trigger.textContent).toContain("#30A46C");
  });
});

/** Selects `text` inside the editor, as a drag would. */
function selectText(root: HTMLElement, text: string) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const at = node.textContent?.indexOf(text) ?? -1;
    if (at < 0) continue;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + text.length);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  throw new Error(`"${text}" is not in the editor`);
}

describe("Rich text editor", () => {
  it("toggles marks and blocks from the toolbar and from shortcuts", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(<RichTextEditor label="Release notes" defaultValue="<p>Ship the beta today</p><p>Then tell people</p>" onValueChange={onValueChange} />),
    );
    const editor = screen.getByRole("textbox", { name: "Release notes" });
    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    const bold = within(toolbar).getByRole("button", { name: "Bold" });
    expect(bold.getAttribute("aria-pressed")).toBe("false");
    expect(bold.getAttribute("aria-keyshortcuts")).toMatch(/B/);

    await act(async () => {
      editor.focus();
      selectText(editor, "the beta");
    });
    await act(async () => {
      fireEvent.mouseDown(bold);
      fireEvent.click(bold, { detail: 1 });
    });
    await frame();
    expect(editor.innerHTML).toContain("<strong>the beta</strong>");
    expect(last(onValueChange)).toContain("<strong>the beta</strong>");
    expect(bold.getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      editor.focus();
      selectText(editor, "today");
      fireEvent.keyDown(editor, { key: "i", code: "KeyI", ctrlKey: true, metaKey: true });
    });
    await frame();
    expect(editor.innerHTML).toContain("<em>today</em>");

    await act(async () => {
      selectText(editor, "Then");
    });
    await act(async () => {
      fireEvent.click(within(toolbar).getByRole("button", { name: "Heading 1" }), { detail: 1 });
    });
    await frame();
    expect(editor.innerHTML).toContain("<h1>Then tell people</h1>");
    expect(within(toolbar).getByRole("button", { name: "Heading 1" }).getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      selectText(editor, "Ship");
    });
    await act(async () => {
      fireEvent.click(within(toolbar).getByRole("button", { name: "Bulleted list" }), { detail: 1 });
    });
    expect(editor.innerHTML).toMatch(/<ul><li>Ship /);
    expect(await violations(container)).toEqual([]);
  });

  it("moves through the toolbar with arrow keys and returns to the text with Escape", async () => {
    render(still(<RichTextEditor label="Release notes" defaultMarkdown="Ship it" />));
    const editor = screen.getByRole("textbox", { name: "Release notes" });
    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    const buttons = within(toolbar).getAllByRole("button");
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);

    await act(async () => {
      editor.focus();
      fireEvent.keyDown(editor, { key: "F10", code: "F10", altKey: true });
    });
    expect(document.activeElement).toBe(buttons[0]);
    await act(async () => {
      fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
    });
    expect(document.activeElement).toBe(buttons[1]);
    await act(async () => {
      fireEvent.keyDown(buttons[1], { key: "End" });
    });
    expect(document.activeElement).toBe(buttons.at(-1));
    await act(async () => {
      fireEvent.keyDown(buttons.at(-1)!, { key: "ArrowRight" });
    });
    expect(document.activeElement).toBe(buttons[0]);
    await act(async () => {
      fireEvent.keyDown(buttons[0], { key: "ArrowLeft" });
    });
    expect(document.activeElement).toBe(buttons.at(-1));
    expect(buttons.at(-1)!.tabIndex).toBe(0);
    await act(async () => {
      fireEvent.keyDown(buttons.at(-1)!, { key: "Escape" });
    });
    expect(document.activeElement).toBe(editor);
  });
});

describe("Chip input", () => {
  const PEOPLE = [
    { value: "javi@spokeandchain.example", label: "Javier Ortega" },
    { value: "jana@spokeandchain.example", label: "Jana Novak" },
  ];

  it("adds what was typed on Enter, and a suggestion only once the arrow keys pick it", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ChipInput label="Mechanics" validate={null} suggestions={PEOPLE} onValueChange={onValueChange} />));
    const field = screen.getByRole("combobox", { name: "Mechanics" });
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "ja" } });
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(field.getAttribute("aria-activedescendant")).toBeNull();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(last(onValueChange)).toEqual(["ja"]);
    fireEvent.change(field, { target: { value: "ja" } });
    fireEvent.keyDown(field, { key: "ArrowDown" });
    fireEvent.keyDown(field, { key: "ArrowDown" });
    expect(field.getAttribute("aria-activedescendant")).toBeTruthy();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(last(onValueChange)).toEqual(["ja", "jana@spokeandchain.example"]);
    expect(await violations(container)).toEqual([]);
  });
});

describe("File dropzone", () => {
  const PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";
  const EARLIER = [
    { id: "frame", name: "Cracked dropout.jpg", size: 412_000, type: "image/jpeg", preview: PHOTO, status: "uploaded" as const, progress: 100 },
    { id: "invoice", name: "Purchase receipt.pdf", size: 88_000, type: "application/pdf" },
  ];

  it("opens an image row's preview in a dialog", async () => {
    render(still(<FileDropzone defaultValue={EARLIER} />));
    fireEvent.click(screen.getByRole("button", { name: "Preview Cracked dropout.jpg" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Cracked dropout.jpg" })).toBeTruthy());
    expect(await violations(document.body)).toEqual([]);
  });

  it("says when the list is full and takes no more until a row goes", async () => {
    render(still(<FileDropzone defaultValue={EARLIER} maxFiles={2} />));
    const zone = screen.getByRole("button", { name: "File limit reached" });
    expect(zone).toHaveProperty("disabled", true);
    expect(screen.getByText("2 of 2 files added")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove Purchase receipt.pdf" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Add files" })).toHaveProperty("disabled", false));
  });

  it("is required until a file is listed, goes back on a form reset, and takes its words from labels", () => {
    render(
      still(
        <form aria-label="Warranty claim">
          <FileDropzone name="photos" required labels={{ title: "Fotos hinzufügen" }} />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(screen.getByRole("button", { name: "Fotos hinzufügen" })).toBeTruthy();
    expect(form.checkValidity()).toBe(false);
    const picker = form.querySelector<HTMLInputElement>("input[type=file]:not([name])")!;
    fireEvent.change(picker, { target: { files: [new File(["x"], "crank.jpg", { type: "image/jpeg" })] } });
    expect(screen.getByText("crank.jpg")).toBeTruthy();
    expect(form.checkValidity()).toBe(true);
    expect(form.querySelector("input[type=file][name=photos]")).toBeTruthy();
    act(() => form.reset());
    expect(form.checkValidity()).toBe(false);
  });
});

describe("Rich text editor in a form", () => {
  it("posts its HTML under its name, is required while empty, and goes back on a form reset", () => {
    render(
      still(
        <form aria-label="Job card">
          <Editor label="Work done" name="notes" required defaultValue="<p>Trued the rear wheel</p>" />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    const data = () => new FormData(form).get("notes");
    expect(data()).toBe("<p>Trued the rear wheel</p>");
    expect(form.checkValidity()).toBe(true);
    const editor = screen.getByRole("textbox", { name: "Work done" });
    act(() => {
      editor.innerHTML = "<p><br></p>";
      fireEvent.input(editor);
    });
    expect(form.checkValidity()).toBe(false);
    act(() => form.reset());
    expect(data()).toBe("<p>Trued the rear wheel</p>");
  });
});

/* Every word a text entry component writes itself can be replaced through `labels`. -------------------------------- */

describe("text entry words", () => {
  const said = (text: string | RegExp) => expect(screen.getAllByText(text).length).toBeGreaterThan(0);

  it("MentionInput lists, counts and finds nothing in its labels, and counts members in its locale", async () => {
    const labels = {
      people: "Personnes",
      channels: "Canaux",
      peopleFound: (n: number) => `${n} personnes trouvées.`,
      channelsFound: (n: number) => `${n} canaux trouvés.`,
      noMatches: "Aucun résultat",
      noPeople: "Personne ne correspond à « {query} »",
    };
    render(still(<MentionInput label="Commentaire" people={PEOPLE} channels={[{ id: "c1", name: "lancement", members: 1284 }]} labels={labels} locale="ar-EG" />));
    const box = screen.getByRole("combobox", { name: "Commentaire" });
    await act(async () => box.focus());
    await act(async () => void fireEvent.change(box, { target: { value: "@ma" } }));
    expect(screen.getByRole("listbox", { name: "Personnes" })).toBeTruthy();
    said("2 personnes trouvées.");
    await act(async () => void fireEvent.change(box, { target: { value: "@zz" } }));
    said("Personne ne correspond à « zz »");
    said("Aucun résultat");
    await act(async () => void fireEvent.change(box, { target: { value: "#la" } }));
    expect(screen.getByRole("listbox", { name: "Canaux" })).toBeTruthy();
    said("١٢٨٤");
  });

  it("MorphingSearch names its lists and its wait in labels", async () => {
    const labels = { results: "Résultats", recentSearches: "Recherches récentes", searching: "Recherche…" };
    const { unmount } = render(still(<MorphingSearch label="Aller à" results={[{ id: "a", title: "Factures" }]} loading labels={labels} />));
    await act(async () => void fireEvent.focus(screen.getByRole("combobox", { name: "Aller à" })));
    expect(screen.getByRole("listbox", { name: "Résultats" })).toBeTruthy();
    said("Recherche…");
    unmount();
    render(still(<MorphingSearch label="Filtrer" defaultRecents={["factures"]} labels={labels} />));
    await act(async () => void fireEvent.focus(screen.getByRole("combobox", { name: "Filtrer" })));
    expect(screen.getByRole("listbox", { name: "Recherches récentes" })).toBeTruthy();
  });

  it("SearchInput's shortcut key and ScrubInput's unit come from labels", () => {
    render(
      still(
        <>
          <SearchInput aria-label="Suchen" labels={{ keyControl: "Strg" }} />
          <ScrubInput label="W" aria-label="Largeur" defaultValue={50} units={["px", "%"]} defaultUnit="%" labels={{ changeUnit: "Unité : {unit}. Changer", valueWithUnit: "{value} {unit}", percent: "pour cent" }} />
        </>,
      ),
    );
    said("Strg");
    expect(screen.getByRole("button", { name: "Unité : %. Changer" })).toBeTruthy();
    expect(screen.getByRole("spinbutton", { name: "Largeur" }).getAttribute("aria-valuetext")).toBe("50 pour cent");
  });

  it("ShortcutRecorder records, refuses and asks in its labels, with its own key names", async () => {
    const labels = {
      capControl: "Strg",
      control: "Steuerung",
      pressKeys: "Tasten drücken",
      recording: "Aufnahme",
      recordingStarted: "Aufnahme läuft.",
      recordingHint: "Esc bricht ab",
      includeModifier: "Strg oder Alt dazunehmen",
      reserved: "{shortcut} gehört zu {name}.",
      alreadyUsed: "Schon belegt: {name}",
      usedBy: "{shortcut} gehört zu {name}. Trotzdem?",
      useAnyway: "Trotzdem",
      cancel: "Abbrechen",
      keptPrevious: "Alte Belegung behalten",
      shortcutSet: "Kürzel: {shortcut}",
      clear: "Kürzel löschen",
      resetTo: "Zurück zu {shortcut}",
      none: "keinem",
    };
    render(still(<ShortcutRecorder label="Befehle" platform="other" bindings={[{ shortcut: "mod+shift+p", label: "Palette" }]} labels={labels} />));
    const button = screen.getByRole("button", { name: /Befehle/ });
    await act(async () => void fireEvent.click(button));
    said("Tasten drücken");
    said("Aufnahme");
    said("Esc bricht ab");
    expect(screen.getByRole("status").textContent).toBe("Aufnahme läuft.");
    await act(async () => void fireEvent.keyDown(button, { key: "k", code: "KeyK" }));
    said("Strg oder Alt dazunehmen");
    await act(async () => void fireEvent.keyDown(button, { key: "w", code: "KeyW", ctrlKey: true }));
    expect(screen.getByRole("status").textContent).toBe("Steuerung W gehört zu Close tab.");
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toBe("Strg+W gehört zu Close tab.");
    await act(async () => void fireEvent.click(button));
    await act(async () => void fireEvent.keyDown(button, { key: "P", code: "KeyP", ctrlKey: true, shiftKey: true }));
    said("Palette");
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toContain("Schon belegt: Palette");
    expect(screen.getByRole("status").textContent).toBe("Steuerung Shift P gehört zu Palette. Trotzdem?");
    expect(screen.getByRole("button", { name: "Trotzdem" })).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Abbrechen" })));
    expect(screen.getByRole("status").textContent).toBe("Alte Belegung behalten");
    await act(async () => void fireEvent.click(button));
    await act(async () => void fireEvent.keyDown(button, { key: "k", code: "KeyK", ctrlKey: true }));
    expect(screen.getByRole("status").textContent).toBe("Kürzel: Steuerung K");
    expect(button.textContent).toContain("Strg");
    expect(screen.getByRole("button", { name: "Kürzel löschen" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zurück zu keinem" })).toBeTruthy();
  });

  it("SignaturePad names its surface, buttons and tabs and announces in its labels", async () => {
    const labels = {
      pad: ({ label, strokes }: { label: string; strokes: number }) => `${label} : ${strokes} trait(s)`,
      drawHint: "Dessinez avec la souris.",
      undo: "Annuler",
      redo: "Rétablir",
      clear: "Effacer",
      howToSign: "Signer : {label}",
      draw: "Dessiner",
      type: "Saisir",
      strokeAdded: (n: number) => `Trait ajouté, ${n} en tout.`,
      typePrompt: "Saisissez votre nom",
    };
    render(still(<SignaturePad label="Signature du locataire" labels={labels} />));
    const pad = screen.getByRole("img", { name: "Signature du locataire : 0 trait(s)" });
    said("Dessinez avec la souris.");
    expect(screen.getByRole("button", { name: "Annuler" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Rétablir" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Effacer" })).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Signer : Signature du locataire" })).toBeTruthy();
    await draw(pad, 40);
    said("Trait ajouté, 1 en tout.");
    expect(pad.getAttribute("aria-label")).toBe("Signature du locataire : 1 trait(s)");
    await act(async () => void fireEvent.click(screen.getByRole("tab", { name: "Saisir" })));
    said("Saisissez votre nom");
    expect(screen.getByRole("tab", { name: "Dessiner" })).toBeTruthy();
  });

  it("RichTextEditor's toolbar, link form and announcements come from labels", async () => {
    const labels = {
      formatting: "Mise en forme",
      bold: "Gras",
      link: "Lien",
      blockquote: "Citation",
      toolOn: "{tool} activée",
      selectToLink: "Sélectionnez du texte",
      backToFormatting: "Retour",
      linkPlaceholder: "Collez un lien",
      linkAddress: "Adresse du lien",
      applyLink: "Appliquer",
      linkAdded: "Lien ajouté",
      editor: "Éditeur",
    };
    render(still(<RichTextEditor defaultValue="<p>Ship the beta today</p>" labels={labels} />));
    const editor = screen.getByRole("textbox", { name: "Éditeur" });
    const toolbar = screen.getByRole("toolbar", { name: "Mise en forme" });
    expect(within(toolbar).getByRole("button", { name: "Gras" })).toBeTruthy();
    await act(async () => {
      editor.focus();
      selectText(editor, "beta");
    });
    await act(async () => void fireEvent.click(within(toolbar).getByRole("button", { name: "Citation" }), { detail: 1 }));
    said("Citation activée");
    await act(async () => {
      editor.focus();
      const range = document.createRange();
      range.setStart(editor.querySelector("blockquote, p")!.firstChild!, 0);
      range.collapse(true);
      window.getSelection()!.removeAllRanges();
      window.getSelection()!.addRange(range);
    });
    await act(async () => void fireEvent.click(within(toolbar).getByRole("button", { name: "Lien" }), { detail: 1 }));
    said("Sélectionnez du texte");
    await act(async () => {
      editor.focus();
      selectText(editor, "today");
    });
    await act(async () => void fireEvent.click(within(toolbar).getByRole("button", { name: "Lien" }), { detail: 1 }));
    expect(screen.getByRole("button", { name: "Retour" })).toBeTruthy();
    const address = screen.getByRole("textbox", { name: "Adresse du lien" });
    expect(address.getAttribute("placeholder")).toBe("Collez un lien");
    await act(async () => void fireEvent.change(address, { target: { value: "https://example.com" } }));
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Appliquer" })));
    said("Lien ajouté");
  });
});

describe("Color picker's own words come from labels", () => {
  it("names the square, sliders, fields and swatches, and says when a colour can't be read", async () => {
    const labels = {
      area: "{label}: Sättigung und Helligkeit",
      areaRole: "2D-Regler",
      areaValue: "Sättigung {saturation} %, Helligkeit {brightness} %",
      hue: "{label}: Farbton",
      hueValue: "{degrees} Grad",
      opacity: "{label}: Deckkraft",
      opacityValue: "{percent} %",
      format: "Format: {format}. Wechseln",
      formatRgb: "RGB-Werte",
      value: "{label}: Wert",
      red: "{label}: Rot",
      redShort: "Ro",
      invalid: "Diese Farbe lässt sich nicht lesen",
      swatches: "Vorlagen",
    };
    render(still(<ColorPicker label="Akzent" inline defaultValue="#2F6BFF" swatches={["#E5484D"]} labels={labels} />));
    const area = screen.getByRole("slider", { name: "Akzent: Sättigung und Helligkeit" });
    expect(area.getAttribute("aria-roledescription")).toBe("2D-Regler");
    expect(area.getAttribute("aria-valuetext")).toMatch(/^Sättigung \d+ %, Helligkeit \d+ %$/);
    expect(screen.getByRole("slider", { name: "Akzent: Farbton" }).getAttribute("aria-valuetext")).toMatch(/^\d+ Grad$/);
    expect(screen.getByRole("slider", { name: "Akzent: Deckkraft" }).getAttribute("aria-valuetext")).toBe("100 %");
    expect(screen.getByRole("group", { name: "Vorlagen" })).toBeTruthy();

    const field = screen.getByRole("textbox", { name: "Akzent: Wert" });
    fireEvent.change(field, { target: { value: "nope" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(screen.getByText("Diese Farbe lässt sich nicht lesen")).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Format: Hex. Wechseln" }));
    });
    expect(screen.getByRole("button", { name: "Format: RGB-Werte. Wechseln" }).textContent).toBe("RGB-Werte");
    expect(screen.getByRole("textbox", { name: "Akzent: Rot" })).toBeTruthy();
    expect(screen.getByText("Ro")).toBeTruthy();
  });
});
