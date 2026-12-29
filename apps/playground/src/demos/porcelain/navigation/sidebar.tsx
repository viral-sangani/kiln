"use client";

import { LayerContainer } from "@kilnui/react";
import {
  Avatar,
  IconButton,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@kilnui/react/porcelain";
import { ChartColumn, ChevronsUpDown, FolderKanban, House, Inbox, LifeBuoy, Plus, Users } from "lucide-react";
import { useState } from "react";

// Sample data is invented for the playground. Every component and block takes its data through props.
const SIDEBAR_PROJECTS = [
  { id: "spring-launch", label: "Spring launch" },
  { id: "pricing-page", label: "Pricing page" },
  { id: "help-center", label: "Help center" },
];

export default function SidebarDemo() {
  const [page, setPage] = useState("Overview");
  const go = (label: string) => () => setPage(label);
  return (
    <LayerContainer className="h-[540px] w-full rounded-control has-[aside[data-variant=inset]]:rounded-panel-lg">
      <SidebarProvider className="h-full overflow-hidden rounded-[inherit]" mobileBelow={640}>
        <Sidebar variant="inset" label="Workspace">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<span className="grid size-5 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast">N</span>} tooltip="Northwind">
                  <span className="flex items-center justify-between gap-2">
                    Northwind
                    <ChevronsUpDown aria-hidden size={14} className="text-ink-faint" />
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<House />} active={page === "Overview"} onClick={go("Overview")}>
                    Overview
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Inbox />} badge={4} active={page === "Inbox"} onClick={go("Inbox")}>
                    Inbox
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<ChartColumn />} active={page === "Reports"} onClick={go("Reports")}>
                    Reports
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
            <SidebarGroup
              label="Projects"
              action={
                <IconButton aria-label="New project" size="xs" variant="ghost">
                  <Plus />
                </IconButton>
              }
            >
              <SidebarMenu>
                <SidebarMenuItem defaultOpen>
                  <SidebarMenuButton icon={<FolderKanban />}>Active</SidebarMenuButton>
                  <SidebarMenuSub>
                    {SIDEBAR_PROJECTS.map((project) => (
                      <SidebarMenuSubItem key={project.id}>
                        <SidebarMenuSubButton active={page === project.label} onClick={go(project.label)}>
                          {project.label}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Users />} active={page === "Team"} onClick={go("Team")}>
                    Team
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="border-t-0">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<LifeBuoy />} active={page === "Help"} onClick={go("Help")}>
                  Help
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<Avatar name="Mira Chen" size="xs" />} tooltip="Mira Chen" active={page === "Account"} onClick={go("Account")}>
                  Mira Chen
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset as="div">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line-soft px-3">
            <SidebarTrigger />
            <span aria-hidden className="h-4 w-px bg-line" />
            <p className="text-body font-medium text-ink">{page}</p>
          </header>
          <div className="grid flex-1 content-start gap-3 p-4 sm:grid-cols-3">
            {["Open tasks", "Due this week", "Shipped"].map((label, i) => (
              <div key={label} className="rounded-nested bg-inset p-4">
                <p className="text-label text-ink-muted">{label}</p>
                <p className="mt-1 text-title-sm font-semibold tabular-nums text-ink">{[24, 7, 112][i]}</p>
              </div>
            ))}
            <div className="h-40 rounded-nested bg-inset sm:col-span-3" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </LayerContainer>
  );
}
