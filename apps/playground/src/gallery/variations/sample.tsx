"use client";

import type { LucideIcon } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import type { ThemeDemos } from "../../demos";

type IconSlot = "leadingIcon" | "trailingIcon" | "icon";

/** Check each preset against the component's own props. An icon is named once, for both JSX and its import. */
export type Treatment<Props = Record<string, string | boolean>, Icon = string> = {
  name: string;
  props: { [K in keyof Props]?: K extends IconSlot ? Icon : Extract<Props[K], string | boolean> };
};

export interface Collection {
  /** The same Kiln implementation the gallery renders under the stage's theme. */
  component: ComponentType;
  /** Its named export, also used to keep each component’s favourites separate. */
  name: string;
  /** The starting text, also used when the editor is blank. */
  defaultLabel: string;
  /** In grid order, with a unique, stable name per style. */
  choices: Treatment[];
  /** Only the Lucide icons used by this collection, keyed by export name. */
  icons: Record<string, LucideIcon>;
  /** Where a field takes its label. Other components take it as children. */
  labelProp?: string;
}

/** Ordinary labels read as JSX. Braces, quotes, entities and tags stay literal even after pasting the example. */
function text(value: string, attribute = false) {
  if (/[<>{}&"\\\r\n]/.test(value)) return `{${JSON.stringify(value)}}`;
  return attribute ? `"${value}"` : value;
}

/** Turn the same preset into a Kiln element and a complete, copyable TSX file. */
export function sample({ component: Component, name, labelProp, icons }: Collection, choice: Treatment, label: string, theme: ThemeDemos) {
  const props: Record<string, ReactNode> = {};
  const attrs: string[] = [];
  const imports = new Set<string>();
  for (const [key, value] of Object.entries(choice.props)) {
    if (value === undefined) continue;
    if (typeof value === "string" && (key === "leadingIcon" || key === "trailingIcon" || key === "icon")) {
      const Icon = icons[value];
      props[key] = <Icon />;
      imports.add(value);
      attrs.push(`${key}={<${value} />}`);
    } else {
      props[key] = value;
      attrs.push(typeof value === "string" ? `${key}=${text(value, true)}` : value ? key : `${key}={false}`);
    }
  }
  if (labelProp) {
    props[labelProp] = label;
    attrs.unshift(`${labelProp}=${text(label, true)}`);
  } else {
    props.children = <span className="truncate">{label}</span>;
  }
  const path = `@kilnui/react/${theme.id}`;
  const wrapper = theme.meta.wrapper;
  const tag = [name, ...attrs].join(" ");
  const open = tag.length > 80
    ? `<${name}\n      ${attrs.join("\n      ")}\n    ${labelProp ? "/>" : ">"}`
    : `<${tag}${labelProp ? " />" : ">"}`;
  const lines = [
    '"use client";',
    "",
    ...(wrapper ? [`// Wrap the app once in <${wrapper}> at the root.\n// import { ${wrapper} } from "${path}";`] : []),
    `import { ${name} } from "${path}";`,
    ...(imports.size ? [`import { ${[...imports].join(", ")} } from "lucide-react";`] : []),
    "",
    `export default function ${name}Example() {`,
    "  return (",
    `    ${open}`,
    ...(labelProp ? [] : [`      <span className="truncate">${text(label)}</span>`, `    </${name}>`]),
    "  );",
    "}",
  ];
  return { element: <Component {...props} />, code: lines.join("\n") };
}
