"use client";
import { useId, type ReactNode } from "react";
import {
  AppWindow,
  Database,
  Server,
  Zap,
  Cloud,
  UserRound,
  FileText,
  Package,
  CodeXml,
  Mail,
  Lock,
  Cpu,
} from "lucide-react";

import { chartValue, splitText, type Arrangement, type Tone } from "./ExplainGeometry";
import type { Explanation, Sketch } from "../server/schema";

const icons = {
  browser: AppWindow,
  database: Database,
  server: Server,
  bolt: Zap,
  cloud: Cloud,
  person: UserRound,
  file: FileText,
  box: Package,
  code: CodeXml,
  mail: Mail,
  lock: Lock,
  cpu: Cpu,
};
const ink = "var(--kiln-ink)",
  paper = "var(--kiln-page)";
const colors = {
  gold: "var(--kiln-viz-4)",
  violet: "color-mix(in oklab, var(--kiln-viz-5), var(--kiln-signal))",
  blue: "var(--kiln-signal)",
  green: "var(--kiln-positive)",
  orange: "var(--kiln-viz-2)",
};
const mix = (tone: Tone, amount: number, base = ink) =>
  "color-mix(in oklab, " + colors[tone ?? "blue"] + " " + amount + "%, " + base + ")";
const tr = (x: number, y: number) => "translate(" + x + " " + y + ")";
function Label({
  lines,
  x,
  y,
  size = 17,
  start = false,
}: {
  lines: string[];
  x: number;
  y: number;
  size?: number;
  start?: boolean;
}) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={start ? "start" : "middle"}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i ? size + 2 : 0}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export function ExplainGraphic({
  doc,
  layout,
  selected,
  choose,
  strokes,
}: {
  doc: Explanation;
  strokes?: Sketch["strokes"];
  layout: Arrangement;
  selected?: string;
  choose?: (id: string) => void;
}) {
  const uid = useId().replace(/[^\w]/g, "");

  const { width, nodes, edges, charts } = layout;
  const narrow = width < 600;
  function object(id: string, body: ReactNode) {
    return (
      <g
        key={id}
        data-object={id}
        data-selected={selected === id || undefined}
        tabIndex={choose ? 0 : undefined}
        role={choose ? "button" : undefined}
        aria-description={choose ? "Ask about this object" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            choose?.(id);
          }
        }}
      >
        {body}
      </g>
    );
  }
  return (
    <g className="explain-graphic" fill={ink} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <pattern id={uid} patternUnits="userSpaceOnUse" width={7} height={7} patternTransform="rotate(32)">
          <path d="M1 0V7" stroke={ink} opacity={0.15} strokeWidth={1.6} />
        </pattern>
      </defs>
      {edges.map((edge) => {
        const stroke = edge.tone ? mix(edge.tone, 56) : "var(--kiln-ink-muted)";
        const w = Math.min(139, Math.max(55, (edge.label?.length ?? 0) * 8.7 + 17)),
          h = edge.labels.length * 20 + 4;
        return object(
          edge.id,
          <>
            {!edge.label && (
              <title>
                {doc.nodes?.find((n) => n.id === edge.from)?.label} to{" "}
                {doc.nodes?.find((n) => n.id === edge.to)?.label}
              </title>
            )}
            <path d={edge.path} fill="none" stroke="transparent" strokeWidth={34} />
            <path d={edge.path + " " + edge.tip} stroke={stroke} strokeWidth={2.4} fill="none" />
            <g transform={tr(edge.x, edge.y) + " rotate(-2)"}>
              <rect className="halo" x={-w / 2 - 4} y={-h / 2 - 4} rx={9} width={w + 8} height={h + 8} />
              {!!edge.label && (
                <>
                  <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={paper} />
                  <g className="hand" fill={edge.tone ? mix(edge.tone, 44) : ink}>
                    <Label lines={edge.labels} x={0} y={6 - (edge.labels.length - 1) * 10} />
                  </g>
                </>
              )}
            </g>
          </>,
        );
      })}
      {doc.nodes?.map((n, i) => {
        const box = nodes.get(n.id)!;
        const { x, y, width: w, height: h } = box;
        const lines = splitText(n.label, 17),
          Icon = n.icon && icons[n.icon];
        const tint = n.tone ?? (["gold", "violet", "green", "orange", "blue"] as const)[i % 5];
        const d =
          "M14 1 Q" +
          w * 0.45 +
          " -1 " +
          (w - 14) +
          " .5 Q" +
          (w + 1) +
          " 1 " +
          w +
          " 14 Q" +
          (w + 1) +
          " " +
          h * 0.47 +
          " " +
          (w - 0.5) +
          " " +
          (h - 13) +
          " Q" +
          w +
          " " +
          (h + 0.5) +
          " " +
          (w - 14) +
          " " +
          h +
          " Q" +
          w * 0.39 +
          " " +
          (h - 1) +
          " 13 " +
          (h + 0.4) +
          " Q0 " +
          h +
          " 0 " +
          (h - 14) +
          " Q1 " +
          h * 0.49 +
          " 0 13 Q0 .2 14 1Z";
        const top = h / 2 - ((lines.length - 1) * 19 + (Icon ? 46 : 0)) / 2;
        return object(
          n.id,
          <g transform={tr(x - w / 2, y - h / 2)}>
            <rect className="halo" x={-7} y={-7} width={w + 14} height={h + 14} rx={18} />
            <path d={d} transform="translate(3 4)" fill={colors[tint]} opacity={0.17} />
            <path d={d} fill={mix(tint, 28, "var(--kiln-panel)")} stroke={mix(tint, 61)} strokeWidth={2} />
            <path
              d={d}
              transform={"translate(-1 1) rotate(" + (i % 2 ? ".65" : "-.65") + " 87 50)"}
              fill="none"
              stroke={mix(tint, 72)}
              opacity={0.52}
            />
            {Icon && (
              <g transform={tr(w / 2, top + 3) + " rotate(" + (i % 2 ? 3 : -4) + ")"}>
                <Icon x={-20} y={-20} size={40} strokeWidth={1.55} color={mix(tint, 47)} fill={paper} />
              </g>
            )}
            <g fontWeight={600}>
              <Label lines={lines} x={w / 2} y={top + (Icon ? 52 : 6)} />
            </g>
          </g>,
        );
      })}
      {charts.map((c) => {
        const line = c.type === "line";
        const header = splitText(c.title, narrow ? 24 : 58);
        const points = c.points;
        return (
          <g key={c.id}>
            {object(
              c.id,
              <g transform={tr(0, c.y)}>
                <rect x={15} y={-24} width={width - 30} height={38} rx={9} className="halo" />
                <rect x={15} y={-24} width={width - 30} height={38} fill="transparent" />
                <path d={"M26 -34H" + (width - 26)} stroke="var(--kiln-rail-strong)" strokeDasharray="5 5" />
                <g fontWeight="600">
                  <Label x={27} y={1} size={19} lines={header} start />
                </g>
                {c.mean !== undefined && (
                  <text
                    x={width - 28}
                    y={narrow ? header.length * 21 : 1}
                    textAnchor="end"
                    fontSize={16}
                    fill="var(--kiln-ink-muted)"
                  >
                    Average{" "}
                    <tspan fontWeight={600} fill={ink}>
                      {chartValue(c, c.mean)}
                    </tspan>
                  </text>
                )}
              </g>,
            )}
            {!line && c.base > c.start && (
              <line
                x1={c.base}
                x2={c.base}
                y1={points[0].y - points[0].h / 2}
                y2={c.bottom - 25}
                stroke="var(--kiln-ink-muted)"
                strokeWidth={1.5}
              />
            )}
            {line && (
              <>
                <path
                  d={"M45 " + c.base + " H" + (width - 45)}
                  stroke="var(--kiln-rail-strong)"
                  strokeDasharray="6 4"
                />
                <polyline
                  points={points.map((p) => p.x + "," + p.y).join(" ")}
                  fill="none"
                  stroke="var(--kiln-signal)"
                  strokeWidth={3}
                />
              </>
            )}
            {points.map((p) => {
              const left = Math.min(p.x, c.base);
              const w = Math.max(1, Math.abs(p.x - c.base));
              const value = chartValue(c, p.value);
              const fits =
                p.value >= 0 ? p.x + value.length * 8.8 + 16 < width : p.x - value.length * 8.8 - 16 > c.start;
              const right = fits === p.value >= 0;
              return object(
                p.id,
                line ? (
                  <g>
                    <rect x={p.x - 24} y={p.y - 32} width={48} height={50} fill="transparent" />
                    <rect
                      x={p.x - 28}
                      y={c.labelY - 16}
                      width={56}
                      height={p.lines.length * 18 + 6}
                      fill="transparent"
                    />
                    <circle className="halo" cx={p.x} cy={p.y} r={16} />
                    <circle cx={p.x} cy={p.y} r={7} fill={paper} stroke={mix(p.tone, 80)} strokeWidth={3} />
                    <text x={p.x} y={p.y - 17} textAnchor="middle" fontSize={15} fontWeight={600}>
                      {value}
                    </text>
                    <Label lines={p.lines} x={p.x} y={c.labelY} size={15} />
                  </g>
                ) : (
                  <g transform={tr(0, p.y)}>
                    <rect className="halo" x={17} y={-p.h / 2 + 2} width={width - 34} height={p.h - 4} rx={8} />
                    <rect x={17} y={-p.h / 2} width={width - 34} height={p.h} fill="transparent" />
                    <Label lines={p.lines} x={27} y={5 - 9 * (p.lines.length - 1)} start size={16} />
                    <rect
                      x={left}
                      y={-11}
                      width={w}
                      height={22}
                      rx={2}
                      fill={mix(p.tone, 56, paper)}
                      stroke={mix(p.tone, 67)}
                      strokeWidth={1.6}
                    />
                    <rect x={left} y={-11} width={w} height={22} rx={2} fill={"url(#" + uid + ")"} />
                    <text
                      y={5}
                      x={p.x + (right ? 11 : -11)}
                      textAnchor={right ? "start" : "end"}
                      fontSize={15}
                      fontWeight={600}
                    >
                      {value}
                    </text>
                  </g>
                ),
              );
            })}
          </g>
        );
      })}
      {strokes?.map((line, i) => (
        <polyline
          key={i}
          points={line.map((p) => p.join(",")).join(" ")}
          pointerEvents="none"
          fill="none"
          stroke="var(--kiln-signal-ink)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}
