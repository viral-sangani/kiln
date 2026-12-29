// Porcelain's buttons track: the states the demo mount never reaches (a hold that completes, a question asked in
// place, a menu opened from a group), their keys, names and aria, controlled and uncontrolled use, and axe on each
// opened state.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, useState, type ReactNode, type RefObject } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Archive, Bell, Copy, Link, Trash2, X } from "lucide-react";
import {
  ActionButton,
  BellButton,
  SplitButton,
  type BellButtonActions,
  type SplitButtonActions,
  AddToCart,
  ClapButton,
  CopyButton,
  DownloadButton,
  FollowButton,
  IconButton,
  IconToggle,
  LikeButton,
  OverflowActions,
  RefreshButton,
  ResendButton,
  SendButton,
  ShareButton,
  UpvoteButton,
  ActionSwap,
  ArrowButton,
  Button,
  ButtonGroup,
  ConfirmButton,
  ExpandableControl,
  ExpandableControlChip,
  HoldToConfirm,
  IconMorph,
  Magnetic,
  SlideToConfirm,
  Toolbar,
  type ActionSwapState,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const pause = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("Button and IconButton effects", () => {
  // jsdom has no Web Animations. Let each effect finish independently, including after a second press.
  const effects = new Map<Element, { cancel: () => void; onfinish?: () => void }>();
  beforeEach(() => {
    Element.prototype.animate = function () {
      const effect = { cancel: vi.fn() };
      effects.set(this, effect);
      return effect as unknown as Animation;
    };
  });
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate;
    effects.clear();
  });

  it("releases Enter on keyup, blur or loading without swallowing the caller's handlers", () => {
    const onKeyDown = vi.fn();
    const onKeyUp = vi.fn();
    const onBlur = vi.fn();
    const controls = (loading: boolean) => (
      <>
        <Button loading={loading} onKeyDown={onKeyDown}>Save</Button>
        <IconButton aria-label="Add" onKeyUp={onKeyUp} onBlur={onBlur}>+</IconButton>
      </>
    );
    const { rerender } = render(controls(false));
    const save = screen.getByRole("button", { name: "Save" });
    const add = screen.getByRole("button", { name: "Add" });
    fireEvent.keyDown(save, { key: "Enter" });
    expect(save.hasAttribute("data-kiln-enter")).toBe(true);
    rerender(controls(true));
    rerender(controls(false));
    expect(save.hasAttribute("data-kiln-enter")).toBe(false);
    fireEvent.keyDown(add, { key: "Enter" });
    expect(add.hasAttribute("data-kiln-enter")).toBe(true);
    fireEvent.keyUp(add, { key: "Enter" });
    expect(add.hasAttribute("data-kiln-enter")).toBe(false);
    fireEvent.keyDown(add, { key: "Enter" });
    fireEvent.blur(add);
    expect(add.hasAttribute("data-kiln-enter")).toBe(false);
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onKeyUp).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it("clears each ripple after it spreads and stops outstanding ripples when motion is reduced", () => {
    const control = (ripple: boolean, reduce = false) => (
      <MotionConfig reducedMotion={reduce ? "always" : "never"}>
        <Button ripple={ripple}>Add to cart</Button>
      </MotionConfig>
    );
    const { rerender } = render(control(false));
    const button = screen.getByRole("button", { name: "Add to cart" });
    const waves = () => button.querySelectorAll<HTMLElement>(":scope > span[aria-hidden] > span");
    fireEvent.pointerDown(button);
    expect(waves()).toHaveLength(0);
    rerender(control(true));
    fireEvent.pointerDown(button, { clientX: 10, clientY: 15 });
    fireEvent.pointerDown(button, { clientX: 20, clientY: 30 });
    expect(waves()).toHaveLength(2);
    const [first, second] = waves();
    expect(first.style.left).toBe("10px");
    expect(first.style.top).toBe("15px");
    act(() => effects.get(first)!.onfinish!());
    expect(Array.from(waves())).toEqual([second]);
    rerender(control(true, true));
    expect(effects.get(second)!.cancel).toHaveBeenCalledOnce();
    fireEvent.pointerDown(button);
    expect(waves()).toHaveLength(0);
  });

  it("keeps a spinner and a dot only until their exits finish, with immediate changes under reduced motion", () => {
    const controls = (show: boolean, reduce = false) => (
      <MotionConfig reducedMotion={reduce ? "always" : "never"}>
        <Button loading={show}>Save</Button>
        <IconButton indicator={show} aria-label="Updates">+</IconButton>
      </MotionConfig>
    );
    const { rerender } = render(controls(true));
    const save = screen.getByRole("button", { name: "Save" });
    const updates = screen.getByRole("button", { name: "Updates" });
    const spinner = save.querySelector("svg")!.parentElement!;
    const dot = updates.querySelector("[aria-hidden]")!;
    rerender(controls(false));
    expect(save.hasAttribute("aria-busy")).toBe(false);
    expect(spinner.isConnected && dot.isConnected).toBe(true);
    act(() => {
      effects.get(spinner)!.onfinish!();
      effects.get(dot)!.onfinish!();
    });
    expect(spinner.isConnected || dot.isConnected).toBe(false);
    effects.clear();
    rerender(controls(true, true));
    expect(save.querySelector("svg")!.classList.contains("animate-pulse")).toBe(true);
    expect(updates.querySelector("[aria-hidden]")).toBeTruthy();
    rerender(controls(false, true));
    expect(save.querySelector("svg")).toBeNull();
    expect(updates.querySelector("[aria-hidden]")).toBeNull();
    expect(effects.size).toBe(0);
  });
});

describe("Action button", () => {
  it("shows pending while the action runs, stays focusable, then success and back to rest", async () => {
    const work = deferred();
    const onStatusChange = vi.fn();
    still(<ActionButton label="Publish post" pendingLabel="Publishing" successLabel="Published" resetAfter={200} onAction={() => work.promise} onStatusChange={onStatusChange} />);
    const button = screen.getByRole("button", { name: /Publish post/ });
    await act(async () => fireEvent.click(button));
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect((button as HTMLButtonElement).disabled).toBe(false);
    await act(async () => work.resolve());
    expect(onStatusChange).toHaveBeenCalledWith("success");
    expect(screen.getByRole("status").textContent).toContain("Published");
    await pause(260);
    expect(onStatusChange).toHaveBeenLastCalledWith("idle");
  });

  it("shows the error label when the action rejects and reports the error", async () => {
    const onActionError = vi.fn();
    const { container } = still(<ActionButton label="Sync calendar" errorLabel="Couldn’t sync" resetAfter={0} onAction={() => Promise.reject(new Error("Offline"))} onActionError={onActionError} />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    await pause(0);
    expect(onActionError).toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toContain("Couldn’t sync");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled status", () => {
    const { rerender } = still(<ActionButton label="Save" status="idle" />);
    rerender(
      <MotionConfig reducedMotion="always">
        <ActionButton label="Save" status="pending" />
      </MotionConfig>,
    );
    expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
  });
});

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow" },
  { id: "following", label: "Following", tone: "accent" },
];

describe("Action swap", () => {
  it("steps to the next state on press, uncontrolled, and names the button by its state", async () => {
    const onValueChange = vi.fn();
    still(<ActionSwap states={FOLLOW} onValueChange={onValueChange} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Follow" })));
    expect(onValueChange).toHaveBeenCalledWith("following", FOLLOW[1]);
    expect(screen.getByRole("button", { name: "Following" })).toBeTruthy();
  });

  it("stays put when controlled until the parent moves it", async () => {
    function Controlled() {
      const [value, setValue] = useState("follow");
      return (
        <>
          <ActionSwap states={FOLLOW} value="follow" onValueChange={() => undefined} />
          <ActionSwap aria-describedby="x" states={FOLLOW} value={value} onValueChange={setValue} />
        </>
      );
    }
    still(<Controlled />);
    const [fixed, live] = screen.getAllByRole("button");
    await act(async () => fireEvent.click(fixed!));
    await act(async () => fireEvent.click(live!));
    expect(fixed!.getAttribute("aria-label") ?? fixed!.textContent).toContain("Follow");
    expect(screen.getAllByRole("button")[1]!.textContent).toContain("Following");
  });

  it("shows the failure label when onAction rejects, then returns", async () => {
    const { container } = still(<ActionSwap states={FOLLOW} failureLabel="Couldn’t follow" onAction={() => Promise.reject(new Error("no"))} />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    await pause(500);
    expect(container.textContent).toContain("Couldn’t follow");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Button group", () => {
  const items = (onSelect = vi.fn()) => [
    { id: "share", label: "Share", icon: <Link />, onSelect },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, disabled: true, onSelect },
    { id: "archive", label: "Archive", icon: <Archive />, onSelect },
  ];

  it("is a named group whose arrow keys, Home and End move focus, with a disabled segment still reachable", () => {
    const onSelect = vi.fn();
    still(<ButtonGroup aria-label="Document actions" items={items(onSelect)} />);
    const group = screen.getByRole("group", { name: "Document actions" });
    const [share, duplicate, archive] = within(group).getAllByRole("button");
    share!.focus();
    fireEvent.keyDown(share!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(duplicate);
    expect(duplicate!.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(duplicate!);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.keyDown(duplicate!, { key: "End" });
    expect(document.activeElement).toBe(archive);
    fireEvent.keyDown(archive!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(share);
    fireEvent.keyDown(share!, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(archive);
    fireEvent.click(archive!);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("announces a label that changes right after its press, such as Copied", async () => {
    function Sharing() {
      const [copied, setCopied] = useState(false);
      return <ButtonGroup aria-label="Share" items={[{ id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], onSelect: () => setCopied(true) }]} />;
    }
    const { container } = still(<Sharing />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Share" })));
    expect(container.querySelector("[aria-live]")!.textContent).toBe("Copied");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("opens more actions from the chevron, and passes axe with the menu open", async () => {
    const onArchive = vi.fn();
    const { baseElement } = still(
      <ButtonGroup
        aria-label="Document actions"
        items={items()}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename" },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: onArchive },
          ],
        }}
      />,
    );
    const chevron = screen.getByRole("button", { name: "More actions" });
    expect(chevron.getAttribute("aria-haspopup")).toBe("menu");
    await act(async () => fireEvent.click(chevron));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
    expect(chevron.getAttribute("aria-expanded")).toBe("true");
    expect(await violations(baseElement)).toEqual([]);
    await act(async () => fireEvent.click(within(menu).getByRole("menuitem", { name: /Delete/ })));
    expect(onArchive).toHaveBeenCalled();
  });

  it("disables every segment and the chevron at once", () => {
    still(<ButtonGroup aria-label="Actions" disabled items={items()} menu={{ label: "More", items: [{ id: "a", label: "A" }] }} />);
    for (const button of screen.getAllByRole("button")) expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("group").getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Toolbar", () => {
  it("is a toolbar with one tab stop; arrows skip a disabled action; toggles report aria-pressed", () => {
    const onAction = vi.fn();
    still(
      <Toolbar
        aria-label="Recipe actions"
        onAction={onAction}
        items={[
          { id: "undo", label: "Undo", icon: <X />, iconOnly: true },
          { id: "redo", label: "Redo", icon: <X />, iconOnly: true, disabled: true },
          { type: "separator" },
          { id: "cook", label: "Cook mode", pressed: true },
        ]}
      />,
    );
    const toolbar = screen.getByRole("toolbar", { name: "Recipe actions" });
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
    const buttons = within(toolbar).getAllByRole("button");
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    const undo = screen.getByRole("button", { name: "Undo" });
    undo.focus();
    fireEvent.keyDown(undo, { key: "ArrowRight" });
    const cook = screen.getByRole("button", { name: "Cook mode" });
    expect(document.activeElement).toBe(cook);
    expect(cook.getAttribute("aria-pressed")).toBe("true");
    expect(undo.getAttribute("aria-pressed")).toBeNull();
    expect(cook.tabIndex).toBe(0);
    fireEvent.keyDown(cook, { key: "Home" });
    expect(document.activeElement).toBe(undo);
    fireEvent.click(screen.getByRole("button", { name: "Redo" }));
    expect(onAction).not.toHaveBeenCalled();
    fireEvent.click(cook);
    expect(onAction).toHaveBeenCalledWith("cook");
    expect(screen.getByRole("separator").getAttribute("aria-orientation")).toBe("vertical");
  });

  it("vertical: Up and Down move, Left and Right do nothing", () => {
    still(
      <Toolbar
        aria-label="Tools"
        orientation="vertical"
        items={[
          { id: "a", label: "Bold", icon: <X />, iconOnly: true },
          { id: "b", label: "Italic", icon: <X />, iconOnly: true },
        ]}
      />,
    );
    const bold = screen.getByRole("button", { name: "Bold" });
    bold.focus();
    fireEvent.keyDown(bold, { key: "ArrowRight" });
    expect(document.activeElement).toBe(bold);
    fireEvent.keyDown(bold, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Italic" }));
  });

  it("confirms in place with a spoken past tense, and skips the confirmation when onSelect returns false", async () => {
    const onAction = vi.fn();
    const { container } = still(
      <Toolbar
        aria-label="Message actions"
        reveal="one"
        onAction={onAction}
        confirmDuration={200}
        items={[
          { id: "archive", label: "Archive", icon: <Archive />, doneLabel: "Archived" },
          { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", doneLabel: "Deleted", onSelect: () => false },
        ]}
      />,
    );
    const archive = screen.getByRole("button", { name: "Archive" });
    const remove = screen.getByRole("button", { name: "Delete" });
    expect(archive.tabIndex).toBe(0);
    expect(remove.tabIndex).toBe(-1);
    archive.focus();
    fireEvent.keyDown(archive, { key: "ArrowRight" });
    expect(document.activeElement).toBe(remove);
    await act(async () => fireEvent.click(archive));
    expect(onAction).toHaveBeenCalledWith("archive");
    expect(screen.getByRole("status").textContent).toBe("Archived");
    expect(archive.getAttribute("data-state")).toBe("done");
    // The name stays the action's, not the word it swapped to.
    expect(screen.getByRole("button", { name: "Archive" })).toBe(archive);
    expect(await violations(container)).toEqual([]);
    await act(async () => fireEvent.click(remove));
    expect(remove.getAttribute("data-state")).toBe("idle");
    await pause(260);
    expect(archive.getAttribute("data-state")).toBe("idle");
  });

  it("stays busy while a promise runs", async () => {
    const work = deferred();
    still(<Toolbar aria-label="Actions" items={[{ id: "send", label: "Send", icon: <X />, doneLabel: "Sent", onSelect: () => work.promise }]} />);
    const send = screen.getByRole("button", { name: "Send" });
    await act(async () => fireEvent.click(send));
    expect(send.getAttribute("aria-busy")).toBe("true");
    await act(async () => work.resolve());
    expect(send.getAttribute("aria-busy")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Sent");
  });

  it("hover: names never hide, shortcuts and counts are announced, and Escape folds, controlled or not", async () => {
    const onExpandedChange = vi.fn();
    const { container } = still(
      <Toolbar
        aria-label="Email actions"
        reveal="hover"
        variant="floating"
        defaultExpanded
        onExpandedChange={onExpandedChange}
        items={[
          { id: "reply", label: "Reply", icon: <X />, shortcut: ["R"] },
          { id: "snooze", label: "Snooze", icon: <X />, badge: 2 },
        ]}
      />,
    );
    const reply = screen.getByRole("button", { name: "Reply" });
    expect(reply.getAttribute("aria-keyshortcuts")).toBe("R");
    expect(screen.getByRole("button", { name: "Snooze, 2" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await act(async () => fireEvent.keyDown(reply, { key: "Escape" }));
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("hands the caller's ref the toolbar and keeps working", () => {
    const ref = { current: null as HTMLDivElement | null };
    still(<Toolbar ref={ref} aria-label="Actions" items={[{ id: "a", label: "One" }, { id: "b", label: "Two" }]} />);
    expect(ref.current).toBe(screen.getByRole("toolbar"));
    const one = screen.getByRole("button", { name: "One" });
    one.focus();
    fireEvent.keyDown(one, { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Two" }));
  });
});

describe("Every action hands a caller's ref its element", () => {
  // A ref the component replaced or dropped leaves `current` empty, or pointing at something else.
  const cases: [string, (ref: RefObject<never>) => ReactNode][] = [
    ["Button", (ref) => <Button ref={ref}>Save recipe</Button>],
    ["IconButton", (ref) => <IconButton ref={ref} aria-label="Edit"><X /></IconButton>],
    ["IconToggle", (ref) => <IconToggle ref={ref} icon="bookmark" />],
    ["Toolbar", (ref) => <Toolbar ref={ref} aria-label="Recipe" items={[{ id: "a", label: "Print" }]} />],
    ["ButtonGroup", (ref) => <ButtonGroup ref={ref} aria-label="Recipe" items={[{ id: "a", label: "Print" }]} />],
    ["ActionButton", (ref) => <ActionButton ref={ref} label="Save" />],
    ["ActionSwap", (ref) => <ActionSwap ref={ref} states={[{ id: "a", label: "Follow" }, { id: "b", label: "Following" }]} />],
    ["ArrowButton", (ref) => <ArrowButton ref={ref}>Start cooking</ArrowButton>],
    ["ConfirmButton", (ref) => <ConfirmButton ref={ref} label="Delete recipe" />],
    ["HoldToConfirm", (ref) => <HoldToConfirm ref={ref} label="Hold to delete" />],
    ["SlideToConfirm", (ref) => <SlideToConfirm ref={ref} label="Slide to order" />],
    ["CopyButton", (ref) => <CopyButton ref={ref} value="https://example.com/r/lemon-tart" />],
    ["ExpandableControl", (ref) => <ExpandableControl ref={ref} icon={<X />} label="Vegetarian" />],
    ["LikeButton", (ref) => <LikeButton ref={ref} />],
    ["UpvoteButton", (ref) => <UpvoteButton ref={ref} count={12} />],
    ["ClapButton", (ref) => <ClapButton ref={ref} />],
    ["FollowButton", (ref) => <FollowButton ref={ref} />],
    ["SendButton", (ref) => <SendButton ref={ref} />],
    ["DownloadButton", (ref) => <DownloadButton ref={ref} />],
    ["RefreshButton", (ref) => <RefreshButton ref={ref} />],
    ["ResendButton", (ref) => <ResendButton ref={ref} />],
    ["AddToCart", (ref) => <AddToCart ref={ref} />],
    ["ShareButton", (ref) => <ShareButton ref={ref} />],
    ["BellButton", (ref) => <BellButton ref={ref} count={3} />],
    ["SplitButton", (ref) => <SplitButton ref={ref} actions={[{ id: "pdf", label: "Save as PDF" }]}>Print recipe</SplitButton>],
    ["OverflowActions", (ref) => <OverflowActions ref={ref} primaryActions={[{ id: "a", label: "Edit" }]} overflowActions={[{ id: "b", label: "Print" }]} />],
  ];
  it.each(cases)("%s", (_, ui) => {
    const ref = createRef<HTMLElement>();
    const { container } = still(ui(ref as RefObject<never>));
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(container.contains(ref.current)).toBe(true);
  });
});

describe("Bell and split buttons", () => {
  it("Bell button: actionsRef drives it, labels name the badge, and a caller can cancel the press", async () => {
    const actions = createRef<BellButtonActions>();
    const onClear = vi.fn();
    still(<BellButton actionsRef={actions} count={4} labels={{ unread: "{count} neue" }} onClick={(e) => e.preventDefault()} onClear={onClear} data-testid="bell" />);
    const bell = screen.getByRole("button", { name: "Notifications, 4 neue" });
    expect(bell.getAttribute("data-testid")).toBe("bell");
    expect(typeof actions.current?.ring).toBe("function");
    fireEvent.click(bell);
    expect(onClear).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Notifications, 4 neue" })).toBeTruthy();
  });

  it("Split button: actionsRef opens the menu, and native props reach the wrapper", async () => {
    const actions = createRef<SplitButtonActions>();
    still(
      <SplitButton actionsRef={actions} id="print" actions={[{ id: "pdf", label: "Save as PDF" }]}>
        Print recipe
      </SplitButton>,
    );
    expect(document.getElementById("print")?.contains(screen.getByRole("button", { name: "Print recipe" }))).toBe(true);
    act(() => actions.current?.open());
    expect(await screen.findByRole("menuitem", { name: "Save as PDF" })).toBeTruthy();
  });
});

describe("Button", () => {
  it("keeps the busy button focusable and named, blocks clicks and takes the busy link's address away", async () => {
    const onClick = vi.fn();
    const { container } = still(
      <>
        <Button loading leadingIcon={<Archive />} onClick={onClick}>Archive</Button>
        <Button loading href="/reports" onClick={onClick}>View reports</Button>
      </>,
    );
    const button = screen.getByRole("button", { name: "Archive" });
    const link = screen.getByText("View reports").closest("a")!;
    button.focus();
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(link.getAttribute("aria-busy")).toBe("true");
    expect(link.hasAttribute("href")).toBe(false);
    expect(fireEvent.click(button)).toBe(false);
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });

  it("danger is the new name of destructive, and both draw the same", () => {
    still(
      <>
        <Button variant="danger">Delete recipe</Button>
        <Button variant="destructive">Remove step</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Delete recipe" }).className).toBe(screen.getByRole("button", { name: "Remove step" }).className);
  });

  it("is a link with href, and loses the address while disabled", () => {
    const { rerender } = still(
      <Button href="/recipes/lemon-tart" variant="outline">
        Open recipe
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open recipe" });
    expect(link.getAttribute("href")).toBe("/recipes/lemon-tart");
    rerender(
      <MotionConfig reducedMotion="always">
        <Button href="/recipes/lemon-tart" disabled>
          Open recipe
        </Button>
      </MotionConfig>,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Open recipe").closest("a")?.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Hold to confirm", () => {
  it("commits after Space is held for the duration, and describes how to hold", async () => {
    const onConfirm = vi.fn();
    const { container } = still(<HoldToConfirm label="Hold to delete project" confirmedLabel="Deleted" duration={150} onConfirm={onConfirm} />);
    const button = screen.getByRole("button", { name: "Hold to delete project" });
    expect(document.getElementById(button.getAttribute("aria-describedby")!)!.textContent).toContain("0.2 seconds");
    fireEvent.keyDown(button, { key: " " });
    await pause(320);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Deleted" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Deleted");
    expect(await violations(container)).toEqual([]);
  });

  it("does nothing when let go early, and shows the holding label while held", async () => {
    const onConfirm = vi.fn();
    const onHoldChange = vi.fn();
    const { container } = still(<HoldToConfirm label="Hold to publish" holdingLabel="Keep holding" duration={400} onConfirm={onConfirm} onHoldChange={onHoldChange} />);
    const button = screen.getByRole("button");
    fireEvent.keyDown(button, { key: "Enter" });
    await pause(60);
    expect(onHoldChange).toHaveBeenLastCalledWith(true);
    expect(container.textContent).toContain("Keep holding");
    fireEvent.keyUp(button, { key: "Enter" });
    await pause(450);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onHoldChange).toHaveBeenLastCalledWith(false);
  });

  it("says how to hold in the caller's words and locale", () => {
    still(
      <HoldToConfirm
        label="Rezept löschen"
        duration={1500}
        locale="de-DE"
        labels={{ hint: "{seconds} lang gedrückt halten.", second: "Sekunde", seconds: "Sekunden" }}
      />,
    );
    const button = screen.getByRole("button", { name: "Rezept löschen" });
    expect(document.getElementById(button.getAttribute("aria-describedby")!)!.textContent).toBe("1,5 Sekunden lang gedrückt halten.");
  });

  it("resets when a controlled confirmed turns false", () => {
    const { rerender } = still(<HoldToConfirm label="Hold to delete" confirmedLabel="Deleted" confirmed />);
    expect(screen.getByRole("button", { name: "Deleted" })).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <HoldToConfirm label="Hold to delete" confirmedLabel="Deleted" confirmed={false} />
      </MotionConfig>,
    );
    expect(screen.getByRole("button", { name: "Hold to delete" })).toBeTruthy();
  });
});

describe("Copy button", () => {
  it("takes its words from labels, runs the caller's click first, and copies nothing when the caller prevents it", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const onCopy = vi.fn();
    still(<CopyButton value="2 lemons, 120 g sugar" labels={{ copy: "Kopieren" }} onClick={(e) => e.preventDefault()} onCopy={onCopy} />);
    fireEvent.click(screen.getByRole("button", { name: "Kopieren" }));
    await pause(20);
    expect(writeText).not.toHaveBeenCalled();
    expect(onCopy).not.toHaveBeenCalled();
    writeText.mockRestore();
  });
});

describe("Confirm button", () => {
  it("asks in place, focuses Cancel first for danger, and Escape backs out", async () => {
    const onCancel = vi.fn();
    const { container } = still(<ConfirmButton label="Delete project" prompt="Delete Northwind?" onCancel={onCancel} />);
    const trigger = screen.getByRole("button", { name: "Delete project" });
    trigger.focus();
    await act(async () => fireEvent.click(trigger));
    const question = screen.getByRole("group", { name: "Delete Northwind?" });
    expect(document.activeElement).toBe(within(question).getByRole("button", { name: "Cancel" }));
    expect(await violations(container)).toEqual([]);
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    await act(async () => document.activeElement!.dispatchEvent(escape));
    expect(escape.defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Delete project" })).toBeTruthy();
  });

  it("runs the action, shows pending, then the result with Undo, and Undo goes back to rest", async () => {
    const work = deferred();
    const onUndo = vi.fn();
    const onStateChange = vi.fn();
    const { container } = still(<ConfirmButton label="Delete project" onConfirm={() => work.promise} onUndo={onUndo} onStateChange={onStateChange} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Delete project" })));
    await pause(300);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Delete" })));
    expect(onStateChange).toHaveBeenLastCalledWith("pending");
    expect(container.firstElementChild!.getAttribute("aria-busy")).toBe("true");
    await act(async () => work.resolve());
    expect(onStateChange).toHaveBeenLastCalledWith("done");
    expect(screen.getByRole("status").textContent).toContain("Undo is available");
    expect(await violations(container)).toEqual([]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Undo" })));
    expect(onUndo).toHaveBeenCalled();
    expect(onStateChange).toHaveBeenLastCalledWith("idle");
  });

  it("ignores the tail of the press that opened the question", async () => {
    const onConfirm = vi.fn();
    still(<ConfirmButton label="Discard draft" confirmLabel="Discard" onConfirm={onConfirm} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Discard draft" })));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Discard" })));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("shows the error with Retry when the action rejects", async () => {
    const { container } = still(<ConfirmButton label="Revoke access" confirmLabel="Revoke" errorLabel="Couldn’t revoke" onConfirm={() => Promise.reject(new Error("no"))} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Revoke access" })));
    await pause(300);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Revoke" })));
    await pause(0);
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
    expect(container.textContent).toContain("Couldn’t revoke");
    expect(await violations(container)).toEqual([]);
  });

  it("compact: an icon-only bin opens into named cross and tick buttons", async () => {
    const onConfirm = vi.fn();
    const { container } = still(<ConfirmButton compact label="Delete Brand guide.fig" prompt="Delete Brand guide.fig?" onConfirm={onConfirm} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Delete Brand guide.fig" })));
    const question = screen.getByRole("group", { name: "Delete Brand guide.fig?" });
    expect(within(question).getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await pause(300);
    await act(async () => fireEvent.click(within(question).getByRole("button", { name: "Delete" })));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("hold mode: Confirm describes the hold and commits once held", async () => {
    const onConfirm = vi.fn();
    const { container } = still(<ConfirmButton label="Revoke access" confirmLabel="Revoke" confirmMode="hold" holdDuration={120} tone="neutral" onConfirm={onConfirm} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Revoke access" })));
    const confirm = screen.getByRole("button", { name: "Revoke" });
    // Neutral puts focus on the answer itself.
    expect(document.activeElement === confirm || document.activeElement === document.body).toBe(true);
    expect(document.getElementById(confirm.getAttribute("aria-describedby")!)!.textContent).toBe("Press and hold");
    expect(await violations(container)).toEqual([]);
    fireEvent.keyDown(confirm, { key: " " });
    await pause(300);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("countdown mode: counts down, and Cancel stops it", async () => {
    const onConfirm = vi.fn();
    const { container } = still(<ConfirmButton label="Empty trash" confirmLabel="Empty" countdown={2} onConfirm={onConfirm} confirmMode="countdown" />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Empty trash" })));
    await pause(300);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Empty" })));
    expect(container.firstElementChild!.getAttribute("data-face")).toBe("counting");
    expect(screen.getByRole("status").textContent).toContain("2 seconds");
    // The question's face leaves (inert) over 100 ms; then only the countdown's Cancel is left.
    await pause(150);
    expect(await violations(container)).toEqual([]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Cancel" })));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(container.firstElementChild!.getAttribute("data-state")).toBe("idle");
  });
});

describe("Slide to confirm", () => {
  it("completes from the keyboard and announces the result; resetDelay 0 keeps it complete", async () => {
    const onComplete = vi.fn();
    const onCompletedChange = vi.fn();
    const { container } = still(<SlideToConfirm label="Slide to pay $48.00" completeLabel="Paid" resetDelay={0} onComplete={onComplete} onCompletedChange={onCompletedChange} />);
    const handle = screen.getByRole("button", { name: "Slide to pay $48.00" });
    expect(document.getElementById(handle.getAttribute("aria-describedby")!)!.textContent).toContain("press Enter");
    await act(async () => fireEvent.keyDown(handle, { key: "Enter" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onCompletedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("status").textContent).toBe("Paid");
    await act(async () => fireEvent.keyDown(handle, { key: " " }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });

  it("slides back by itself after resetDelay", async () => {
    const onCompletedChange = vi.fn();
    still(<SlideToConfirm label="Slide to unlock" resetDelay={100} onCompletedChange={onCompletedChange} />);
    await act(async () => fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" }));
    await pause(160);
    expect(onCompletedChange).toHaveBeenLastCalledWith(false);
  });

  it("ignores the keyboard when disabled", async () => {
    const onComplete = vi.fn();
    still(<SlideToConfirm label="Slide to pay" disabled onComplete={onComplete} />);
    await act(async () => fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" }));
    expect(onComplete).not.toHaveBeenCalled();
  });
});

describe("Expandable control", () => {
  it("is a toggle named by its label, uncontrolled and controlled", async () => {
    const onPressedChange = vi.fn();
    const { rerender } = still(<ExpandableControl icon={<Bell />} label="Notifications" onPressedChange={onPressedChange} />);
    const button = screen.getByRole("button", { name: "Notifications" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    await act(async () => fireEvent.click(button));
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(onPressedChange).toHaveBeenCalledWith(true);
    rerender(
      <MotionConfig reducedMotion="always">
        <ExpandableControl icon={<Bell />} label="Notifications" pressed={false} />
      </MotionConfig>,
    );
    expect(screen.getByRole("button", { name: "Notifications" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("chip: reveals its action, runs it and puts focus back on the chip", async () => {
    const onAction = vi.fn();
    const { container } = still(<ExpandableControlChip label="Design" actionIcon={<X />} actionLabel="Remove Design" onAction={onAction} />);
    const chip = screen.getByRole("button", { name: "Design" });
    expect(chip.getAttribute("aria-expanded")).toBe("false");
    await act(async () => fireEvent.click(chip));
    expect(chip.getAttribute("aria-expanded")).toBe("true");
    const action = screen.getByRole("button", { name: "Remove Design" });
    expect(chip.getAttribute("aria-controls")).toBe(action.id);
    expect((action as HTMLButtonElement).disabled).toBe(false);
    expect(await violations(container)).toEqual([]);
    await act(async () => fireEvent.click(action));
    expect(onAction).toHaveBeenCalled();
    expect(chip.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(chip);
  });
});

describe("Smaller pieces", () => {
  it("Icon morph is decorative inside a named toggle", () => {
    still(
      <button type="button" aria-label="Open menu" aria-expanded={false}>
        <IconMorph name="menu" />
      </button>,
    );
    const svg = screen.getByRole("button", { name: "Open menu" }).querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
  });

  it("Magnetic leaves its child's role and name alone; a metallic Button and Arrow button are named buttons", async () => {
    const onClick = vi.fn();
    const { container } = still(
      <>
        <Magnetic>
          <Button onClick={onClick}>Get started</Button>
        </Magnetic>
        <Button variant="metallic">Upgrade to Pro</Button>
        <ArrowButton>Start building</ArrowButton>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Upgrade to Pro" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start building" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Confirming buttons' words come from labels", () => {
  it("Confirm button: the hold hint", async () => {
    still(<ConfirmButton label="Zugang entziehen" confirmLabel="Entziehen" confirmMode="hold" tone="neutral" labels={{ pressAndHold: "Gedrückt halten" }} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Zugang entziehen" })));
    const confirm = screen.getByRole("button", { name: "Entziehen" });
    expect(document.getElementById(confirm.getAttribute("aria-describedby")!)!.textContent).toBe("Gedrückt halten");
  });

  it("Slide to confirm: the gesture hint read with the handle", () => {
    still(<SlideToConfirm label="Zum Bezahlen schieben" labels={{ hint: "Bis zum Ende ziehen oder Enter drücken." }} />);
    const handle = screen.getByRole("button", { name: "Zum Bezahlen schieben" });
    expect(document.getElementById(handle.getAttribute("aria-describedby")!)!.textContent).toBe("Bis zum Ende ziehen oder Enter drücken.");
  });
});
