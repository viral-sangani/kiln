// The micro-actions: toggles that keep their name and report aria-pressed, buttons that run a task and say how it went,
// the share fan's keys and Escape (inside a Dialog too), Add to cart's hand-off of focus, Resend's own clock, Back to
// top and the click burst. axe runs on the states the mount test never reaches.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AddToCart,
  BackToTop,
  Button,
  Checkbox,
  ClapButton,
  ClickBurst,
  Dialog,
  DownloadButton,
  FollowButton,
  IconToggle,
  LikeButton,
  RefreshButton,
  ResendButton,
  SendButton,
  ShareButton,
  UpvoteButton,
} from "@kilnui/react/porcelain";
import { Archive, Trash2 } from "lucide-react";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const moving = (ui: ReactNode) => render(<MotionConfig reducedMotion="never">{ui}</MotionConfig>);
/** Motion and the components settle in a microtask or the next frame. */
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
const click = async (el: Element, init?: MouseEventInit) => {
  await act(async () => {
    fireEvent.click(el, init);
  });
  await flush();
};
const keyDown = async (el: Element, key: string) => {
  await act(async () => {
    fireEvent.keyDown(el, { key });
  });
  await flush();
};
/** Escape as the browser sends it to the focused element; returns whether something cancelled it. */
const escape = async () => {
  const target = document.activeElement ?? document.body;
  const down = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  await act(async () => {
    target.dispatchEvent(down);
    target.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true }));
  });
  await flush();
  return down.defaultPrevented;
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const description = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");
const status = () => screen.getAllByRole("status").map((s) => s.textContent?.trim() ?? "").join(" | ");
/** A promise the test settles by hand. */
function deferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

afterEach(() => vi.restoreAllMocks());

describe("Toggles keep their name and report aria-pressed", () => {
  it("Like button: uncontrolled, the count adds the viewer's like and is read as the description", async () => {
    still(<LikeButton count={41} describeCount={(n) => `${n} likes`} />);
    const like = button("Like");
    expect(like.getAttribute("aria-pressed")).toBe("false");
    expect(description(like)).toBe("41 likes");
    await click(like);
    expect(button("Like").getAttribute("aria-pressed")).toBe("true");
    expect(description(like)).toBe("42 likes");
    expect(like.textContent).toContain("42");
  });

  it("Like button: writes its count in the caller's locale", () => {
    still(<LikeButton count={1284} locale="de-DE" />);
    expect(button("Like").textContent).toContain("1.284");
  });

  it("Like button: controlled, it reports the change and waits for the new value", async () => {
    const onLikedChange = vi.fn();
    const { rerender } = still(<LikeButton liked={false} onLikedChange={onLikedChange} aria-label="Like comment" />);
    await click(button("Like comment"));
    expect(onLikedChange).toHaveBeenCalledWith(true);
    expect(button("Like comment").getAttribute("aria-pressed")).toBe("false");
    rerender(
      <MotionConfig reducedMotion="always">
        <LikeButton liked onLikedChange={onLikedChange} aria-label="Like comment" />
      </MotionConfig>,
    );
    expect(button("Like comment").getAttribute("aria-pressed")).toBe("true");
  });

  it("Icon toggle: the name stays put while the words change, for every ready-made icon", async () => {
    still(
      <>
        <IconToggle icon="bookmark" showLabel />
        <IconToggle icon="pin" showLabel label="Pin to top" pressedLabel="Pinned to top" />
        <IconToggle icon="lock" showLabel defaultPressed label="Lock budget" pressedLabel="Budget locked" />
      </>,
    );
    const save = button("Save");
    const pin = button("Pin to top");
    const lock = button("Lock budget");
    expect(lock.getAttribute("aria-pressed")).toBe("true");
    expect(lock.textContent).toContain("Budget locked");
    await click(save);
    await click(pin);
    await click(lock);
    expect(save.getAttribute("aria-pressed")).toBe("true");
    expect(save.textContent).toContain("Saved");
    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(lock.getAttribute("aria-pressed")).toBe("false");
    expect(lock.textContent).toContain("Lock budget");
    expect(button("Save")).toBe(save);
  });

  it("Icon toggle: icon-only ones keep a name and pass axe, with ready-made icons and your own pair", async () => {
    const { container } = still(
      <>
        <IconToggle icon="bookmark" aria-label="Save Lemon tart" defaultPressed />
        <IconToggle icon="pin" aria-label="Pin Shopping list" />
        <IconToggle icon="lock" label="Lock servings" />
        <IconToggle icon="mute" defaultPressed aria-label="Mute timer" />
        <IconToggle icon={{ off: <Archive />, on: <Trash2 /> }} label="Star recipe" />
      </>,
    );
    expect(button("Save Lemon tart").getAttribute("aria-pressed")).toBe("true");
    expect(button("Pin Shopping list").getAttribute("aria-pressed")).toBe("false");
    expect(button("Lock servings").getAttribute("aria-pressed")).toBe("false");
    expect(button("Mute timer").getAttribute("aria-pressed")).toBe("true");
    await click(button("Star recipe"));
    expect(button("Star recipe").getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("Icon toggle: controlled, it reports the change and waits for the new value; a caller's ref reaches the button", async () => {
    const onPressedChange = vi.fn();
    const ref = { current: null as HTMLButtonElement | null };
    still(<IconToggle ref={ref} icon="mute" pressed onPressedChange={onPressedChange} aria-label="Mute video" />);
    await click(button("Mute video"));
    expect(onPressedChange).toHaveBeenCalledWith(false);
    expect(button("Mute video").getAttribute("aria-pressed")).toBe("true");
    expect(ref.current).toBe(button("Mute video"));
  });

  it("Upvote button: the vote adds one to the count, and taking it back removes it", async () => {
    const onVotedChange = vi.fn();
    still(<UpvoteButton count={412} aria-label="Upvote Tidewater" describeCount={(n) => `${n} votes`} onVotedChange={onVotedChange} />);
    const vote = button("Upvote Tidewater");
    expect(description(vote)).toBe("412 votes");
    await click(vote);
    expect(vote.getAttribute("aria-pressed")).toBe("true");
    expect(description(vote)).toBe("413 votes");
    await click(vote);
    expect(description(vote)).toBe("412 votes");
    expect(onVotedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("Follow button: with reduced motion it follows at once, and pressing again unfollows", async () => {
    const onFollowingChange = vi.fn();
    still(<FollowButton aria-label="Follow Maya Okafor" onFollowingChange={onFollowingChange} />);
    const follow = button("Follow Maya Okafor");
    await click(follow);
    expect(follow.getAttribute("aria-pressed")).toBe("true");
    expect(follow.textContent).toContain("Following");
    await click(follow);
    expect(follow.getAttribute("aria-pressed")).toBe("false");
    expect(onFollowingChange.mock.calls).toEqual([[true], [false]]);
  });

  it("Follow button: with motion it shows its working beat first, then follows", async () => {
    const onFollowingChange = vi.fn();
    moving(<FollowButton onFollowingChange={onFollowingChange} />);
    const follow = button("Follow");
    await click(follow);
    expect(follow.getAttribute("aria-busy")).toBe("true");
    await waitFor(() => expect(follow.getAttribute("aria-pressed")).toBe("true"), { timeout: 2500 });
    expect(onFollowingChange).toHaveBeenCalledWith(true);
  });
});

describe("Clap button", () => {
  it("counts the viewer's claps on top of the total, and stops at the cap with one announcement", async () => {
    const onClapsChange = vi.fn();
    const onCountChange = vi.fn();
    still(
      <ClapButton
        defaultCount={1204}
        maxClaps={2}
        onClapsChange={onClapsChange}
        onCountChange={onCountChange}
        describeCount={(count, mine) => `${count} claps, ${mine} from you`}
        maxLabel={(max) => `That is the most you can give: ${max}`}
      />,
    );
    const clap = button("Clap");
    expect(description(clap)).toBe("1204 claps, 0 from you");
    await click(clap);
    await click(clap);
    await click(clap);
    expect(description(clap)).toBe("1206 claps, 2 from you");
    expect(onClapsChange.mock.calls).toEqual([[1], [2]]);
    expect(onCountChange.mock.calls).toEqual([[1205], [1206]]);
    expect(status()).toContain("That is the most you can give: 2");
  });

  it("controlled: it reports each clap and shows the values it is given", async () => {
    const onClapsChange = vi.fn();
    still(<ClapButton count={10} claps={3} onClapsChange={onClapsChange} describeCount={(count, mine) => `${count} claps, ${mine} from you`} />);
    await click(button("Clap"));
    expect(onClapsChange).toHaveBeenCalledWith(4);
    expect(description(button("Clap"))).toBe("10 claps, 3 from you");
  });
});

describe("Share button", () => {
  it("opens from the keyboard onto its first option, walks with the arrows, and Escape closes it back to the trigger", async () => {
    const { container } = still(<ShareButton label="Share report" />);
    const trigger = button("Share report");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    await act(async () => trigger.focus());
    // A click from the keyboard has no pointer position: detail 0.
    await click(trigger, { detail: 0 });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const group = screen.getByRole("group", { name: "Share report options" });
    expect(trigger.getAttribute("aria-controls")).toBe(group.id);
    const options = within(group).getAllByRole("button");
    expect(options.map((o) => o.getAttribute("aria-label") ?? o.textContent)).toEqual(["Copy link", "Email", "Message"]);
    await waitFor(() => expect(document.activeElement).toBe(options[0]));
    expect(await violations(container)).toEqual([]);

    await keyDown(options[0]!, "ArrowRight");
    expect(document.activeElement).toBe(options[1]);
    await keyDown(options[1]!, "End");
    expect(document.activeElement).toBe(options[2]);
    await keyDown(options[2]!, "ArrowRight");
    expect(document.activeElement).toBe(options[0]);
    await keyDown(options[0]!, "ArrowLeft");
    expect(document.activeElement).toBe(options[2]);

    expect(await escape()).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
    await waitFor(() => expect(screen.queryByRole("group")).toBeNull());
  });

  it("runs the picked option, announces it, and folds away", async () => {
    const onAction = vi.fn(() => Promise.resolve());
    const onOpenChange = vi.fn();
    still(<ShareButton onAction={onAction} onOpenChange={onOpenChange} />);
    await click(button("Share"));
    const copy = within(screen.getByRole("group", { name: "Share options" })).getByRole("button", { name: "Copy link" });
    await click(copy);
    expect(onAction).toHaveBeenCalledWith("copy");
    await waitFor(() => expect(status()).toContain("Copied"));
    await waitFor(() => expect(button("Share").getAttribute("aria-expanded")).toBe("false"), { timeout: 2500 });
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("stays open when the option's work fails", async () => {
    still(<ShareButton onAction={() => Promise.reject(new Error("offline"))} />);
    await click(button("Share"));
    await click(within(screen.getByRole("group")).getByRole("button", { name: "Email" }));
    expect(button("Share").getAttribute("aria-expanded")).toBe("true");
    expect(status()).not.toContain("Copied");
  });

  it("controlled: open comes from the caller", async () => {
    const onOpenChange = vi.fn();
    still(<ShareButton open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("group", { name: "Share options" })).toBeTruthy();
    await click(button("Share"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("group", { name: "Share options" })).toBeTruthy();
  });

  it("inside a Dialog, Escape closes only the fan; the next Escape closes the dialog", async () => {
    still(
      <Dialog trigger={<Button>Edit post</Button>} title="Edit post">
        <ShareButton />
      </Dialog>,
    );
    const opener = button("Edit post");
    await act(async () => opener.focus());
    await click(opener);
    const modal = screen.getByRole("dialog", { name: "Edit post" });
    const trigger = within(modal).getByRole("button", { name: "Share" });
    await act(async () => trigger.focus());
    await click(trigger, { detail: 0 });
    const group = screen.getByRole("group", { name: "Share options" });
    expect(modal.contains(group)).toBe(true);
    expect(await violations()).toEqual([]);

    expect(await escape()).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(modal.hasAttribute("open")).toBe(true);
    expect(document.activeElement).toBe(trigger);

    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit post" })).toBeNull());
  });
});

describe("Buttons that run a task", () => {
  it("Send button: busy while the promise runs, a second press does nothing, then it says Sent", async () => {
    const work = deferred();
    const onSend = vi.fn(() => work.promise);
    still(<SendButton onSend={onSend} />);
    const send = button("Send");
    await click(send);
    expect(send.getAttribute("aria-busy")).toBe("true");
    expect(send.getAttribute("aria-disabled")).toBe("true");
    await click(send);
    expect(onSend).toHaveBeenCalledTimes(1);
    await act(async () => work.resolve());
    await waitFor(() => expect(status()).toContain("Sent"), { timeout: 2500 });
    expect(send.textContent).toContain("Sent");
    await waitFor(() => expect(send.hasAttribute("aria-busy")).toBe(false));
  });

  it("Send button: controlled, the parent shows Sending, takes it back on failure, and Sent is announced only when it says so", async () => {
    const onStatusChange = vi.fn();
    const view = (status: "idle" | "busy" | "done") => (
      <MotionConfig reducedMotion="always">
        <SendButton status={status} onStatusChange={onStatusChange} label="Send recipe" sentLabel="Recipe sent" />
      </MotionConfig>
    );
    const { rerender } = render(view("idle"));
    await click(button("Send recipe"));
    expect(onStatusChange).toHaveBeenCalledWith("busy");
    rerender(view("busy"));
    expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
    rerender(view("idle"));
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(button("Send recipe").hasAttribute("aria-busy")).toBe(false);
    expect(status()).not.toContain("Recipe sent");
    rerender(view("done"));
    await waitFor(() => expect(status()).toContain("Recipe sent"));
  });

  it("Send button: keeps room for its widest word, hidden from screen readers, so the row never shifts", () => {
    still(<SendButton label="Send recipe" sendingLabel="Sending" sentLabel="Sent to Ana" />);
    const send = button("Send recipe");
    const sizers = [...send.querySelectorAll<HTMLElement>("[aria-hidden]")].filter((el) => el.style.visibility === "hidden");
    expect(sizers.map((el) => el.textContent)).toEqual(expect.arrayContaining(["Send recipe", "Sending", "Sent to Ana"]));
  });

  it("Send button: a failed send goes back to Send without saying Sent", async () => {
    const work = deferred();
    still(<SendButton onSend={() => work.promise} />);
    const send = button("Send");
    await click(send);
    await act(async () => {
      work.reject(new Error("offline"));
      await work.promise.catch(() => {});
    });
    await waitFor(() => expect(send.hasAttribute("aria-busy")).toBe(false), { timeout: 2500 });
    expect(status()).not.toContain("Sent");
    expect(send.textContent).toContain("Send");
  });

  it("Download button: a progress bar follows the reported progress, then it says Downloaded", async () => {
    let report: (progress: number) => void = () => {};
    const work = deferred();
    const { container } = still(
      <DownloadButton
        label="Download PDF"
        onDownload={(r) => {
          report = r;
          return work.promise;
        }}
      />,
    );
    await click(button("Download PDF"));
    const bar = screen.getByRole("progressbar", { name: "Download progress" });
    expect(bar.getAttribute("aria-valuenow")).toBe("0");
    await act(async () => report(0.5));
    await flush();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
    expect(await violations(container)).toEqual([]);
    await act(async () => work.resolve());
    await waitFor(() => expect(status()).toContain("Downloaded"), { timeout: 2500 });
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("Refresh button: busy while it reloads, then it says Updated", async () => {
    const work = deferred();
    still(<RefreshButton onRefresh={() => work.promise} />);
    const refresh = button("Refresh");
    await click(refresh);
    expect(refresh.getAttribute("aria-busy")).toBe("true");
    await act(async () => work.resolve());
    await waitFor(() => expect(status()).toContain("Updated"), { timeout: 2500 });
  });
});

describe("Add to cart", () => {
  it("hands focus to the stepper once added, and back to the button when the last one is removed", async () => {
    const onQuantityChange = vi.fn();
    const { container } = still(<AddToCart onQuantityChange={onQuantityChange} max={3} />);
    await act(async () => button("Add to cart").focus());
    await click(button("Add to cart"));
    const stepper = await screen.findByRole("spinbutton", { name: "Quantity" });
    expect(stepper.getAttribute("aria-valuenow")).toBe("1");
    await waitFor(() => expect(document.activeElement).toBe(stepper));
    expect(await violations(container)).toEqual([]);

    await keyDown(stepper, "ArrowUp");
    expect(stepper.getAttribute("aria-valuenow")).toBe("2");
    await keyDown(stepper, "ArrowDown");
    await keyDown(stepper, "ArrowDown");
    expect(stepper.getAttribute("aria-valuenow")).toBe("1");
    await click(button("Remove item"), { detail: 0 });
    const add = await screen.findByRole("button", { name: "Add to cart" });
    await waitFor(() => expect(document.activeElement).toBe(add));
    expect(onQuantityChange.mock.calls).toEqual([[1], [2], [1], [0]]);
  });

  it("controlled: shows the stepper for the quantity it is given", () => {
    still(<AddToCart quantity={4} quantityLabel="Mugs in cart" />);
    expect(screen.getByRole("spinbutton", { name: "Mugs in cart" }).getAttribute("aria-valuenow")).toBe("4");
    expect(screen.queryByRole("button", { name: "Add to cart" })).toBeNull();
  });
});

describe("Resend button", () => {
  // On the real clock: fake timers would also stand in for jsdom's animation frames and stall them for later tests.
  it("waits out its cooldown, wakes up, sends, then starts the cooldown again", async () => {
    const work = deferred();
    const onResend = vi.fn(() => work.promise);
    const onAvailable = vi.fn();
    still(<ResendButton seconds={1} onResend={onResend} onAvailable={onAvailable} />);
    const resend = button("Resend code");
    expect(resend.getAttribute("aria-disabled")).toBe("true");
    expect(description(resend)).toBe("Available in 0:01");
    // Pressing during the cooldown does nothing.
    await click(resend);
    expect(onResend).not.toHaveBeenCalled();

    await waitFor(() => expect(resend.hasAttribute("aria-disabled")).toBe(false), { timeout: 3000 });
    expect(onAvailable).toHaveBeenCalledTimes(1);
    expect(status()).toContain("You can resend the code now");

    await click(resend);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(resend.getAttribute("aria-busy")).toBe("true");
    await act(async () => work.resolve());
    await waitFor(() => expect(status()).toContain("Code sent"), { timeout: 2000 });
    expect(resend.textContent).toContain("Code sent");
    await waitFor(() => expect(resend.getAttribute("data-state")).toBe("cooling"), { timeout: 3000 });
    expect(resend.getAttribute("aria-disabled")).toBe("true");
    expect(description(resend)).toBe("Available in 0:01");
  });

  it("passes axe during its cooldown", async () => {
    // axe waits on timers of its own, so this one runs on the real clock.
    const { container } = still(<ResendButton seconds={30} cooldownLabel="Try again in {time}" waitLabel="You can ask again in {time}" />);
    const resend = button("Resend code");
    expect(description(resend)).toBe("You can ask again in 0:30");
    expect(resend.textContent).toContain("Try again in");
    expect(await violations(container)).toEqual([]);
  });

  it("can start ready, and a failed send leaves it ready", async () => {
    still(<ResendButton startOnMount={false} onResend={() => Promise.reject(new Error("offline"))} />);
    const resend = button("Resend code");
    expect(resend.hasAttribute("aria-disabled")).toBe(false);
    await click(resend);
    await waitFor(() => expect(resend.getAttribute("data-state")).toBe("ready"));
    expect(status()).not.toContain("Code sent");
  });
});

describe("Back to top", () => {
  const scrollY = Object.getOwnPropertyDescriptor(window, "scrollY");
  afterEach(() => {
    if (scrollY) Object.defineProperty(window, "scrollY", scrollY);
  });

  it("stays away near the top of the page", () => {
    still(<BackToTop />);
    expect(screen.queryByRole("button", { name: "Back to top" })).toBeNull();
  });

  it("shows once the page is past the threshold, and scrolls the page back up", async () => {
    Object.defineProperty(window, "scrollY", { value: 900, configurable: true });
    const scrollTo = vi.spyOn(window, "scrollTo");
    const onClick = vi.fn();
    const { container } = still(<BackToTop threshold={300} onClick={onClick} />);
    const top = await screen.findByRole("button", { name: "Back to top" });
    expect(await violations(container)).toEqual([]);
    await click(top);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });

  it("scrolls its own box when given one, and a caller can cancel the press", async () => {
    function Log({ cancel }: { cancel?: boolean }) {
      const box = useRef<HTMLDivElement>(null);
      return (
        <div>
          <div ref={box} data-testid="box" />
          <BackToTop target={box} threshold={-1} label="Back to the latest messages" tooltip={false} onClick={(e) => cancel && e.preventDefault()} />
        </div>
      );
    }
    const { unmount } = still(<Log />);
    const box = screen.getByTestId("box");
    const boxScroll = vi.fn();
    box.scrollTo = boxScroll as typeof box.scrollTo;
    await click(await screen.findByRole("button", { name: "Back to the latest messages" }));
    expect(boxScroll).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    unmount();

    still(<Log cancel />);
    const other = screen.getByTestId("box");
    const otherScroll = vi.fn();
    other.scrollTo = otherScroll as typeof other.scrollTo;
    await click(await screen.findByRole("button", { name: "Back to the latest messages" }));
    expect(otherScroll).not.toHaveBeenCalled();
  });
});

describe("Click burst", () => {
  const pieces = (container: HTMLElement) => container.querySelectorAll('[data-slot="click-burst"] > span > span').length;

  it("bursts from a click on the control inside, hidden from assistive technology, and passes axe", async () => {
    const onClick = vi.fn();
    const { container } = moving(
      <ClickBurst count={9}>
        <Button onClick={onClick}>Mark done</Button>
      </ClickBurst>,
    );
    await click(button("Mark done"), { detail: 1, clientX: 4, clientY: 4 });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(pieces(container)).toBe(9);
    expect(container.querySelector('[data-slot="click-burst"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("bursts once for a click on a checkbox's label, not again for the click the label passes on", async () => {
    function Task() {
      const [done, setDone] = useState(false);
      return (
        <ClickBurst enabled={!done} count={6}>
          <Checkbox label="Send the Q3 invoices" checked={done} onCheckedChange={setDone} />
        </ClickBurst>
      );
    }
    const { container } = moving(<Task />);
    await click(screen.getByText("Send the Q3 invoices"), { detail: 1 });
    expect(screen.getByRole("checkbox", { name: "Send the Q3 invoices" })).toHaveProperty("checked", true);
    expect(pieces(container)).toBe(6);
    // Unchecking does not burst.
    await click(screen.getByRole("checkbox"), { detail: 1 });
    expect(pieces(container)).toBe(6);
  });

  it("draws nothing with reduced motion or when turned off", async () => {
    const { container } = still(
      <ClickBurst>
        <Button>Save</Button>
      </ClickBurst>,
    );
    await click(button("Save"));
    expect(pieces(container)).toBe(0);
    const off = moving(
      <ClickBurst enabled={false}>
        <Button>Archive</Button>
      </ClickBurst>,
    );
    await click(button("Archive"));
    expect(pieces(off.container)).toBe(0);
  });
});

describe("Micro-actions' words come from labels", () => {
  it("Clap button: its name, the claps it describes and the cap it announces", async () => {
    still(
      <ClapButton
        defaultCount={1204}
        maxClaps={1}
        locale="de-DE"
        labels={{ clap: "Applaudieren", count: (total, mine, totalText, mineText) => `${totalText} Mal, ${mine ? `${mineText} von dir` : "noch keins von dir"}`, max: "Mehr geht nicht: {max}" }}
      />,
    );
    const clap = button("Applaudieren");
    expect(description(clap)).toBe("1.204 Mal, noch keins von dir");
    await click(clap);
    await click(clap);
    expect(description(clap)).toBe("1.205 Mal, 1 von dir");
    expect(status()).toContain("Mehr geht nicht: 1");
  });

  it("Icon toggle: the ready-made icons' words, off and on, and a custom icon's fallback name", async () => {
    still(
      <>
        <IconToggle icon="bookmark" showLabel labels={{ save: "Merken", saved: "Gemerkt" }} />
        <IconToggle icon={{ off: <Archive />, on: <Archive /> }} labels={{ toggle: "Umschalten" }} />
      </>,
    );
    const save = button("Merken");
    expect(save.textContent).toContain("Merken");
    await click(save);
    expect(save.getAttribute("aria-pressed")).toBe("true");
    expect(save.textContent).toContain("Gemerkt");
    expect(button("Umschalten")).toBeTruthy();
  });

  it("Share button: the open fan's name", async () => {
    still(<ShareButton label="Teilen" labels={{ options: "Optionen zum {label}" }} />);
    await click(button("Teilen"));
    expect(screen.getByRole("group", { name: "Optionen zum Teilen" })).toBeTruthy();
  });
});
