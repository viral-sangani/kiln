// Reading a component's catalog page for its page on the site (gallery/docs.ts).
import { describe, expect, it } from "vitest";
import { loadDoc, readDoc } from "../src/gallery/docs";

const PAGE = `# Button

Porcelain theme · Actions · component · original

A button.

\`\`\`tsx
import { Button } from "@kilnui/react/porcelain";
\`\`\`

## API

### Button

\`Button(props: ButtonProps)\`. Defaults: \`size = "md"\`.

\`\`\`ts
export interface ButtonProps {
  /** How tall it is. */
  size?: ButtonSize;
  /** Which corner, or none. */
  corner?: ButtonCorner | null;
  /** Called with the size. */
  onSize?: (size: ButtonSize) => void;
  icon: ButtonIcon;
}
\`\`\`

### Types

\`\`\`ts
export type ButtonSize = "sm" | "md";

export type ButtonCorner =
  | "top-left"
  | "top-right";

export type ButtonIcon = ReactNode | "none";
\`\`\`
`;

describe("a component's catalog page", () => {
  it("uses the chosen theme in shared code and keeps the source pointing to the implementation", async () => {
    const doc = await loadDoc("glass", "card");
    expect(doc?.importLine).toContain("@kilnui/react/glass");
    expect(doc?.example).toContain("@kilnui/react/glass");
    expect(doc?.example).not.toMatch(/porcelain/i);
    expect(await loadDoc("unknown-theme", "card")).toBeNull();
    expect(doc?.source).toContain("themes/porcelain/");
    expect(doc?.api[0].props.find((prop) => prop.name === "variant")?.doc).toContain("Liquid Glass's card");
    expect((await loadDoc("porcelain", "card"))?.api[0].props.find((prop) => prop.name === "variant")?.doc).toContain("Porcelain's card");
  });

  it("spells out a type that is only a list of choices, and leaves every other type as written", () => {
    const [button] = readDoc(PAGE).api;
    expect(button!.props.map((prop) => [prop.name, prop.type])).toEqual([
      ["size", '"sm" | "md"'],
      ["corner", '"top-left" | "top-right" | null'],
      ["onSize", "(size: ButtonSize) => void"],
      ["icon", "ButtonIcon"],
    ]);
    expect(button!.props[0]).toMatchObject({ required: false, defaultValue: '"md"', doc: "How tall it is." });
  });
});
