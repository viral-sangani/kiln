import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { LayerContainer } from "@kilnui/react";
import { GlassSurfaces } from "@kilnui/react/glass";
import { Select, SegmentedControl, IconButton } from "@kilnui/react/porcelain";
import { Monitor, Smartphone, MessageCirclePlus } from "lucide-react";
import { Folio } from "./Folio";
import { Coast } from "./Coast";
import { Screen } from "./Screen";
import { direction, sectionsFor, templateDesign, themes, type Device, type Project } from "./data";
import type { Design } from "./Pieces";

export function ThemeChooser({ value, change }: { value: string; change: (id: string) => void }) {
  return (
    <div className="w-[148px] max-w-full max-[380px]:w-30">
      <Select
        size="sm"
        label="Design theme"
        hideLabel
        value={value}
        onValueChange={change}
        panelWidth={214}
        align="end"
        options={themes.map((t) => ({
          value: t.id,
          label: t.name,
          icon: (
            <span
              data-kiln-stage={t.id}
              data-kiln-stage-mode="follow"
              className="grid size-4 shrink-0 overflow-hidden rounded-chip ring-1 ring-line-soft"
            >
              <span className="size-full bg-signal-ink" />
            </span>
          ),
        }))}
      />
    </div>
  );
}
export function Devices({ value, change }: { value: Device; change: (v: Device) => void }) {
  return (
    <SegmentedControl
      aria-label="Preview width"
      size="sm"
      value={value}
      onValueChange={(v) => change(v as Device)}
      options={[
        { value: "desktop", label: "Desktop", icon: <Monitor />, hideLabel: true },
        { value: "mobile", label: "Phone", icon: <Smartphone />, hideLabel: true },
      ]}
    />
  );
}

export function Skin({
  theme,
  children,
  live = true,
  className = "",
}: {
  theme: string;
  children: ReactNode;
  live?: boolean;
  className?: string;
}) {
  return (
    <div data-kiln-stage={theme} className={className}>
      {theme === "glass" && live ? <GlassSurfaces>{children}</GlassSurfaces> : children}
    </div>
  );
}

type ScreenProps = { project: Project; design: Design; device?: Device };
export function Thumb({ project, design, device = "desktop" }: ScreenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sections = sectionsFor(project, design);
  const study = sections.length === 1 && sections[0].type === "Controls";
  const width = study ? 320 : device === "desktop" ? 672 : 360;
  const [scale, set] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current!;
    const resize = () => set(node.clientWidth / width);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);
  return (
    <div ref={ref} inert className="pointer-events-none absolute inset-0 overflow-hidden bg-page" aria-hidden>
      <div
        style={
          study
            ? {
                transform: "translateY(-50%) scale(" + scale + ")",
                width,
                transformOrigin: "left center",
                position: "absolute",
                top: "50%",
              }
            : { transform: "scale(" + scale + ")", width, transformOrigin: "top left" }
        }
      >
        {scale > 0 && (
          <MotionConfig reducedMotion="always">
            <Skin theme={design.theme} live={false} className="stage">
              {direction(project, design.primary) ? (
                <Screen key={design.primary + "-" + design.secondary} design={design} sections={sections} />
              ) : project.kind === "folio" ? (
                <Folio design={templateDesign(project, design)} />
              ) : (
                <Coast design={templateDesign(project, design)} />
              )}
            </Skin>
          </MotionConfig>
        )}
      </div>
    </div>
  );
}

export function Live({
  project,
  design,
  device = "desktop",
  target,
  onPin,
  className = "",
}: ScreenProps & {
  target?: string;
  onPin?: (s: string) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Use a desktop layout even when a small comparison pane needs a reduced scale.
  const [factor, fit] = useState(1);
  useLayoutEffect(() => {
    const host = ref.current;
    if (!host) return;
    const resize = () => fit(device === "desktop" && host.clientWidth > 0 ? Math.min(1, (host.clientWidth - (onPin ? 30 : 0)) / 664) : 1);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    return () => observer.disconnect();
  }, [device, !!onPin]);
  const [pins, setPins] = useState<{ region: string; y: number; x: number }[]>([]);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !onPin) return;
    const regions = [...node.querySelectorAll<HTMLElement>("[data-region]")];
    const update = () => {
      const rect = node.getBoundingClientRect();
      const placed: typeof pins = [];
      for (const element of regions) {
        const region = element.dataset.region!;
        const box = element.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width - 28, box.left - rect.left - 25));
        let y = region === "Header" ? Math.round(39 * factor) : box.top - rect.top + 4;
        // A group without a title can start at the same corner as its first child.
        // Leave enough room for the full 28px button and its keyboard focus ring.
        for (const pin of placed.filter((p) => Math.abs(x - p.x) < 32).sort((a, b) => a.y - b.y)) {
          if (Math.abs(pin.y - y) < 32) y = pin.y + 32;
        }
        placed.push({ region, x, y });
      }
      setPins(placed);
    };
    const observer = new ResizeObserver(update);
    regions.forEach((e) => observer.observe(e));
    update();
    return () => observer.disconnect();
  }, [design, device, factor, !!onPin]);
  return (
    <div
      className={`sheet relative mx-auto w-full min-w-0 overflow-hidden bg-page ${device === "mobile" ? "max-w-[390px]" : "max-w-[1040px]"} ${className}`}
    >
      <Skin theme={design.theme} className="size-full">
        <LayerContainer className="size-full">
          <div className="scroll size-full overflow-auto">
            <div ref={ref} className={onPin ? "relative pl-[30px]" : "relative"}>
              <div style={{ zoom: factor }}>
                {direction(project, design.primary) ? (
                  <Screen
                    key={design.primary + "-" + design.secondary}
                    design={design}
                    sections={sectionsFor(project, design)}
                  />
                ) : project.kind === "folio" ? (
                  <Folio design={templateDesign(project, design)} />
                ) : (
                  <Coast design={templateDesign(project, design)} />
                )}
              </div>
              {onPin &&
                pins.map(({ region, y, x }, index) => {
                  const count = project.draftThreads[region]?.comments.length ?? 0;
                  return (
                    <span
                      key={region}
                      className="absolute z-10"
                      style={{ left: x, top: y }}
                    >
                      <IconButton
                        size="xs"
                        variant={target === region ? "solid" : "outline"}
                        className={`rounded-bl-mini! shadow-resting ${target === region ? "bg-signal-ink! text-on-contrast!" : ""}`}
                        aria-label={index + 1 + " · Comment on " + region}
                        aria-pressed={target === region}
                        onClick={() => onPin(region)}
                      >
                        {count || target === region ? (
                          <span className="text-caption font-semibold">{index + 1}</span>
                        ) : (
                          <MessageCirclePlus />
                        )}
                      </IconButton>
                    </span>
                  );
                })}
            </div>
          </div>
        </LayerContainer>
      </Skin>
    </div>
  );
}
