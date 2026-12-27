"use client";

import { Button, Popover } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Dialog } from "@kiln/ui/porcelain";
import { Input, RadioGroup } from "@kiln/ui/porcelain";
import { UserPlus } from "lucide-react";
import { useRef } from "react";

/* Dialog: invite people to a workspace. The email field takes focus, a Popover inside sets the link expiry, and Send
   closes the dialog through the footer's `close`. */
const INVITE_ROLES = [
  { value: "member", label: "Member", description: "Creates and edits projects." },
  { value: "viewer", label: "Viewer", description: "Comments, but can't edit." },
  { value: "admin", label: "Admin", description: "Also manages billing and people." },
];

const INVITE_EXPIRY = [
  { id: "1d", label: "1 day" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

export default function DialogDemo() {
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("member");
  const [expiry, setExpiry] = useState(INVITE_EXPIRY[1]!);
  const [sent, setSent] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const count = emails.split(",").filter((e) => e.trim()).length;
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog
        trigger={<Button leadingIcon={<UserPlus />}>Invite people</Button>}
        title="Invite people"
        description="They get an email with a link to join the Northwind workspace."
        initialFocus={emailField}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={count === 0}
              onClick={() => {
                setSent(`Sent ${count} ${count === 1 ? "invite" : "invites"} as ${role}, valid for ${expiry.label}.`);
                setEmails("");
                close();
              }}
            >
              Send invites
            </Button>
          </>
        )}
      >
        <div className="flex flex-col gap-5">
          <Input ref={emailField} label="Email addresses" placeholder="name@company.com" hint="Separate addresses with commas." value={emails} onValueChange={setEmails} />
          <RadioGroup label="Role" options={INVITE_ROLES} value={role} onValueChange={setRole} />
          <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-2 pl-3 pr-2">
            <p className="text-label text-ink-muted">Invite links expire after {expiry.label}.</p>
            <Popover portal align="end" width={220} padding="sm" title="Link expiry" trigger={<Button size="xs" variant="ghost">Change</Button>}>
              {({ close }) => (
                <ul className="flex flex-col gap-0.5">
                  {INVITE_EXPIRY.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        aria-current={option.id === expiry.id || undefined}
                        onClick={() => {
                          setExpiry(option);
                          close();
                        }}
                        className="flex h-9 w-full items-center rounded-control-sm px-2.5 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal aria-[current]:font-medium"
                      >
                        {option.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Popover>
          </div>
        </div>
      </Dialog>
      <p aria-live="polite" className="text-center text-label text-ink-muted">
        {sent || "No invites sent yet."}
      </p>
    </div>
  );
}
