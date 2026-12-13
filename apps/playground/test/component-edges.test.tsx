// Edge cases found while the components were being built on: each one failed before its fix.
import { render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Button, Textarea, Tooltip } from "@kiln/ui/porcelain";

describe("component edge cases", () => {
  it("an icon Button with a screen-reader-only label has no label box to take a gap", () => {
    render(
      <Button leadingIcon={<Plus />}>
        <span className="sr-only">Add a row</span>
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Add a row" });
    expect(button.querySelector(":scope > span.sr-only")).toBeTruthy();
  });

  it("an auto-growing Textarea that is not laid out keeps its rows", () => {
    // jsdom, like a closed dialog, gives a scrollHeight of 0.
    render(<Textarea aria-label="Note" minRows={3} defaultValue="Call back on Friday" />);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").style.height).toBe("auto");
  });

  it("a Tooltip's wrapper takes the position its className gives it", () => {
    render(
      <Tooltip content="Copy link" className="absolute right-2 top-2">
        <button type="button">Copy</button>
      </Tooltip>,
    );
    const wrapper = screen.getByRole("button", { name: "Copy" }).parentElement!;
    expect(wrapper.className).toContain("absolute");
    expect(wrapper.className.split(" ")).not.toContain("relative");
  });
});
