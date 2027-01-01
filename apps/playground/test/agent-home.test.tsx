import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig, motionValue } from "motion/react";
import { createRef, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AccessRequest, ActionLog, Amount, ConnectionStack, DotTally, DotWaveform } from "@kilnui/react/porcelain";
import { AgentHome } from "@kilnui/react/porcelain/blocks";
import AgentHomeDemo from "../src/demos/porcelain/blocks/agent-home";
import { violations } from "./axe";

const still = (children: ReactNode) => <MotionConfig reducedMotion="always">{children}</MotionConfig>;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const view = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const scopes = [{ id: "sales", label: "See sales", required: true }, { id: "pay", label: "Pay suppliers" }];
const durations = [{ value: "hour", label: "Hour" }, { value: "day", label: "Day" }];

describe("Access request", () => {
  it("keeps required permissions, drops unknown ids and submits the duration selected by keyboard", async () => {
    const grant = vi.fn();
    const changed = vi.fn();
    const { container } = render(still(
      <AccessRequest title="Connect?" scopes={scopes} defaultValue={["missing"]} onValueChange={changed} durations={durations} onAllow={grant} />,
    ));
    const required = screen.getByRole("switch", { name: "See sales" });
    expect(required.hasAttribute("disabled")).toBe(true);
    expect(required.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("switch", { name: "Pay suppliers" }));
    expect(changed).toHaveBeenCalledWith(["sales", "pay"]);
    fireEvent.keyDown(screen.getByRole("radio", { name: "Hour" }), { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Day" }));
    fireEvent.click(button("Allow"));
    expect(grant).toHaveBeenCalledWith({ scopes: ["sales", "pay"], duration: "day" });
    expect(await violations(container)).toEqual([]);
  });

  it("does not grant an empty or unconfirmed selection, or send a duration no longer offered", () => {
    const grant = vi.fn();
    const deny = vi.fn();
    const props = { title: "Connect?", scopes: scopes.slice(1), onDeny: deny, onAllow: grant, duration: "day" };
    const { rerender } = render(still(<AccessRequest {...props} value={[]} durations={durations} />));
    fireEvent.click(screen.getByRole("switch"));
    expect(button("Allow").hasAttribute("disabled")).toBe(true);
    fireEvent.click(button("Not now"));
    expect(deny).toHaveBeenCalledTimes(1);
    expect(grant).not.toHaveBeenCalled();
    rerender(still(<AccessRequest {...props} value={["pay"]} durations={durations.slice(0, 1)} />));
    fireEvent.click(button("Allow"));
    expect(grant).toHaveBeenCalledWith({ scopes: ["pay"], duration: "hour" });
  });
});

describe("Agent home", () => {
  it("leaves the app disconnected after denial and opens a fresh permission sheet next time", async () => {
    const { container } = render(still(<AgentHomeDemo />));
    const connect = button("Connect Till");
    connect.focus();
    fireEvent.click(connect);
    const sheet = await screen.findByRole("dialog", { name: "Connect Till" });
    fireEvent.click(within(sheet).getByRole("switch", { name: "Pay saved suppliers" }));
    expect(await violations(container)).toEqual([]);
    fireEvent.click(button("Not now"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(connect);
    fireEvent.click(connect);
    expect((await screen.findByRole("switch", { name: "Pay saved suppliers" })).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(button("Allow"));
    await screen.findByRole("button", { name: /disconnect Till/ });
    expect(screen.getByText("4 of 4 connected")).toBeTruthy();
  });

  it("carries a keyboard payment across screens, undoes it, and blocks controls while locked", async () => {
    const { container } = render(still(<AgentHomeDemo />));
    fireEvent.click(button("Connect Till"));
    fireEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    view("Ask");
    fireEvent.click(button("Start listening"));
    const pay = await screen.findByRole("button", { name: "Slide to pay" }, { timeout: 3000 });
    fireEvent.keyDown(pay, { key: "Enter" });
    expect(pay.getAttribute("aria-disabled")).toBe("true");
    view("Apps");
    view("Ask");
    expect(button("Slide to pay").getAttribute("aria-disabled")).toBe("true");
    view("Today");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("312.5");
    fireEvent.click(button(/Undo Paid Fernhill/));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    expect(document.activeElement?.textContent).toBe("Undone");
    expect(await violations(container)).toEqual([]);
    fireEvent.click(button("Lock all"));
    view("Apps");
    expect(button(/disconnect Till/).hasAttribute("disabled")).toBe(true);
    view("Ask");
    expect(screen.queryByRole("button", { name: "Start listening" })).toBeNull();
    fireEvent.click(button("Unlock"));
    view("Today");
    expect(screen.getByText("Undone")).toBeTruthy();
  });

  it("stops listening on keyboard navigation and honours a controlled connection", () => {
    const mic = vi.fn();
    const connect = vi.fn();
    const items = [{ id: "mail", name: "Mail", color: "var(--kiln-on-spotlight)" }];
    const { unmount } = render(still(<ConnectionStack items={items} value={[]} onConnect={connect} />));
    fireEvent.click(button("Connect Mail"));
    expect(connect).toHaveBeenCalledWith("mail");
    expect(button("Connect Mail")).toBeTruthy();
    unmount();
    render(still(<AgentHome apps={items} log={[]} plannedCount={3} defaultView="ask" onListeningChange={mic} />));
    fireEvent.click(button("Start listening"));
    expect(button("Stop listening")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("radio", { name: "Ask" }), { key: "ArrowRight" });
    expect(mic.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByText("Nothing yet today")).toBeTruthy();
  });
});

it("announces an undo only after its owner accepts the change, without opening the row", () => {
  const select = vi.fn();
  const undo = vi.fn();
  const props = { items: [{ id: "a", title: "Sent reply", undoable: true, onSelect: select }], onUndo: undo };
  const { rerender } = render(<ActionLog {...props} undone={[]} />);
  fireEvent.click(button("Undo Sent reply"));
  expect(undo).toHaveBeenCalledWith("a");
  expect(select).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toBe("");
  rerender(<ActionLog {...props} undone={["a"]} />);
  expect(screen.getByRole("status").textContent).toContain("Sent reply");
});

it("reads one locale-formatted amount and marks the latest completed dot within the total", () => {
  const { container } = render(still(<><Amount value={312.5} currency="EUR" locale="de-DE" /><DotTally label="Orders" value={9} total={4} /></>));
  expect(container.querySelector(".sr-only")?.textContent).toBe("312,50\u00a0€");
  const tally = screen.getByRole("img", { name: "Orders: 4 of 4" });
  expect(tally.children).toHaveLength(4);
  expect(tally.lastElementChild?.getAttribute("data-state")).toBe("latest");
});

it("renders input levels without a running animation and collapses to a baseline when paused", () => {
  const ref = createRef<HTMLDivElement>();
  const level = motionValue(0);
  const { rerender } = render(still(<DotWaveform ref={ref} level={level} aria-label="Voice" />));
  expect(ref.current).toBe(screen.getByRole("img", { name: "Voice" }));
  const heights = () => Array.from(ref.current!.children, (node) => (node as HTMLElement).style.height);
  act(() => level.set(1));
  expect(new Set(heights()).size).toBeGreaterThan(1);
  rerender(still(<DotWaveform ref={ref} levels={[-2, 0.5, 2]} rows={8} />));
  expect(heights()).toEqual(["7px", "28px", "56px"]);
  rerender(still(<DotWaveform ref={ref} active={false} levels={[1, 1]} rows={8} />));
  expect(heights()).toEqual(["7px", "7px"]);
});
