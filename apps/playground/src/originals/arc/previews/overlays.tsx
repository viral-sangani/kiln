/*
 * Arc previews: overlays, feedback and navigation. Each renders Arc's own vendored component with Kiln's sample data.
 * Layers portal into ArcScope's host on <body>, so they keep Arc's tokens.
 */
import { useState } from "react";
import { Archive, Copy, FileText, Folder, Heart, Inbox, Link2, Pencil, Search, Settings, Share2, ThumbsUp, Trash2, User } from "lucide-react";
import { Accordion } from "../vendor/registry/components/accordion/accordion";
import { Alert } from "../vendor/registry/components/alert/alert";
import { AnnouncementBar } from "../vendor/registry/components/announcement-bar/announcement-bar";
import { Badge } from "../vendor/registry/components/badge/badge";
import { BottomSheet } from "../vendor/registry/components/bottom-sheet/bottom-sheet";
import { Breadcrumb } from "../vendor/registry/components/breadcrumb/breadcrumb";
import { Button } from "../vendor/registry/components/button/button";
import { CommandPalette } from "../vendor/registry/components/command-palette/command-palette";
import { ContextMenu } from "../vendor/registry/components/context-menu/context-menu";
import { CookieConsent } from "../vendor/registry/components/cookie-consent/cookie-consent";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "../vendor/registry/components/dialog/dialog";
import { Drawer, DrawerContent, DrawerTrigger } from "../vendor/registry/components/drawer/drawer";
import { DropdownMenu } from "../vendor/registry/components/dropdown-menu/dropdown-menu";
import { EmptyState } from "../vendor/registry/components/empty-state/empty-state";
import { HoverCard, HoverCardProfile } from "../vendor/registry/components/hover-card/hover-card";
import { NotificationCenter } from "../vendor/registry/components/notification-center/notification-center";
import { OnboardingChecklist } from "../vendor/registry/components/onboarding-checklist/onboarding-checklist";
import { Pagination } from "../vendor/registry/components/pagination/pagination";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../vendor/registry/components/popover/popover";
import { Progress } from "../vendor/registry/components/progress/progress";
import { Reactions } from "../vendor/registry/components/reactions/reactions";
import { Skeleton } from "../vendor/registry/components/skeleton/skeleton";
import { Stepper } from "../vendor/registry/components/stepper/stepper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../vendor/registry/components/tabs/tabs";
import Toast from "../vendor/registry/components/toast/toast";
import { ToastStack, ToastStackProvider, useToastStack } from "../vendor/registry/components/toast-stack/toast-stack";
import { Tooltip } from "../vendor/registry/components/tooltip/tooltip";
import { TreeView } from "../vendor/registry/components/tree-view/tree-view";
import { UsageMeter } from "../vendor/registry/components/usage-meter/usage-meter";
import { UserMenu } from "../vendor/registry/components/user-menu/user-menu";
import { Input } from "../vendor/registry/components/input/input";
import { avatar } from "../media";

/* ---------- overlays ---------- */

function DialogPreview() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="secondary">Rename project</Button></DialogTrigger>
      <DialogContent title="Rename project" description="The new name shows everywhere, including shared links.">
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          <Input label="Project name" defaultValue="Q3 launch site" />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)" }}>
            <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
            <DialogClose asChild><Button>Save</Button></DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DrawerPreview() {
  return (
    <Drawer>
      <DrawerTrigger asChild><Button variant="secondary">Open filters</Button></DrawerTrigger>
      <DrawerContent title="Filters" description="Narrow the list of invoices." side="right">
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          <Input label="Customer" placeholder="Any customer" />
          <Input label="Minimum amount" type="number" placeholder="0" />
          <Button>Apply filters</Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function BottomSheetPreview() {
  return (
    <BottomSheet trigger={<Button variant="secondary">Share</Button>} title="Share board" description="Anyone with the link can view.">
      <div style={{ display: "grid", gap: "var(--space-3)" }}>
        <Button variant="secondary"><Link2 size={16} /> Copy link</Button>
        <Button variant="secondary"><Share2 size={16} /> Invite people</Button>
      </div>
    </BottomSheet>
  );
}

function PopoverPreview() {
  return (
    <Popover>
      <PopoverTrigger asChild><Button variant="secondary">Set reminder</Button></PopoverTrigger>
      <PopoverContent>
        <div style={{ display: "grid", gap: "var(--space-3)", padding: "var(--space-1)", width: 260 }}>
          <strong style={{ fontSize: "var(--text-sm)" }}>Remind me</strong>
          <Input label="When" defaultValue="Tomorrow, 9:00" />
          <PopoverClose asChild><Button size="sm">Save reminder</Button></PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TooltipPreview() {
  return (
    <div className="arc-row">
      <Tooltip content="Copy link"><Button variant="secondary" aria-label="Copy link"><Copy size={16} /></Button></Tooltip>
      <Tooltip content="Archive" side="bottom"><Button variant="secondary" aria-label="Archive"><Archive size={16} /></Button></Tooltip>
    </div>
  );
}

function HoverCardPreview() {
  return (
    <p style={{ margin: 0 }}>
      Reviewed by{" "}
      <HoverCard content={<HoverCardProfile name="Priya Okafor" role="Design lead" avatar={avatar("priya-okafor")} bio="Runs the design system and the Friday crit." stats={[{ label: "Reviews", value: 128 }, { label: "Projects", value: 9 }]} />}>
        <a href="#priya" onClick={(e) => e.preventDefault()}>Priya Okafor</a>
      </HoverCard>
    </p>
  );
}

function DropdownMenuPreview() {
  return (
    <DropdownMenu
      label="Actions"
      items={[
        { label: "Edit", icon: <Pencil size={15} /> },
        { label: "Duplicate", icon: <Copy size={15} /> },
        { label: "Share", icon: <Share2 size={15} /> },
        { label: "Delete", icon: <Trash2 size={15} />, destructive: true, separatorBefore: true },
      ]}
    />
  );
}

function ContextMenuPreview() {
  return (
    <ContextMenu
      label="File actions"
      items={[
        { id: "open", label: "Open", icon: <FileText size={15} /> },
        { id: "copy", label: "Copy link", icon: <Link2 size={15} /> },
        { id: "rename", label: "Rename", icon: <Pencil size={15} /> },
        { id: "delete", label: "Delete", icon: <Trash2 size={15} />, destructive: true },
      ]}
    >
      <div style={{ display: "grid", placeItems: "center", minHeight: 140, width: "100%", maxWidth: 420, border: "1px dashed var(--border-strong)", borderRadius: "var(--radius-panel)", color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
        Right-click or long-press here
      </div>
    </ContextMenu>
  );
}

function CommandPalettePreview() {
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <CommandPalette
        items={[
          { id: "new", label: "New project", group: "Create", icon: <Folder size={16} />, shortcut: "⌘N" },
          { id: "doc", label: "New document", group: "Create", icon: <FileText size={16} /> },
          { id: "search", label: "Search files", group: "Navigate", icon: <Search size={16} />, shortcut: "⌘P" },
          { id: "inbox", label: "Go to inbox", group: "Navigate", icon: <Inbox size={16} /> },
          { id: "settings", label: "Open settings", group: "Navigate", icon: <Settings size={16} />, shortcut: "⌘," },
          { id: "profile", label: "Edit profile", group: "Account", icon: <User size={16} /> },
        ]}
      />
    </div>
  );
}

function CookieConsentPreview() {
  return (
    <div style={{ position: "relative", width: "100%", minHeight: 260 }}>
      <CookieConsent strategy="absolute" position="bottom" storageKey="kiln-arc-preview-cookies" defaultValue={null} showReopenButton={false} policy={{ label: "Cookie policy", href: "#cookies" }} />
    </div>
  );
}

function UserMenuPreview() {
  return <UserMenu user={{ name: "Ines Marlow", email: "ines@tidewell.studio", plan: "Team plan", avatarSrc: avatar("ines-marlow") }} align="start" />;
}

function NotificationCenterPreview() {
  return (
    <NotificationCenter
      notifications={[
        { id: "1", title: "Priya commented on Homepage v3", description: "“Can we try the darker hero?”", time: "2m", actor: { name: "Priya Okafor", photo: avatar("priya-okafor") } },
        { id: "2", title: "Deploy finished", description: "tidewell.studio is live", time: "18m", tone: "success" },
        { id: "3", title: "Invoice overdue", description: "INV-0042 is 3 days late", time: "1h", tone: "warning", read: true },
      ]}
    />
  );
}

/* ---------- feedback ---------- */

function AlertBannerPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 520 }}>
      <Alert tone="info" title="Scheduled maintenance">Editing pauses for 10 minutes on Sunday at 02:00 UTC.</Alert>
      <Alert tone="warning" title="Card expires soon" onDismiss={() => undefined}>Update your payment method before 31 Dec.</Alert>
    </div>
  );
}

function BadgePreview() {
  return (
    <div className="arc-row">
      <Badge>Draft</Badge>
      <Badge tone="success" dot>Live</Badge>
      <Badge tone="warning">Pending</Badge>
      <Badge tone="danger" outline>Failed</Badge>
      <Badge color="violet" pill>Beta</Badge>
    </div>
  );
}

function ToastPreview() {
  return (
    <ToastStackProvider>
      <ToastDemo />
    </ToastStackProvider>
  );
}

function ToastDemo() {
  const { toast } = useToastStack();
  const [open, setOpen] = useState(true);
  return (
    <div className="arc-stack" style={{ position: "relative", minHeight: 260, maxWidth: 440 }}>
      <Toast title="Changes saved" description="Your profile is up to date." open={open} onOpenChange={setOpen} duration={60_000} />
      <div className="arc-row">
        <Button variant="secondary" onClick={() => toast({ type: "success", title: "Invite sent", description: "Theo will get an email shortly." })}>Show toast</Button>
        <Button variant="ghost" onClick={() => toast({ type: "error", title: "Upload failed", description: "hero-shot.png is over 10 MB.", action: { label: "Retry", onClick: () => undefined } })}>Show error</Button>
      </div>
      <ToastStack contained position="bottom-right" hotkey={false} />
    </div>
  );
}

function ProgressPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 420 }}>
      <Progress label="Uploading assets" value={64} showValue />
      <Progress label="Storage" value={18} max={20} showValue />
    </div>
  );
}

function SkeletonPreview() {
  return <div style={{ width: "100%", maxWidth: 420 }}><Skeleton avatar lines={3} /></div>;
}

function EmptyStatePreview() {
  return <EmptyState icon={<Inbox size={22} />} title="No invoices yet" description="Invoices you send show up here, with their payment status." action={<Button size="sm">Create invoice</Button>} />;
}

function UsageMeterPreview() {
  return <div style={{ width: "100%", maxWidth: 440 }}><UsageMeter label="Storage" unit="GB" limit={50} segments={[{ id: "media", label: "Media", value: 21.4 }, { id: "docs", label: "Documents", value: 9.2 }, { id: "backups", label: "Backups", value: 6.1 }]} /></div>;
}

function OnboardingChecklistPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 440 }}>
      <OnboardingChecklist
        title="Set up your workspace"
        defaultCompleted={["profile"]}
        steps={[
          { id: "profile", title: "Complete your profile", description: "Add a photo and your role." },
          { id: "invite", title: "Invite your team", description: "Projects are better together.", actionLabel: "Invite" },
          { id: "connect", title: "Connect a repository", description: "Deploy on every push.", actionLabel: "Connect" },
        ]}
      />
    </div>
  );
}

function ReactionsPreview() {
  return (
    <Reactions
      options={[{ id: "like", label: "Like", icon: ThumbsUp }, { id: "love", label: "Love", icon: Heart }]}
      defaultValue={[{ id: "like", count: 12, reacted: true }, { id: "love", count: 3, reacted: false }]}
    />
  );
}

function AnnouncementBarPreview() {
  return (
    <div style={{ width: "100%" }}>
      <AnnouncementBar
        id="kiln-arc-preview"
        dismissible={false}
        messages={[
          { id: "launch", message: "Shared views are here: one link for every filter.", action: { label: "Read more", href: "#" } },
          { id: "event", message: "Live Q&A on Thursday at 17:00 UTC.", action: { label: "Save a seat", href: "#" } },
        ]}
      />
    </div>
  );
}

/* ---------- navigation ---------- */

function TabsPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 480 }}>
      <Tabs defaultValue="overview">
        <TabsList aria-label="Project">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><p style={{ margin: 0, color: "var(--text-secondary)" }}>Three tasks are due this week. The launch review is on Thursday.</p></TabsContent>
        <TabsContent value="activity"><p style={{ margin: 0, color: "var(--text-secondary)" }}>Priya moved “Hero copy” to Review two hours ago.</p></TabsContent>
        <TabsContent value="settings"><p style={{ margin: 0, color: "var(--text-secondary)" }}>Members, notifications and integrations live here.</p></TabsContent>
      </Tabs>
    </div>
  );
}

function AccordionPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 520 }}>
      <Accordion
        items={[
          { title: "Can I change plans later?", content: "Yes. Upgrades apply at once; downgrades apply at the end of the billing period." },
          { title: "Do you offer refunds?", content: "Within 14 days of any charge, no questions asked." },
          { title: "Where is my data stored?", content: "In the region you pick when you create the workspace." },
        ]}
      />
    </div>
  );
}

function BreadcrumbsPreview() {
  return <Breadcrumb items={[{ label: "Workspace", href: "#" }, { label: "Projects", href: "#" }, { label: "Q3 launch", href: "#" }, { label: "Homepage" }]} />;
}

function PaginationPreview() {
  const [page, setPage] = useState(3);
  return <Pagination page={page} pageCount={12} onPageChange={setPage} />;
}

function StepperPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <Stepper current={1} steps={[{ id: "account", label: "Account", description: "Email and password" }, { id: "workspace", label: "Workspace", description: "Name and region" }, { id: "invite", label: "Invite", description: "Add teammates" }]} />
    </div>
  );
}

function TreeViewPreview() {
  return (
    <TreeView
      aria-label="Project files"
      defaultExpandedIds={["src", "components"]}
      nodes={[
        { id: "src", label: "src", children: [{ id: "components", label: "components", children: [{ id: "button", label: "button.tsx" }, { id: "dialog", label: "dialog.tsx" }] }, { id: "app", label: "app.tsx" }] },
        { id: "public", label: "public", children: [{ id: "favicon", label: "favicon.svg" }] },
        { id: "pkg", label: "package.json" },
      ]}
    />
  );
}

export const overlayPreviews = {
  dialog: DialogPreview,
  drawer: DrawerPreview,
  "bottom-sheet": BottomSheetPreview,
  popover: PopoverPreview,
  tooltip: TooltipPreview,
  "hover-card": HoverCardPreview,
  "dropdown-menu": DropdownMenuPreview,
  "context-menu": ContextMenuPreview,
  "command-palette": CommandPalettePreview,
  "cookie-consent": CookieConsentPreview,
  "user-menu": UserMenuPreview,
  "notification-center": NotificationCenterPreview,
  "alert-banner": AlertBannerPreview,
  badge: BadgePreview,
  toast: ToastPreview,
  progress: ProgressPreview,
  skeleton: SkeletonPreview,
  "empty-state": EmptyStatePreview,
  "usage-meter": UsageMeterPreview,
  "onboarding-checklist": OnboardingChecklistPreview,
  reactions: ReactionsPreview,
  "announcement-bar": AnnouncementBarPreview,
  tabs: TabsPreview,
  accordion: AccordionPreview,
  breadcrumbs: BreadcrumbsPreview,
  pagination: PaginationPreview,
  stepper: StepperPreview,
  "tree-view": TreeViewPreview,
};

import { scoped } from "../wrap";

/** The previews above, each in an ArcScope. arc.tsx loads this module the first time one of them is shown. */
export const previews = scoped(overlayPreviews);
