/*!
 * Kiln · Porcelain · Appearance settings
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/settings/one/index.tsx and thumbnails.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Radio group (as cards), Switch, Input, Badge and Button with Porcelain tokens; the
 * logo area also takes a dropped file and checks its type and size; swatches, toggles and handlers are props; Save and
 * Reset follow a dirty state, Save can be async and fail; the thumbnails draw a fixed Light and Dark from the spotlight
 * tokens, so they read the same in either mode; container queries; Motion with reduced motion.
 */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactNode, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleAlert, ImagePlus } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { fillLabel, isRtl, logicalKey } from "../../../core/controls.js";
import { normalizeHex } from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { Button } from "../components/actions/button.js";
import { RadioGroup } from "../components/choice/radio-group.js";
import { Switch } from "../components/choice/switch.js";
import { Badge } from "../components/feedback/badge.js";
import { Input } from "../components/text-entry/input.js";
import type { HeadingLevel } from "./parts.js";

export type AppearanceTheme = "light" | "dark" | "system";
export type AppearanceDensity = "comfortable" | "compact";

export interface AppearanceSettingsValue {
  /** The logo's image URL, or null for none. */
  logo: string | null;
  /** A six-digit hex colour with its #, e.g. "#2C68F6". */
  brandColor: string;
  theme: AppearanceTheme;
  /** How tightly tables are drawn. */
  density: AppearanceDensity;
  /** Each toggle's state by its id, e.g. `{ transparentSidebar: true }`. */
  toggles: Record<string, boolean>;
}

export interface AppearanceSwatch {
  /** A six-digit hex colour with its #, e.g. "#2563EB". */
  value: string;
  /** Its name, read out for the swatch, e.g. "Blue". */
  label: string;
}

export interface AppearanceToggle {
  /** The key in `value.toggles`, e.g. "transparentSidebar". */
  id: string;
  /** e.g. "Transparent sidebar". */
  label: string;
  /** e.g. "Let the page show through the desktop sidebar." */
  description?: ReactNode;
}

/** Every word Appearance settings writes itself, for translation. */
export interface AppearanceSettingsLabels {
  // Header and footer
  /** The badge beside the heading while there are edits: "Unsaved changes". */
  unsavedBadge: string;
  /** The footer's line while there are edits: "You have unsaved changes". */
  unsaved: string;
  /** The footer's line after a save: "Changes saved". */
  changesSaved: string;
  /** "Reset". */
  reset: string;
  /** "Save changes". */
  save: string;
  /** Shown on the save button just after a save: "Saved". */
  saved: string;
  /** When `onSave` rejects without a message: "Your changes weren't saved. Try again.". */
  saveFailed: string;
  // Logo
  /** "Company logo". */
  logoTitle: string;
  /** "Shown in the sidebar and on emails. PNG, JPG, SVG or WebP.". */
  logoDescription: string;
  /** The logo image's alt text: "Current logo". */
  currentLogo: string;
  /** While a file is dragged over: "Drop to upload". */
  dropToUpload: string;
  /** With a logo: "Replace your logo". */
  replaceLogo: string;
  /** Without one: "Drop a logo here". */
  dropLogo: string;
  /** Under it; `{size}` is the largest file in MB: "Square works best, at least 128 px. Up to {size} MB.". */
  logoHint: string;
  /** "Remove". */
  remove: string;
  /** The upload button with a logo: "Replace". */
  replace: string;
  /** The upload button without one: "Upload logo". */
  uploadLogo: string;
  /** The file is not an image: "Choose an image file: PNG, JPG, SVG or WebP.". */
  notImage: string;
  /** The file is too big: "Choose an image under {size} MB.". */
  tooLarge: string;
  /** When `onLogoSelect` rejects without a message: "That upload didn't work. Try again.". */
  uploadFailed: string;
  // Brand colour
  /** "Brand colour". */
  brandTitle: string;
  /** "Tints the sidebar mark, links and buttons in emails.". */
  brandDescription: string;
  /** The hex field's label: "Custom colour". */
  customColour: string;
  /** The hex field's error: "Use six hex digits, like 2C68F6.". */
  hexInvalid: string;
  // Theme and density
  /** The heading, and the cards' name: "Interface theme". */
  themeTitle: string;
  /** "Light, Dark, or whatever each person's system uses.". */
  themeDescription: string;
  /** "Light". */
  light: string;
  /** "Dark". */
  dark: string;
  /** "System". */
  system: string;
  /** The heading, and the cards' name: "Table density". */
  densityTitle: string;
  /** "How much room each table row gets.". */
  densityDescription: string;
  /** "Comfortable". */
  comfortable: string;
  /** "Compact". */
  compact: string;
  // Layout
  /** "Layout". */
  layoutTitle: string;
  /** "Small changes to how the app is laid out.". */
  layoutDescription: string;
}

const DEFAULT_LABELS: AppearanceSettingsLabels = {
  unsavedBadge: "Unsaved changes",
  unsaved: "You have unsaved changes",
  changesSaved: "Changes saved",
  reset: "Reset",
  save: "Save changes",
  saved: "Saved",
  saveFailed: "Your changes weren't saved. Try again.",
  logoTitle: "Company logo",
  logoDescription: "Shown in the sidebar and on emails. PNG, JPG, SVG or WebP.",
  currentLogo: "Current logo",
  dropToUpload: "Drop to upload",
  replaceLogo: "Replace your logo",
  dropLogo: "Drop a logo here",
  logoHint: "Square works best, at least 128 px. Up to {size} MB.",
  remove: "Remove",
  replace: "Replace",
  uploadLogo: "Upload logo",
  notImage: "Choose an image file: PNG, JPG, SVG or WebP.",
  tooLarge: "Choose an image under {size} MB.",
  uploadFailed: "That upload didn't work. Try again.",
  brandTitle: "Brand colour",
  brandDescription: "Tints the sidebar mark, links and buttons in emails.",
  customColour: "Custom colour",
  hexInvalid: "Use six hex digits, like 2C68F6.",
  themeTitle: "Interface theme",
  themeDescription: "Light, Dark, or whatever each person's system uses.",
  light: "Light",
  dark: "Dark",
  system: "System",
  densityTitle: "Table density",
  densityDescription: "How much room each table row gets.",
  comfortable: "Comfortable",
  compact: "Compact",
  layoutTitle: "Layout",
  layoutDescription: "Small changes to how the app is laid out.",
};

export interface AppearanceSettingsProps extends Omit<ComponentProps<"section">, "action" | "defaultValue" | "onReset" | "title" | "value"> {
  /** The heading (default "Appearance"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "How Northwind looks to everyone in it." */
  description?: ReactNode;
  /** One control at the top right, e.g. a "View docs" link. */
  action?: ReactNode;
  /** Heading level for the title; each row's heading is one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** The saved settings it opens with. Save makes the edited settings the new saved ones; Reset goes back to them. */
  defaultValue?: AppearanceSettingsValue;
  /** The edited settings, when you control them (e.g. to preview the theme live). */
  value?: AppearanceSettingsValue;
  /** Called on every edit, before Save. */
  onValueChange?: (value: AppearanceSettingsValue) => void;
  /** Brand colours to pick from. Any hex can also be typed in. */
  swatches?: AppearanceSwatch[];
  /** On/off settings listed after the pictures, e.g. a transparent sidebar. */
  toggles?: AppearanceToggle[];
  /** Called by Save with the edited settings. Return a promise to show the pending state; a rejection shows its message. */
  onSave?: (value: AppearanceSettingsValue) => void | Promise<unknown>;
  /** Called by Reset, after the edits are dropped. */
  onReset?: () => void;
  /**
   * Turns a picked logo file into the URL to show and save, e.g. after uploading it. Defaults to a local object URL.
   * Return a promise while it uploads; a rejection shows its message under the logo.
   */
  onLogoSelect?: (file: File) => string | Promise<string>;
  /** The largest logo file accepted, in bytes (default 2 MB). */
  maxLogoBytes?: number;
  /** BCP 47 locale for the file size it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** The words it writes itself, e.g. `{ save: "Änderungen speichern", reset: "Zurücksetzen" }`. See `AppearanceSettingsLabels`. */
  labels?: Partial<AppearanceSettingsLabels>;
}

const FALLBACK: AppearanceSettingsValue = { logo: null, brandColor: "#2C68F6", theme: "system", density: "comfortable", toggles: {} };

const sameSettings = (a: AppearanceSettingsValue, b: AppearanceSettingsValue) =>
  a.logo === b.logo &&
  a.brandColor.toUpperCase() === b.brandColor.toUpperCase() &&
  a.theme === b.theme &&
  a.density === b.density &&
  [...new Set([...Object.keys(a.toggles), ...Object.keys(b.toggles)])].every((k) => Boolean(a.toggles[k]) === Boolean(b.toggles[k]));

export function AppearanceSettings({
  title = "Appearance",
  description,
  action,
  headingLevel = 2,
  defaultValue,
  value,
  onValueChange,
  swatches = [],
  toggles = [],
  onSave,
  onReset,
  onLogoSelect,
  maxLogoBytes = 2 * 1024 * 1024,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: AppearanceSettingsProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const maxSize = (maxLogoBytes / 1024 / 1024).toLocaleString(locale, { maximumFractionDigits: 1 });
  const Heading = `h${headingLevel}` as const;
  const RowHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const start = defaultValue ?? value ?? FALLBACK;
  const [draft, setDraft] = useControllableState(value, start, onValueChange);
  const [saved, setSaved] = useState(start);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Object URLs this block made, so a replaced one that was never saved can be freed.
  const created = useRef(new Set<string>());
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(savedTimer.current), []);

  // The hex field's text follows the colour whenever the colour changes from elsewhere (a swatch, Reset, the caller).
  const [hexText, setHexText] = useState(start.brandColor.replace(/^#/, ""));
  const [hexColor, setHexColor] = useState(start.brandColor);
  const [hexTouched, setHexTouched] = useState(false);
  if (draft.brandColor !== hexColor) {
    setHexColor(draft.brandColor);
    setHexText(draft.brandColor.replace(/^#/, ""));
    setHexTouched(false);
  }
  const hexValid = normalizeHex(hexText) !== null;

  const dirty = !sameSettings(draft, saved);
  const update = (patch: Partial<AppearanceSettingsValue>) => {
    setJustSaved(false);
    setSaveError(null);
    setDraft({ ...draft, ...patch });
  };

  const setLogo = (next: string | null) => {
    const was = draft.logo;
    if (was && created.current.has(was) && was !== saved.logo) {
      URL.revokeObjectURL(was);
      created.current.delete(was);
    }
    update({ logo: next });
  };

  const takeFile = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(null);
    if (!file.type.startsWith("image/")) return setLogoError(t.notImage);
    if (file.size > maxLogoBytes) return setLogoError(fillLabel(t.tooLarge, { size: maxSize }));
    if (!onLogoSelect) {
      const url = URL.createObjectURL(file);
      created.current.add(url);
      return setLogo(url);
    }
    setLogoBusy(true);
    try {
      setLogo(await onLogoSelect(file));
    } catch (reason) {
      setLogoError(reason instanceof Error && reason.message ? reason.message : t.uploadFailed);
    } finally {
      setLogoBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void takeFile(event.dataTransfer.files?.[0]);
  };

  const reset = () => {
    setSaveError(null);
    setLogoError(null);
    setDraft(saved);
    onReset?.();
  };

  const save = async () => {
    if (!dirty || saving) return;
    setSaveError(null);
    const snapshot = draft;
    const result = onSave?.(snapshot);
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setSaving(true);
      try {
        await result;
      } catch (reason) {
        setSaveError(reason instanceof Error && reason.message ? reason.message : t.saveFailed);
        return;
      } finally {
        setSaving(false);
      }
    }
    setSaved(snapshot);
    setJustSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setJustSaved(false), 1600);
  };

  const fade = reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } } : { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 } };

  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`@container w-full rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`}>
      <header className="flex items-start justify-between gap-3 border-b border-line-faint px-5 py-5 @2xl:px-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Heading id={`${id}-title`} className="text-title font-semibold leading-7 tracking-[-0.01em] text-ink">
              {title}
            </Heading>
            <AnimatePresence initial={false}>
              {dirty && (
                <motion.span key="dirty" {...fade} transition={springs.snap} className="inline-flex">
                  <Badge tone="warning" dot>
                    {t.unsavedBadge}
                  </Badge>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {description && <p className="mt-0.5 text-body leading-5 text-ink-muted">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </header>

      <div className="px-5 @2xl:px-8">
        <Row heading={RowHeading} title={t.logoTitle} description={t.logoDescription}>
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={onDrop}
            className={`flex flex-wrap items-center gap-4 rounded-nested p-3 transition-colors duration-150 @md:flex-nowrap ${
              dragging ? "bg-signal-wash shadow-[inset_0_0_0_1.5px_var(--kiln-signal)]" : "bg-inset shadow-[inset_0_0_0_1px_var(--kiln-line-faint)]"
            }`}
          >
            <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-control-xs bg-panel shadow-hairline">
              {draft.logo ? <img src={draft.logo} alt={t.currentLogo} className="size-full object-contain" /> : <ImagePlus aria-hidden size={22} strokeWidth={1.5} className="text-ink-faint" />}
            </span>
            {/* Narrow: the text takes the row beside the tile and the buttons wrap under it. */}
            <div className="min-w-0 grow basis-[calc(100%-5rem)] @md:basis-0">
              <p className="text-label font-medium leading-5 text-ink">{dragging ? t.dropToUpload : draft.logo ? t.replaceLogo : t.dropLogo}</p>
              <p className="text-caption leading-4 text-ink-muted">{fillLabel(t.logoHint, { size: maxSize })}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 @max-md:ps-20">
              {draft.logo && (
                <Button variant="ghost" size="sm" onClick={() => setLogo(null)} disabled={logoBusy}>
                  {t.remove}
                </Button>
              )}
              <Button variant="secondary" size="sm" loading={logoBusy} onClick={() => fileRef.current?.click()}>
                {draft.logo ? t.replace : t.uploadLogo}
              </Button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              tabIndex={-1}
              aria-hidden
              onChange={(event) => {
                void takeFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          {logoError && (
            <p role="alert" className="mt-2 flex items-center gap-1.5 text-label leading-5 text-critical-ink">
              <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
              {logoError}
            </p>
          )}
        </Row>

        <Row heading={RowHeading} title={t.brandTitle} description={t.brandDescription} id={`${id}-brand`}>
          <div className="flex flex-col gap-4">
            {swatches.length > 0 && (
              <Swatches labelledBy={`${id}-brand`} swatches={swatches} value={draft.brandColor} onValueChange={(brandColor) => update({ brandColor })} />
            )}
            <div className="flex items-start gap-3">
              <Input
                label={t.customColour}
                size="sm"
                prefix="#"
                maxLength={7}
                spellCheck={false}
                autoCapitalize="off"
                className="max-w-[180px] [&_input]:font-medium [&_input]:uppercase [&_input]:tabular-nums"
                value={hexText}
                onValueChange={(text) => {
                  const clean = text.replace(/[^0-9a-f]/gi, "").slice(0, 6).toUpperCase();
                  setHexText(clean);
                  const color = clean.length === 6 ? normalizeHex(clean) : null;
                  if (color && color !== draft.brandColor) {
                    setHexColor(color);
                    update({ brandColor: color });
                  }
                }}
                onBlur={() => {
                  setHexTouched(true);
                  const color = normalizeHex(hexText);
                  if (color) {
                    setHexText(color.slice(1));
                    if (color !== draft.brandColor) {
                      setHexColor(color);
                      update({ brandColor: color });
                    }
                  }
                }}
                error={hexTouched && !hexValid ? t.hexInvalid : undefined}
              />
              <span
                aria-hidden
                style={{ "--swatch": draft.brandColor } as CSSProperties}
                className="mt-[26px] size-8 shrink-0 rounded-full bg-[var(--swatch)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_16%,transparent)]"
              />
            </div>
          </div>
        </Row>

        <Row heading={RowHeading} title={t.themeTitle} description={t.themeDescription}>
          <RadioGroup
            aria-label={t.themeTitle}
            layout="cards"
            size="sm"
            orientation="horizontal"
            className="@max-[31rem]:[&>[role=radiogroup]]:flex-col"
            options={(["light", "dark", "system"] as const).map((theme) => ({
              value: theme,
              label: <Picture label={t[theme]}>{<ThemeThumbnail theme={theme} />}</Picture>,
            }))}
            value={draft.theme}
            onValueChange={(theme) => update({ theme: theme as AppearanceTheme })}
          />
        </Row>

        <Row heading={RowHeading} title={t.densityTitle} description={t.densityDescription}>
          <RadioGroup
            aria-label={t.densityTitle}
            layout="cards"
            size="sm"
            orientation="horizontal"
            className="@max-[31rem]:[&>[role=radiogroup]]:flex-col"
            options={(["comfortable", "compact"] as const).map((density) => ({
              value: density,
              label: <Picture label={t[density]}>{<TableThumbnail density={density} />}</Picture>,
            }))}
            value={draft.density}
            onValueChange={(density) => update({ density: density as AppearanceDensity })}
          />
        </Row>

        {toggles.length > 0 && (
          <Row heading={RowHeading} title={t.layoutTitle} description={t.layoutDescription}>
            <div className="flex flex-col gap-4">
              {toggles.map((toggle) => (
                <Switch
                  key={toggle.id}
                  side="left"
                  label={toggle.label}
                  description={toggle.description}
                  checked={Boolean(draft.toggles[toggle.id])}
                  onCheckedChange={(on) => update({ toggles: { ...draft.toggles, [toggle.id]: on } })}
                />
              ))}
            </div>
          </Row>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line-faint px-5 py-4 @2xl:px-8">
        <p role="status" className="me-auto min-w-0 text-label leading-5 text-ink-muted">
          {saveError ? (
            <span className="flex items-center gap-1.5 text-critical-ink">
              <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
              {saveError}
            </span>
          ) : justSaved ? (
            t.changesSaved
          ) : dirty ? (
            t.unsaved
          ) : (
            ""
          )}
        </p>
        <Button variant="secondary" disabled={!dirty || saving} onClick={reset}>
          {t.reset}
        </Button>
        <Button disabled={!dirty && !justSaved} loading={saving} onClick={save} aria-disabled={justSaved && !dirty ? true : undefined}>
          {/* Both labels share one grid cell, so the button keeps the wider one's width and never jumps. */}
          <span className="grid [&>*]:[grid-area:1/1]">
            <motion.span initial={false} animate={justSaved ? { opacity: 0, y: reduce ? 0 : -4 } : { opacity: 1, y: 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
              {t.save}
            </motion.span>
            <motion.span
              aria-hidden
              initial={false}
              animate={justSaved ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : 4 }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className="flex items-center justify-center gap-1.5"
            >
              <Check size={16} strokeWidth={2.25} />
              {t.saved}
            </motion.span>
          </span>
        </Button>
      </footer>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Parts                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

function Row({ heading: H, title, description, id, children }: { heading: "h3" | "h4" | "h5"; title: string; description: string; id?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-line-faint py-6 last:border-b-0 @min-[50rem]:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @min-[50rem]:gap-8">
      <div className="min-w-0">
        <H id={id} className="text-body font-medium leading-5 text-ink">
          {title}
        </H>
        <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** A thumbnail and its name, as a radio card's label. */
function Picture({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex flex-col gap-2 @max-[31rem]:flex-row @max-[31rem]:items-center @max-[31rem]:gap-3">
      <span aria-hidden className="relative block aspect-[16/10] w-full @max-[31rem]:w-16 @max-[31rem]:shrink-0 overflow-hidden rounded-chip shadow-hairline">
        {children}
      </span>
      <span>{label}</span>
    </span>
  );
}

/** Brand colour swatches as a radio group: arrows move and pick, Home and End jump, one Tab stop. */
function Swatches({ labelledBy, swatches, value, onValueChange }: { labelledBy: string; swatches: AppearanceSwatch[]; value: string; onValueChange: (value: string) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checked = swatches.findIndex((s) => s.value.toUpperCase() === value.toUpperCase());
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = swatches.length;
    const key = logicalKey(event.key, isRtl(event.currentTarget));
    const to =
      key === "ArrowRight" || key === "ArrowDown"
        ? (i + 1) % n
        : key === "ArrowLeft" || key === "ArrowUp"
          ? (i - 1 + n) % n
          : key === "Home"
            ? 0
            : key === "End"
              ? n - 1
              : -1;
    if (to < 0) return;
    event.preventDefault();
    refs.current[to]?.focus();
    onValueChange(normalizeHex(swatches[to].value) ?? swatches[to].value);
  };
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2.5 @max-[18rem]:gap-2">
      {swatches.map((swatch, i) => {
        const on = i === checked;
        return (
          <button
            key={swatch.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={swatch.label}
            title={swatch.label}
            tabIndex={i === (checked >= 0 ? checked : 0) ? 0 : -1}
            onClick={() => onValueChange(normalizeHex(swatch.value) ?? swatch.value)}
            onKeyDown={(event) => onKeyDown(event, i)}
            style={{ "--swatch": swatch.value } as CSSProperties}
            className={`grid size-8 place-items-center rounded-full bg-[var(--swatch)] @max-[18rem]:size-7 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_16%,transparent)] transition-transform duration-150 motion-safe:hover:scale-110 motion-safe:active:scale-95 ${
              on ? "ring-2 ring-ink ring-offset-2 ring-offset-panel" : ""
            } outline-none focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-signal`}
          >
            {on && (
              <span className="grid size-4 place-items-center rounded-full bg-panel text-ink shadow-hairline">
                <Check aria-hidden size={12} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// The thumbnails picture a fixed Light and Dark, so they draw from the spotlight pair, which stays the same in both
// modes: on-spotlight is the white, spotlight the near-black, and mixes of the two give the greys.
const WINDOW = {
  light: {
    frame: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_88%,var(--kiln-spotlight))]",
    surface: "bg-on-spotlight",
    line: "bg-[color-mix(in_oklab,var(--kiln-spotlight)_16%,var(--kiln-on-spotlight))]",
    well: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_94%,var(--kiln-spotlight))]",
    ink: "bg-[color-mix(in_oklab,var(--kiln-spotlight)_70%,var(--kiln-on-spotlight))]",
  },
  dark: {
    frame: "bg-spotlight",
    surface: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_8%,var(--kiln-spotlight))]",
    line: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_22%,var(--kiln-spotlight))]",
    well: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_13%,var(--kiln-spotlight))]",
    ink: "bg-[color-mix(in_oklab,var(--kiln-on-spotlight)_70%,var(--kiln-spotlight))]",
  },
};

function AppWindow({ tone }: { tone: keyof typeof WINDOW }) {
  const t = WINDOW[tone];
  return (
    <span className={`absolute inset-0 flex flex-col p-[6%] ${t.frame}`}>
      <span className={`flex min-h-0 flex-1 overflow-hidden rounded-mini ${t.surface}`}>
        <span className="flex w-[28%] flex-col gap-[7%] px-[6%] pt-[8%]">
          <span className="mb-[6%] block size-1.5 rounded-full bg-signal" />
          {[70, 55, 62, 48].map((w) => (
            <span key={w} className={`block h-[3px] rounded-full ${t.line}`} style={{ width: `${w}%` }} />
          ))}
        </span>
        <span className="flex flex-1 flex-col gap-[6%] p-[6%]">
          <span className={`block h-[4px] w-[46%] rounded-full ${t.ink}`} />
          <span className={`block h-[3px] w-[62%] rounded-full ${t.line}`} />
          <span className={`block flex-1 rounded-micro ${t.well}`} />
        </span>
      </span>
    </span>
  );
}

function ThemeThumbnail({ theme }: { theme: AppearanceTheme }) {
  if (theme !== "system") return <AppWindow tone={theme} />;
  return (
    <>
      <AppWindow tone="light" />
      <span className="absolute inset-0 [clip-path:inset(0_0_0_50%)]">
        <AppWindow tone="dark" />
      </span>
    </>
  );
}

function TableThumbnail({ density }: { density: AppearanceDensity }) {
  const t = WINDOW.light;
  const rows = density === "compact" ? 7 : 4;
  return (
    <span className={`absolute inset-0 px-[6%] pt-[6%] ${t.frame}`}>
      <span className={`flex h-full flex-col overflow-hidden rounded-t-mini px-[6%] pt-[6%] ${t.surface}`}>
        <span className={`mb-[5%] block h-[4px] w-[36%] rounded-full ${t.ink}`} />
        <span className={`flex flex-col ${density === "compact" ? "gap-[3px]" : "gap-[7px]"}`}>
          {Array.from({ length: rows }, (_, i) => (
            <span key={i} className="flex items-center gap-[5%]">
              <span className={`block size-[5px] shrink-0 rounded-full ${i % 3 === 0 ? "bg-signal" : t.ink}`} />
              <span className={`block h-[3px] w-[26%] rounded-full ${t.line}`} />
              <span className={`block h-[3px] w-[18%] rounded-full ${t.well}`} />
              <span className={`block h-[3px] flex-1 rounded-full ${t.well}`} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
