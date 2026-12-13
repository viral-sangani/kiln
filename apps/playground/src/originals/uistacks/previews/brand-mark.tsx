/* The same scene as Kiln's brand-mark demo, built from the UI Stacks original. */
import { Badge } from "../components/feedback/badge";
import { BrandLogoProvider, BrandMark } from "../components/data-display/brand-mark";
import { Button } from "../components/actions/button";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]";

// ─── Brand mark ─────────────────────────────────────────────────────────────────────────────────
/** Invented marks for invented companies. Drawn in currentColor, so they follow the tile's ink. */
function QuillbaseMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M13.6 2.2C8.9 2.6 5.3 5.9 4.1 10.7L3 13.8l1.1-.3 1.2-2.6c2.2-.2 4-1.3 5.2-3.1-.9.2-1.9.1-2.7-.3 1.7-.3 2.9-1.2 3.7-2.6-.8.1-1.6 0-2.3-.3 1.6-.4 2.7-1.2 3.4-2.4Z" />
    </svg>
  );
}

function FerncrestMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 1.5 14.5 13.5h-13L8 1.5Zm0 4.2L4.9 11.5h6.2L8 5.7Z" fillRule="evenodd" />
    </svg>
  );
}

const APPS = [
  { name: "Larkspur Mail", about: "Sends invoices and payment reminders" },
  { name: "Quillbase Docs", about: "Attaches signed contracts to invoices" },
  { name: "Ferncrest Pay", about: "Takes card and bank payments" },
  { name: "Mossgate CRM", about: "Keeps clients and contacts in sync" },
];

export default function BrandMarkDemo() {
  const [connected, setConnected] = useState<Record<string, boolean>>({ "Larkspur Mail": true, "Ferncrest Pay": true });
  return (
    // The provider is how an app registers its logos once; Quillbase finds its mark here, Ferncrest passes one directly,
    // and the other two fall back to a letter tile.
    <BrandLogoProvider logos={{ "Quillbase Docs": (size) => <QuillbaseMark size={size} /> }}>
      <div className={panel}>
        <p className="text-[14px] font-medium leading-5 text-fg">Connected apps</p>
        <ul className="mt-1 divide-y divide-border">
          {APPS.map((app) => {
            const on = Boolean(connected[app.name]);
            return (
              <li key={app.name} className="flex items-center gap-3 py-2.5">
                <BrandMark
                  name={app.name}
                  variant="tile"
                  size={20}
                  logo={app.name === "Ferncrest Pay" ? <FerncrestMark size={20} /> : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] leading-5 text-fg">{app.name}</span>
                    {on && (
                      <Badge tone="success" size="sm" dot>
                        Connected
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-[12px] leading-4 text-fg-muted">{app.about}</p>
                </div>
                <Button
                  size="xs"
                  variant={on ? "ghost" : "secondary"}
                  aria-label={`${on ? "Disconnect" : "Connect"} ${app.name}`}
                  onClick={() => setConnected((all) => ({ ...all, [app.name]: !on }))}
                >
                  {on ? "Disconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="flex items-center gap-1.5 border-t border-border pt-3 text-[12px] leading-4 text-fg-muted">
          Clients last synced from
          <BrandMark name="Mossgate CRM" size={14} />
          <span className="text-fg">Mossgate CRM</span>, 5 min ago
        </p>
      </div>
    </BrandLogoProvider>
  );
}
