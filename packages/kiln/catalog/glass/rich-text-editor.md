# Rich text editor

Liquid Glass theme · Text entry · primitive · ported from Arc (MIT)

A small WYSIWYG editor with a formatting toolbar, Markdown shortcuts and clean HTML or Markdown output.

```tsx
import { RichTextEditor } from "@kilnui/react/glass";
```

Search words: WYSIWYG, text editor, contenteditable, formatting toolbar, markdown editor, rich text.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { RichTextEditor } from "@kilnui/react/glass";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const SERVICE_NOTES = `## Repair R-4821, Surly Long Haul Trucker

Drivetrain was **badly worn**: chain at 0.75 % stretch, cassette _skipping_ on the 15.

- Replaced chain and cassette
- Bled the rear brake, new pads front and rear`;

export default function RichTextEditorDemo() {
  const [saved, setSaved] = useState<{ words: number; markdown: number } | null>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <RichTextEditor
        label="Service notes"
        defaultMarkdown={SERVICE_NOTES}
        placeholder="What was done to the bike"
        minRows={7}
        hint="Markdown works as you type: **bold**, - list, # heading."
        onValueChange={(_, details) => setSaved({ words: details.text.split(/\s+/).filter(Boolean).length, markdown: details.markdown.length })}
      />
      <p role="status" className="text-label text-ink-muted">
        {saved ? `${count(saved.words, "word", "words")}, saved as ${saved.markdown} characters of Markdown` : "Up to date"}
      </p>
    </div>
  );
}
```

## API

### RichTextEditor

A light rich text editor on contentEditable. Markdown shortcuts as you type, a toolbar with keyboard shortcuts, its own
undo history, clean pasting, and HTML plus Markdown output. No dependencies beyond Motion and icons.

Limits: bold, italic and strikethrough use the browser's `execCommand`, which is deprecated but still the only native way
to format across several blocks with undo; where it is missing (or refuses) the editor wraps the selection itself, inside
one block only. Inline code and links always wrap within one block. Pasted content keeps only the structure above; images,
tables, colours and fonts are dropped. Undo is the editor's own history, not the browser's.

`RichTextEditor(props: RichTextEditorProps)`. Defaults: `placeholder = "Start writing"`, `tools = ALL_TOOLS`, `readOnly = false`, `minRows = 6`, `className = ""`.

```ts
export interface RichTextEditorProps extends NativeDiv {
  /** The visible label, e.g. "Release notes". Without one, pass `aria-label`. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Markdown shortcuts work: **bold**, - list, # heading." */
  hint?: ReactNode;
  /** The content as HTML. The editor only rewrites itself when this differs from what it last sent. */
  value?: string;
  /** The starting HTML when uncontrolled, e.g. "<p>Hello</p>". It is cleaned like a paste. */
  defaultValue?: string;
  /** The starting content as Markdown, used when there is no HTML, e.g. "## Notes\n\n- First". */
  defaultMarkdown?: string;
  /** Called on every edit with clean HTML, plus the same content as Markdown and plain text. */
  onValueChange?: (html: string, details: RichTextEditorChangeDetails) => void;
  /** Shown while the editor is empty, e.g. "Write an update". */
  placeholder?: string;
  /** The toolbar buttons, in order. Every one by default. */
  tools?: RichTextEditorTool[];
  /** Shows the content without the toolbar and without editing. */
  readOnly?: boolean;
  /** The editing area's minimum height in lines, e.g. 6. */
  minRows?: number;
  /** Imperative actions: focus, undo, redo, setMarkdown and clear. */
  actionsRef?: Ref<RichTextEditorActions>;
  /** The name the clean HTML posts under, e.g. "notes". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Every word the editor writes itself, e.g. `{ bold: "Gras", formatting: "Mise en forme" }`. */
  labels?: Partial<RichTextEditorLabels>;
  /** Stops the form from sending while the editor is empty. */
  required?: boolean;
  /** Classes for the wrapper. */
  className?: string;
}
```

### Also exported

```ts
/** Adds a scheme to a bare address, so "example.com/docs" becomes "https://example.com/docs" and an email becomes a mailto: link. */
function richTextEditorNormalizeUrl(input: string)

/** Markdown to the editor's HTML: headings (three levels), lists, quotes, fenced code, rules and inline marks. */
function richTextEditorFromMarkdown(markdown: string)

/** The editor's HTML (or an element holding it) as Markdown. */
function richTextEditorToMarkdown(input: string | HTMLElement)

/**
 * Cleans HTML down to the structure the editor writes: paragraphs, three heading levels, lists, quotes, code, rules, bold,
 * italic, strikethrough, inline code and links. Every attribute goes except a safe link href (http, https, mailto, tel,
 * or a relative path); scripts, styles, images and embeds are dropped. Bold and italic spans from other editors become marks.
 */
function richTextEditorSanitize(html: string)
```

### Types

```ts
export type RichTextEditorMark = "bold" | "italic" | "strike" | "code";

export type RichTextEditorTool = RichTextEditorMark | "link" | "h1" | "h2" | "ul" | "ol" | "blockquote";

export interface RichTextEditorChangeDetails {
  /** The same content as Markdown, e.g. "**Ship** the _beta_". */
  markdown: string;
  /** Plain text, one line per block. */
  text: string;
  /** True when there is no text and no rule. */
  empty: boolean;
}

export interface RichTextEditorActions {
  focus: () => void;
  undo: () => void;
  redo: () => void;
  /** Replaces the content with Markdown, as one undoable step. */
  setMarkdown: (markdown: string) => void;
  clear: () => void;
}

/** Every word RichTextEditor writes itself. `{tool}` is filled in. */
export interface RichTextEditorLabels {
  // Toolbar buttons, by tool
  /** "Bold" */
  bold: string;
  /** "Italic" */
  italic: string;
  /** "Strikethrough" */
  strike: string;
  /** "Inline code" */
  code: string;
  /** "Link" */
  link: string;
  /** "Heading 1" */
  h1: string;
  /** "Heading 2" */
  h2: string;
  /** "Bulleted list" */
  ul: string;
  /** "Numbered list" */
  ol: string;
  /** "Quote" */
  blockquote: string;
  /** "Edit link": the link button while the selection is in a link. */
  editLink: string;
  /** "Formatting": the toolbar's name. */
  formatting: string;
  /** "Ctrl": the key cap for Control in shortcuts, away from Apple devices. */
  keyControl: string;
  /** "Shift": the key cap for Shift, away from Apple devices. */
  keyShift: string;
  /** "Alt": the key cap for Alt, away from Apple devices. */
  keyAlt: string;

  // The link form
  /** "Back to formatting" */
  backToFormatting: string;
  /** "Paste or type a link": the address field's placeholder. */
  linkPlaceholder: string;
  /** "Link address": the address field's name. */
  linkAddress: string;
  /** "Remove link" */
  removeLink: string;
  /** "Apply link" */
  applyLink: string;

  /** "Editor": the editing area's name without a `label` or `aria-label`. */
  editor: string;

  // Announcements
  /** "Undone" */
  undone: string;
  /** "Redone" */
  redone: string;
  /** "{tool} on": after a block tool is turned on, e.g. "Quote on". */
  toolOn: string;
  /** "{tool} off" */
  toolOff: string;
  /** "Select text to link": the link button with nothing selected. */
  selectToLink: string;
  /** "Link added" */
  linkAdded: string;
  /** "Link removed" */
  linkRemoved: string;
  /** "That address can't be linked" */
  linkRefused: string;
  /** "Formatted": after a Markdown shortcut turns into formatting. */
  formatted: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/rich-text-editor. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/rich-text-editor.tsx`.
