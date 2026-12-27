// The social components: Reactions and Reaction picker with their tray (it opens on the first press, keys, Escape),
// Poll, Task check and Message status, Notification stack and Notification center, Comment thread's reply, edit,
// delete, resolve and collapse, and User menu's keys, switches and sign out. Then the two folds: Badge's status icon,
// loader and pulse, and Status icon's sync states. axe runs on the opened states the mount test never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  CommentThread,
  MessageStatus,
  NotificationCenter,
  NotificationStack,
  Poll,
  ReactionPicker,
  Reactions,
  STATUS_ICON_SYNC_LABELS,
  STATUS_ICON_SYNC_STATUSES,
  StatusIcon,
  TaskCheck,
  UserMenu,
  type CommentThreadComment,
  type NotificationCenterItem,
  type ReactionsEntry,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const moving = (ui: ReactNode) => render(<MotionConfig reducedMotion="never">{ui}</MotionConfig>);
/** Motion and the components settle in a microtask or the next frame. */
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
/** Long enough for a short exit, such as Bell button's panel fading out. */
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 250)));
const click = async (el: Element, init?: MouseEventInit) => {
  await act(async () => {
    fireEvent.click(el, init);
  });
  await flush();
};
const key = async (el: Element, k: string, init: KeyboardEventInit = {}) => {
  await act(async () => {
    fireEvent.keyDown(el, { key: k, ...init });
  });
  await flush();
};
const focused = () => document.activeElement as HTMLElement;
const IMPLICIT: Record<string, string> = { BUTTON: "button", ARTICLE: "article", TEXTAREA: "textbox", INPUT: "checkbox", SECTION: "region" };
/** Fails unless `el` has the accessible name `name`, as testing-library's role queries work it out. */
const expectName = (el: Element, name: string | RegExp) => {
  const role = el.getAttribute("role") ?? IMPLICIT[el.tagName] ?? "generic";
  const named = screen.queryAllByRole(role, { name, hidden: true }).includes(el as HTMLElement);
  expect(named, `${el.outerHTML.slice(0, 160)} is not named ${String(name)}`).toBe(true);
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const description = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");

afterEach(() => vi.restoreAllMocks());

// ─── Reactions and Reaction picker ──────────────────────────────────────────────────────────────

const START: ReactionsEntry[] = [
  { id: "love", count: 3, reacted: true },
  { id: "like", count: 2, reacted: false },
];

describe("Reactions", () => {
  it("adds and takes back the viewer's reaction, and says what changed", async () => {
    still(<Reactions defaultValue={START} aria-label="Reactions to the release" />);
    const bar = screen.getByRole("group", { name: "Reactions to the release" });
    const love = within(bar).getByRole("button", { name: "Love, 3 reactions, including yours" });
    expect(love.getAttribute("aria-pressed")).toBe("true");

    await click(within(bar).getByRole("button", { name: "Like, 2 reactions" }));
    const like = within(bar).getByRole("button", { name: "Like, 3 reactions, including yours" });
    expect(like.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("status").textContent).toContain("Added Like. 3 reactions.");

    await click(love);
    expect(within(bar).getByRole("button", { name: "Love, 2 reactions" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("status").textContent).toContain("Removed Love. 2 reactions.");
  });

  it("opens the tray on the first press, moves with the arrows and closes on Escape", async () => {
    still(<Reactions defaultValue={START} />);
    const add = button("Add reaction");
    expect(add.getAttribute("aria-expanded")).toBe("false");

    await click(add);
    expect(add.getAttribute("aria-expanded")).toBe("true");
    const tray = screen.getByRole("toolbar", { name: "Reactions" });
    expect(add.getAttribute("aria-controls")).toBe(tray.closest("[id]")!.id);
    // Focus starts on the viewer's reaction, which is pressed.
    const love = within(tray).getByRole("button", { name: "Love" });
    expect(focused()).toBe(love);
    expect(love.getAttribute("aria-pressed")).toBe("true");
    expect(within(tray).getByRole("button", { name: "Like" }).getAttribute("aria-pressed")).toBe("false");
    expect(await violations()).toEqual([]);

    await key(tray, "ArrowRight");
    expectName(focused(), "Haha");
    await key(tray, "End");
    expectName(focused(), "Party");
    await key(tray, "ArrowRight");
    expectName(focused(), "Like");
    await key(tray, "Home");
    expectName(focused(), "Like");
    await key(tray, "ArrowLeft");
    expectName(focused(), "Party");

    await key(tray, "Escape");
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(add.getAttribute("aria-expanded")).toBe("false");
    expect(focused()).toBe(add);
  });

  it("adds a new reaction from the tray and hands focus back to the add button", async () => {
    still(<Reactions defaultValue={START} />);
    const add = button("Add reaction");
    await key(add, "ArrowUp");
    const tray = screen.getByRole("toolbar", { name: "Reactions" });
    await click(within(tray).getByRole("button", { name: "Fire" }));
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(focused()).toBe(add);
    expect(button("Fire, 1 reaction, including yours").getAttribute("aria-pressed")).toBe("true");
  });

  it("moves focus to a neighbour when the focused pill leaves", async () => {
    still(<Reactions defaultValue={[{ id: "fire", count: 1, reacted: true }, ...START]} />);
    const fire = button("Fire, 1 reaction, including yours");
    fire.focus();
    await click(fire);
    expect(screen.queryByRole("button", { name: /^Fire/ })).toBeNull();
    expectName(focused(), "Love, 3 reactions, including yours");
  });

  it("controlled: reports the next list and the change, and shows only what the parent passes", async () => {
    const onValueChange = vi.fn();
    still(<Reactions value={START} onValueChange={onValueChange} />);
    await click(button("Like, 2 reactions"));
    expect(onValueChange).toHaveBeenCalledWith([START[0], { id: "like", count: 3, reacted: true }], { id: "like", reacted: true });
    expect(button("Like, 2 reactions").getAttribute("aria-pressed")).toBe("false");
  });
});

describe("Reaction picker", () => {
  it("picks a reaction from the tray, names the button after it and adds the viewer to the count", async () => {
    still(<ReactionPicker count={24} />);
    const trigger = button("Add reaction");
    expect(description(trigger)).toBe("24 reactions");

    await click(trigger);
    const tray = screen.getByRole("toolbar", { name: "Reactions" });
    expect(focused()).toBe(within(tray).getByRole("button", { name: "Like" }));
    expect(await violations()).toEqual([]);

    await key(tray, "ArrowRight");
    await click(focused());
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(focused()).toBe(trigger);
    expectName(trigger, "Reacted with Love");
    expect(description(trigger)).toBe("25 reactions");

    // Picking the same one again takes it back.
    await click(trigger);
    await click(within(screen.getByRole("toolbar")).getByRole("button", { name: "Love", pressed: true }));
    expectName(trigger, "Add reaction");
    expect(description(trigger)).toBe("24 reactions");
  });

  it("opens with ArrowUp, closes on Escape, and follows a controlled value", async () => {
    const onValueChange = vi.fn();
    still(<ReactionPicker value="party" onValueChange={onValueChange} />);
    const trigger = button("Reacted with Party");
    await key(trigger, "ArrowUp");
    const tray = screen.getByRole("toolbar", { name: "Reactions" });
    expectName(focused(), "Party");
    await key(tray, "Escape");
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(focused()).toBe(trigger);

    await key(trigger, "ArrowUp");
    await click(within(screen.getByRole("toolbar")).getByRole("button", { name: "Haha" }));
    expect(onValueChange).toHaveBeenCalledWith("haha");
    expectName(trigger, "Reacted with Party");
  });

  it("flies the pick onto the button when motion is on, then lands", async () => {
    moving(<ReactionPicker />);
    const trigger = button("Add reaction");
    await click(trigger);
    await click(within(screen.getByRole("toolbar")).getByRole("button", { name: "Fire" }));
    expectName(trigger, "Reacted with Fire");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});

// ─── Poll, Task check, Message status ───────────────────────────────────────────────────────────

const OPTIONS = [
  { id: "dark", label: "Dark mode", votes: 2 },
  { id: "export", label: "CSV export", votes: 1 },
];

describe("Poll", () => {
  it("hides the shares until the viewer votes, then shows whole percentages and says what they chose", async () => {
    const onValueChange = vi.fn();
    still(<Poll question="What should we build next?" options={OPTIONS} onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "What should we build next?" });
    const dark = within(group).getByRole("button", { name: "Dark mode" });
    expect(dark.getAttribute("aria-pressed")).toBe("false");

    await click(within(group).getByRole("button", { name: "CSV export" }));
    expect(onValueChange).toHaveBeenCalledWith("export");
    expect(within(group).getByRole("button", { name: "CSV export, 50%" }).getAttribute("aria-pressed")).toBe("true");
    expect(within(group).getByRole("button", { name: "Dark mode, 50%" }).getAttribute("aria-pressed")).toBe("false");
    expect(group.textContent).toContain("You voted for CSV export");

    // The vote can move.
    await click(within(group).getByRole("button", { name: "Dark mode, 50%" }));
    expect(within(group).getByRole("button", { name: "Dark mode, 75%" }).getAttribute("aria-pressed")).toBe("true");
    expect(await violations()).toEqual([]);
  });

  it("closed: results only, with the viewer's vote, and a label when there is no question", async () => {
    still(<Poll aria-label="Feature poll" options={OPTIONS} defaultValue="dark" closed />);
    const group = screen.getByRole("group", { name: "Feature poll" });
    expect(within(group).queryAllByRole("button")).toEqual([]);
    expect(within(group).getByRole("group", { name: "Dark mode, 75%, your vote" })).toBeTruthy();
    expect(within(group).getByRole("group", { name: "CSV export, 25%" })).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it("controlled: the parent's value wins", async () => {
    const onValueChange = vi.fn();
    still(<Poll options={OPTIONS} value={null} onValueChange={onValueChange} />);
    await click(button("Dark mode"));
    expect(onValueChange).toHaveBeenCalledWith("dark");
    expect(button("Dark mode").getAttribute("aria-pressed")).toBe("false");
  });
});

describe("Task check", () => {
  it("is a native checkbox named by the task and described by its line", async () => {
    const onCheckedChange = vi.fn();
    still(
      <TaskCheck description="Due Friday" onCheckedChange={onCheckedChange}>
        Send the invoice
      </TaskCheck>,
    );
    const box = screen.getByRole("checkbox", { name: "Send the invoice" });
    expect(description(box)).toBe("Due Friday");
    expect((box as HTMLInputElement).checked).toBe(false);
    await click(box);
    expect((box as HTMLInputElement).checked).toBe(true);
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    // The task text is its label, so pressing the text toggles it too.
    await click(screen.getByText("Send the invoice"));
    expect((box as HTMLInputElement).checked).toBe(false);
    expect(await violations()).toEqual([]);
  });

  it("controlled and disabled", async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = still(
      <TaskCheck checked onCheckedChange={onCheckedChange}>
        Book the venue
      </TaskCheck>,
    );
    const box = screen.getByRole("checkbox", { name: "Book the venue" });
    await click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect((box as HTMLInputElement).checked).toBe(true);
    rerender(
      <MotionConfig reducedMotion="always">
        <TaskCheck checked disabled>
          Book the venue
        </TaskCheck>
      </MotionConfig>,
    );
    expect((box as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Message status", () => {
  it("names each state, or shows the word", () => {
    const { rerender } = still(<MessageStatus status="sending" />);
    expect(screen.getByRole("img", { name: "Sending" }).getAttribute("data-status")).toBe("sending");
    for (const [status, word] of [
      ["sent", "Sent"],
      ["delivered", "Delivered"],
      ["read", "Read"],
    ] as const) {
      rerender(
        <MotionConfig reducedMotion="always">
          <MessageStatus status={status} />
        </MotionConfig>,
      );
      expect(screen.getByRole("img", { name: word })).toBeTruthy();
    }
    rerender(
      <MotionConfig reducedMotion="always">
        <MessageStatus status="read" showLabel labels={{ read: "Seen" }} />
      </MotionConfig>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.body.textContent).toContain("Seen");
  });
});

// ─── Notification stack and Notification center ─────────────────────────────────────────────────

const STACK = [
  { id: "s1", title: "Build passed", trailing: "2m" },
  { id: "s2", title: "New comment", trailing: "8m" },
  { id: "s3", title: "Invoice paid", trailing: "1h" },
];

describe("Notification stack", () => {
  it("opens from the footer, folds on Escape, and hides the folded cards' text", async () => {
    still(<NotificationStack items={STACK} />);
    const section = screen.getByRole("region", { name: "Notifications" });
    const footer = within(section).getByRole("button", { name: /3 notifications/ });
    expect(footer.getAttribute("aria-expanded")).toBe("false");
    expect(within(section).getByText("New comment").closest(".invisible")).not.toBeNull();

    await click(footer);
    expect(footer.getAttribute("aria-expanded")).toBe("true");
    expectName(footer, /Show less/);
    expect(within(section).getByText("New comment").closest(".invisible")).toBeNull();
    expect(await violations()).toEqual([]);

    footer.focus();
    await key(footer, "Escape");
    expect(footer.getAttribute("aria-expanded")).toBe("false");

    // Open, the footer folds it again.
    await click(footer);
    await click(footer);
    expect(footer.getAttribute("aria-expanded")).toBe("false");
  });

  it("leads to the full list when open, and follows a controlled state", async () => {
    const onViewAll = vi.fn();
    const onExpandedChange = vi.fn();
    still(<NotificationStack items={STACK} expanded onExpandedChange={onExpandedChange} onViewAll={onViewAll} />);
    const footer = button(/View all/);
    await click(footer);
    expect(onViewAll).toHaveBeenCalledTimes(1);
    footer.focus();
    await key(footer, "Escape");
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(footer.getAttribute("aria-expanded")).toBe("true");
  });

  it("says when there is nothing", () => {
    still(<NotificationStack items={[]} labels={{ empty: "Nothing new" }} />);
    expect(screen.getByRole("region", { name: "Notifications" }).textContent).toContain("Nothing new");
  });
});

const INBOX: NotificationCenterItem[] = [
  { id: "n1", title: "Maya mentioned you", description: "Check the copy", time: "4m", actor: { name: "Maya Chen" } },
  { id: "n2", title: "Export finished", time: "20m", tone: "success" },
  { id: "n3", title: "Card expires soon", time: "1h", tone: "warning" },
  { id: "n4", title: "Jon shared a doc", time: "Yesterday", read: true },
];

describe("Notification center", () => {
  const open = async () => {
    const bell = button("Notifications, 3 unread");
    await click(bell, { detail: 1 });
    return { bell, panel: screen.getByRole("dialog", { name: "Notifications" }) };
  };

  it("opens an inbox from the bell, with the unread count, rows that open and an axe-clean panel", async () => {
    still(<NotificationCenter defaultNotifications={INBOX} />);
    const { bell, panel } = await open();
    expect(bell.getAttribute("aria-expanded")).toBe("true");
    const region = within(panel).getByRole("region", { name: "Notifications" });
    expect(region.textContent).toContain("3 updates waiting for you");
    const list = within(region).getByRole("list", { name: "All notifications" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    const row = within(list).getByRole("button", { name: /Maya mentioned you, unread/ });
    expect(row.getAttribute("aria-expanded")).toBe("false");

    await click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(await violations()).toEqual([]);

    await click(within(region).getByRole("button", { name: "Mark read" }));
    expect(within(list).getByRole("button", { name: /^Maya mentioned you/ })).toBeTruthy();
    expect(within(list).queryByRole("button", { name: /Maya mentioned you, unread/ })).toBeNull();
    expect(region.textContent).toContain("2 updates waiting for you");
    expectName(bell, "Notifications, 2 unread");
  });

  it("the Unread view drops a row once it is read and hands focus to the next", async () => {
    const onNotificationsChange = vi.fn();
    still(<NotificationCenter defaultNotifications={INBOX} onNotificationsChange={onNotificationsChange} />);
    const { panel } = await open();
    await click(within(panel).getByRole("radio", { name: "Unread" }));
    const list = within(panel).getByRole("list", { name: "Unread notifications" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);

    await click(within(list).getByRole("button", { name: /Export finished/ }));
    await click(within(panel).getByRole("button", { name: "Mark read" }));
    expect(onNotificationsChange).toHaveBeenLastCalledWith(expect.any(Array), { type: "read", ids: ["n2"], read: true });
    expect(within(list).queryByRole("button", { name: /Export finished/ })).toBeNull();
    expectName(focused(), /Card expires soon/);
  });

  it("dismisses, marks all read and clears what was read, down to the empty state", async () => {
    const onNotificationsChange = vi.fn();
    still(<NotificationCenter defaultNotifications={INBOX} onNotificationsChange={onNotificationsChange} />);
    const { bell, panel } = await open();
    const list = within(panel).getByRole("list");

    await click(within(list).getByRole("button", { name: /Export finished/ }));
    await click(within(panel).getByRole("button", { name: "Dismiss" }));
    expect(onNotificationsChange).toHaveBeenLastCalledWith(expect.any(Array), { type: "dismiss", ids: ["n2"] });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expectName(focused(), /Card expires soon/);

    await click(within(panel).getByRole("button", { name: "Mark all read" }));
    expect(onNotificationsChange).toHaveBeenLastCalledWith(expect.any(Array), { type: "read", ids: ["n1", "n3"], read: true });
    expect(panel.textContent).toContain("You’re all caught up");
    expect(within(panel).queryByRole("button", { name: "Mark all read" })).toBeNull();
    expect(focused()).toBe(within(panel).getByRole("radio", { name: "All" }));
    expectName(bell, "Notifications");

    expect(panel.textContent).toContain("3 read");
    await click(within(panel).getByRole("button", { name: "Clear read" }));
    expect(onNotificationsChange).toHaveBeenLastCalledWith([], { type: "dismiss", ids: ["n1", "n3", "n4"] });
    expect(panel.textContent).toContain("All clear");
    expect(await violations()).toEqual([]);
  });

  it("closes from its close button and on Escape, with focus back on the bell", async () => {
    still(<NotificationCenter defaultNotifications={INBOX} />);
    let { bell, panel } = await open();
    await click(within(panel).getByRole("button", { name: "Close notifications" }));
    expect(bell.getAttribute("aria-expanded")).toBe("false");
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();

    ({ bell, panel } = await open());
    within(panel).getAllByRole("button")[0]!.focus();
    await key(focused(), "Escape");
    expect(bell.getAttribute("aria-expanded")).toBe("false");
    // Focus comes back once the panel has faded out.
    await settle();
    expect(focused()).toBe(bell);
  });
});

// ─── Comment thread ─────────────────────────────────────────────────────────────────────────────

const MAYA = { id: "maya", name: "Maya Chen" };
const JON = { id: "jon", name: "Jon Park" };
const ME = { id: "me", name: "Ana Ruiz" };
const THREAD: CommentThreadComment[] = [
  {
    id: "c1",
    author: MAYA,
    body: "Should the headline mention the free plan?",
    createdAt: "2h",
    reactions: [{ id: "like", users: ["jon"] }],
    replies: [
      { id: "c2", author: ME, body: "Yes, @Maya Chen, in the second line.", createdAt: "1h" },
      { id: "c3", author: JON, body: "Agreed.", createdAt: "40m" },
    ],
  },
];

const compose = async (field: HTMLElement, text: string) => {
  await act(async () => {
    fireEvent.change(field, { target: { value: text } });
  });
  await flush();
};

describe("Comment thread", () => {
  it("lays out comments as articles with reactions, mentions and the viewer's own actions", async () => {
    still(<CommentThread title="Hero headline" defaultComments={THREAD} currentUser={ME} />);
    const thread = screen.getByRole("region", { name: "Hero headline" });
    expect(thread.textContent).toContain("3 comments");
    const mine = within(thread).getByRole("article", { name: "Ana Ruiz, 1h" });
    expect(within(mine).getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(within(mine).getByText("@Maya Chen")).toBeTruthy();
    const theirs = within(thread).getByRole("article", { name: "Maya Chen, 2h" });
    expect(within(theirs).queryByRole("button", { name: "Edit" })).toBeNull();
    const reactions = within(theirs).getByRole("group", { name: "Reactions to Maya Chen’s comment" });
    expect(within(reactions).getByRole("button", { name: "Like, 1 reaction" })).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it("replies under the comment, from the composer with ⌘ Enter, and reports the reply", async () => {
    const onCommentsChange = vi.fn();
    still(<CommentThread defaultComments={THREAD} currentUser={ME} onCommentsChange={onCommentsChange} nowLabel="Now" />);
    const thread = screen.getByRole("region", { name: "Comment thread" });
    const jon = within(thread).getByRole("article", { name: "Jon Park, 40m" });
    await click(within(jon).getByRole("button", { name: "Reply" }));
    expect(thread.textContent).toContain("Replying to Jon Park");
    const field = within(thread).getByRole("combobox", { name: "Reply, or @mention someone" });
    expect(focused()).toBe(field);

    await compose(field, "Shipping it today.");
    await key(field, "Enter", { metaKey: true });
    // Replies nest two levels deep, so the reply hangs under Jon's reply; one level deeper would join its parent.
    expect(onCommentsChange).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ type: "reply", parentId: "c3" }));
    expect(within(thread).getByRole("article", { name: "Ana Ruiz, Now" }).textContent).toContain("Shipping it today.");
    expect(thread.textContent).not.toContain("Replying to");
    expect(thread.textContent).toContain("4 comments");
  });

  it("cancels a reply with Escape, and a top-level comment goes to the end", async () => {
    still(<CommentThread defaultComments={THREAD} currentUser={ME} nowLabel="Now" />);
    const thread = screen.getByRole("region", { name: "Comment thread" });
    await click(within(thread).getAllByRole("button", { name: "Reply" })[0]!);
    const field = within(thread).getByRole("combobox", { name: "Reply, or @mention someone" });
    await key(field, "Escape");
    expect(thread.textContent).not.toContain("Replying to");

    const send = within(thread).getByRole("button", { name: "Send" });
    expect((send as HTMLButtonElement).disabled).toBe(true);
    await compose(field, "One more thing");
    await click(send);
    const articles = within(thread).getAllByRole("article");
    expectName(articles.at(-1)!, "Ana Ruiz, Now");
  });

  it("edits a comment in place, and Escape or Cancel keeps the old text", async () => {
    const onCommentsChange = vi.fn();
    still(<CommentThread defaultComments={THREAD} currentUser={ME} onCommentsChange={onCommentsChange} />);
    const mine = screen.getByRole("article", { name: "Ana Ruiz, 1h" });
    const edit = within(mine).getByRole("button", { name: "Edit" });
    await click(edit);
    let field = within(mine).getByRole("combobox", { name: "Edit comment" }) as HTMLTextAreaElement;
    expect(field.value).toBe("Yes, @Maya Chen, in the second line.");
    expect(focused()).toBe(field);
    await key(field, "Escape");
    expect(within(mine).queryByRole("combobox")).toBeNull();
    expect(focused()).toBe(within(mine).getByRole("button", { name: "Edit" }));

    await click(within(mine).getByRole("button", { name: "Edit" }));
    field = within(mine).getByRole("combobox", { name: "Edit comment" }) as HTMLTextAreaElement;
    await compose(field, "Yes, in the second line.");
    await click(within(mine).getByRole("button", { name: "Save" }));
    expect(onCommentsChange).toHaveBeenCalledWith(expect.any(Array), { type: "edit", id: "c2", body: "Yes, in the second line." });
    expect(mine.textContent).toContain("1h · edited");
    expect(mine.textContent).toContain("Yes, in the second line.");
    expect(focused()).toBe(within(mine).getByRole("button", { name: "Edit" }));
  });

  it("asks before deleting: Escape keeps the comment, Delete removes it", async () => {
    const onCommentsChange = vi.fn();
    still(<CommentThread defaultComments={THREAD} currentUser={ME} onCommentsChange={onCommentsChange} />);
    const mine = screen.getByRole("article", { name: "Ana Ruiz, 1h" });
    await click(within(mine).getByRole("button", { name: "Delete" }));
    const confirm = within(mine).getByRole("group", { name: "Delete this comment?" });
    expect(focused()).toBe(within(confirm).getByRole("button", { name: "Delete" }));
    expect(await violations()).toEqual([]);

    await key(focused(), "Escape");
    expect(within(mine).queryByRole("group", { name: "Delete this comment?" })).toBeNull();
    expect(focused()).toBe(within(mine).getByRole("button", { name: "Delete" }));

    await click(within(mine).getByRole("button", { name: "Delete" }));
    await click(within(within(mine).getByRole("group", { name: "Delete this comment?" })).getByRole("button", { name: "Delete" }));
    expect(onCommentsChange).toHaveBeenCalledWith(expect.any(Array), { type: "delete", id: "c2" });
    expect(screen.queryByRole("article", { name: "Ana Ruiz, 1h" })).toBeNull();
    expectName(focused(), "Reply, or @mention someone");
  });

  it("keeps a deleted comment with replies as a placeholder", async () => {
    const own: CommentThreadComment[] = [{ ...THREAD[0]!, author: ME }];
    still(<CommentThread defaultComments={own} currentUser={ME} />);
    const first = screen.getByRole("article", { name: "Ana Ruiz, 2h" });
    await click(within(first).getByRole("button", { name: "Delete" }));
    await click(within(within(first).getByRole("group", { name: "Delete this comment?" })).getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("article", { name: "This comment was deleted" })).toBeTruthy();
    expect(screen.getByRole("article", { name: "Jon Park, 40m" })).toBeTruthy();
  });

  it("collapses replies to a count of faces", async () => {
    still(<CommentThread defaultComments={THREAD} currentUser={ME} />);
    const toggle = button("Hide replies");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expectName(toggle, "Show 2 replies");
    expect(screen.queryByRole("article", { name: "Jon Park, 40m" })).toBeNull();
    await click(toggle);
    expect(screen.getByRole("article", { name: "Jon Park, 40m" })).toBeTruthy();
  });

  it("resolves into a summary row and reopens, with focus on the button that undoes it", async () => {
    const onResolvedChange = vi.fn();
    still(<CommentThread title="Hero headline" defaultComments={THREAD} currentUser={ME} onResolvedChange={onResolvedChange} />);
    await click(button("Resolve"));
    expect(onResolvedChange).toHaveBeenCalledWith(true);
    const thread = screen.getByRole("region", { name: "Resolved · Hero headline" });
    expect(thread.textContent).toContain("3 comments · 3 people");
    expect(screen.queryByRole("article")).toBeNull();
    expect(focused()).toBe(button("Reopen"));
    expect(await violations()).toEqual([]);

    await click(button("Reopen"));
    expect(onResolvedChange).toHaveBeenLastCalledWith(false);
    expect(focused()).toBe(button("Resolve"));
  });

  it("keeps moving focus when the caller passes a ref of its own", async () => {
    const ref = createRef<HTMLElement>();
    still(<CommentThread ref={ref} title="Seed swap table" defaultComments={THREAD} currentUser={ME} />);
    expect(ref.current?.tagName).toBe("SECTION");
    await click(button("Resolve"));
    expect(focused()).toBe(button("Reopen"));
  });

  it("controlled: reacting reports the change and the parent decides", async () => {
    function Controlled() {
      const [comments, setComments] = useState(THREAD);
      return <CommentThread comments={comments} onCommentsChange={setComments} currentUser={ME} />;
    }
    still(<Controlled />);
    const maya = screen.getByRole("article", { name: "Maya Chen, 2h" });
    await click(within(maya).getByRole("button", { name: "Like, 1 reaction" }));
    expect(within(maya).getByRole("button", { name: "Like, 2 reactions, including yours" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("starts empty with an invitation and a disabled Resolve", () => {
    still(<CommentThread currentUser={ME} />);
    expect(screen.getByRole("region", { name: "Comment thread" }).textContent).toContain("No comments yet.");
    expect((button("Resolve") as HTMLButtonElement).disabled).toBe(true);
  });
});

// ─── User menu ──────────────────────────────────────────────────────────────────────────────────

const USER = { name: "Maya Chen", email: "maya@example.com", plan: "Pro" };

describe("User menu", () => {
  const items = (onSelect = vi.fn()) => [
    { label: "Profile", onSelect },
    { label: "Settings", keys: ["⌘", ","], onSelect },
    { label: "Billing", onSelect },
  ];

  it("opens from the keyboard on the first row and walks rows with the arrows, Home, End and letters", async () => {
    still(<UserMenu user={USER} items={items()} onStatusChange={() => {}} defaultStatus="busy" />);
    const trigger = button("Account menu, Maya Chen, Busy");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");

    await key(trigger, "ArrowDown");
    const menu = screen.getByRole("menu", { name: "Account menu, Maya Chen, Busy" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
    expectName(focused(), "Profile");
    expect(within(menu).getByRole("menuitem", { name: "Settings" }).getAttribute("aria-keyshortcuts")).toBe("Meta+,");
    expect(await violations()).toEqual([]);

    await key(menu, "ArrowDown");
    expectName(focused(), "Settings");
    await key(menu, "End");
    expectName(focused(), "Sign out");
    await key(menu, "ArrowDown");
    expectName(focused(), "Profile");
    await key(menu, "ArrowUp");
    expectName(focused(), "Sign out");
    await key(menu, "Home");
    expectName(focused(), "Profile");
    await key(menu, "b");
    expectName(focused(), "Billing");
    // The status switch is one stop: focus lands on its checked segment.
    await key(menu, "ArrowDown");
    expect(focused().getAttribute("role")).toBe("menuitemradio");
    expectName(focused(), "Busy");
  });

  it("changes status and theme with Left and Right inside their switches", async () => {
    const onStatusChange = vi.fn();
    const onThemeChange = vi.fn();
    still(<UserMenu user={USER} items={items()} onStatusChange={onStatusChange} onThemeChange={onThemeChange} />);
    const trigger = button("Account menu, Maya Chen, Available");
    await key(trigger, "ArrowDown");
    const menu = screen.getByRole("menu");
    const status = within(menu).getByRole("group", { name: "Status" });
    await key(menu, "End");
    await key(menu, "ArrowUp");
    await key(menu, "ArrowUp");
    expect(status.contains(focused())).toBe(true);

    await key(menu, "ArrowRight");
    expect(onStatusChange).toHaveBeenCalledWith("busy");
    expect(within(status).getByRole("menuitemradio", { name: "Busy" }).getAttribute("aria-checked")).toBe("true");
    expectName(trigger, "Account menu, Maya Chen, Busy");
    await key(menu, "ArrowLeft");
    await key(menu, "ArrowLeft");
    expect(onStatusChange).toHaveBeenLastCalledWith("away");

    await key(menu, "ArrowDown");
    const theme = within(menu).getByRole("group", { name: "Theme" });
    expect(focused()).toBe(within(theme).getByRole("menuitemradio", { name: "System" }));
    await key(menu, "ArrowRight");
    expect(onThemeChange).toHaveBeenCalledWith("light");
  });

  it("closes on Escape and Tab with focus back on the trigger; a row runs after the menu closes", async () => {
    // A row's action runs as the menu closes, with focus already back on the trigger.
    const seen: boolean[] = [];
    const onSelect = vi.fn(() => seen.push(document.activeElement === trigger));
    still(<UserMenu user={USER} items={items(onSelect)} />);
    const trigger = button("Account menu, Maya Chen");
    await key(trigger, "ArrowUp");
    expectName(focused(), "Sign out");
    await key(screen.getByRole("menu"), "Escape");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(focused()).toBe(trigger);

    await key(trigger, "ArrowDown");
    await key(screen.getByRole("menu"), "Tab");
    expect(screen.queryByRole("menu")).toBeNull();

    await click(trigger);
    await click(screen.getByRole("menuitem", { name: "Settings" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([true]);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("a pointer opens it on the menu itself, without a row lit", async () => {
    still(<UserMenu user={USER} items={items()} />);
    await click(button("Account menu, Maya Chen"), { detail: 1 });
    expect(focused()).toBe(screen.getByRole("menu"));
  });

  it("shows progress while an async sign out runs, then closes", async () => {
    let finish!: () => void;
    const onSignOut = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    still(<UserMenu user={USER} onSignOut={onSignOut} />);
    await key(button("Account menu, Maya Chen"), "ArrowUp");
    const row = screen.getByRole("menuitem", { name: "Sign out" });
    await click(row);
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(row.getAttribute("aria-busy")).toBe("true");
    expectName(row, "Signing out");
    await click(row);
    expect(onSignOut).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    await flush();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("controlled: open follows the parent", async () => {
    const onOpenChange = vi.fn();
    still(<UserMenu user={USER} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("menu")).toBeTruthy();
    // A menu that starts open does not take focus.
    expect(focused()).toBe(document.body);
    await key(screen.getByRole("menu"), "Escape");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("menu")).toBeTruthy();
  });

  it("rises as a bottom sheet on phones", async () => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({ ...real(query), matches: query === "(max-width: 639px)" })) as typeof window.matchMedia;
    try {
      still(<UserMenu user={USER} items={items()} />);
      await click(button("Account menu, Maya Chen"));
      const sheet = screen.getByRole("dialog", { name: "Maya Chen" });
      expect(within(sheet).getByRole("menu")).toBeTruthy();
      expect(within(sheet).getByRole("menuitem", { name: "Profile" })).toBeTruthy();
      expect(await violations()).toEqual([]);
    } finally {
      window.matchMedia = real;
    }
  });
});

// ─── The folds: Badge and Status icon ───────────────────────────────────────────────────────────

describe("Badge (folded from the animated badge)", () => {
  it("keeps its defaults: no icon, no dot", () => {
    still(<Badge>Draft</Badge>);
    expect(screen.getByText("Draft").parentElement!.querySelector("svg")).toBeNull();
  });

  it("shows each tone's icon, a loader, and a pulse behind the dot only with motion on", () => {
    const { rerender } = moving(
      <Badge tone="success" statusIcon>
        Invoice
      </Badge>,
    );
    const badge = () => screen.getByText("Invoice").closest('[style*="--tone"]')!;
    expect(badge().querySelector("svg.lucide-check")).not.toBeNull();

    rerender(
      <MotionConfig reducedMotion="never">
        <Badge tone="success" statusIcon loading>
          Invoice
        </Badge>
      </MotionConfig>,
    );
    expect(badge().querySelector("svg.lucide-loader-circle")).not.toBeNull();

    rerender(
      <MotionConfig reducedMotion="never">
        <Badge tone="danger" pulse>
          Invoice
        </Badge>
      </MotionConfig>,
    );
    expect(badge().querySelectorAll("circle")).toHaveLength(2);

    rerender(
      <MotionConfig reducedMotion="always">
        <Badge tone="danger" pulse>
          Invoice
        </Badge>
      </MotionConfig>,
    );
    expect(badge().querySelectorAll("circle")).toHaveLength(1);
  });
});

describe("Status icon (folded from the sync status icon)", () => {
  it("names every sync state", () => {
    const { rerender } = still(<StatusIcon status="idle" />);
    for (const status of STATUS_ICON_SYNC_STATUSES) {
      rerender(
        <MotionConfig reducedMotion="always">
          <StatusIcon status={status} />
        </MotionConfig>,
      );
      expect(screen.getByRole("img", { name: `Status: ${STATUS_ICON_SYNC_LABELS[status]}` }).getAttribute("data-status")).toBe(status);
    }
  });

  it("morphs one glyph between sync states instead of swapping it", async () => {
    const { rerender } = moving(<StatusIcon status="syncing" />);
    const glyph = screen.getByRole("img").querySelector("g");
    rerender(
      <MotionConfig reducedMotion="never">
        <StatusIcon status="success" />
      </MotionConfig>,
    );
    await flush();
    expect(screen.getByRole("img", { name: "Status: Done" }).querySelector("g")).toBe(glyph);
  });

  it("is hidden when a visible label names it", () => {
    still(<StatusIcon status="error" label={null} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("Poll's own words come from labels", () => {
  it("names the group, the shares in its locale and your vote, and announces it", async () => {
    const labels = {
      poll: "Umfrage",
      votes: (count: number, text: string) => `${text} Stimmen`,
      share: "{option}: {percent}",
      voted: "Du hast für {option} gestimmt",
    };
    still(<Poll options={[{ id: "dark", label: "Dunkel", votes: 1999 }, { id: "csv", label: "CSV", votes: 1 }]} locale="de-DE" labels={labels} />);
    const group = screen.getByRole("group", { name: "Umfrage" });
    expect(group.textContent).toContain("2.000 Stimmen");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    });
    await flush();
    expect(screen.getByRole("button", { name: /^CSV: 0\s%$/ })).toBeTruthy();
    expect(group.textContent).toContain("Du hast für CSV gestimmt");
  });
});
