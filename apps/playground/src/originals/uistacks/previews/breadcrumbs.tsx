/* The same scene as Kiln's breadcrumbs demo, built from the UI Stacks original. */
import { Breadcrumbs, type BreadcrumbItem } from "../components/navigation/breadcrumbs";
import { Button } from "../components/actions/button";
import { Folder, HardDrive } from "lucide-react";
import { useState } from "react";

/* Breadcrumbs: a small file browser. Crumbs go up, folder buttons go down; a long trail folds its middle. */
interface DriveFolder {
  id: string;
  label: string;
  children?: DriveFolder[];
}

const DRIVE: DriveFolder = {
  id: "workspace",
  label: "Workspace",
  children: [
    {
      id: "marketing",
      label: "Marketing",
      children: [
        {
          id: "campaigns",
          label: "Campaigns",
          children: [
            {
              id: "spring-launch",
              label: "Spring launch",
              children: [
                { id: "assets", label: "Assets", children: [{ id: "social", label: "Social cuts" }, { id: "print", label: "Print" }, { id: "video", label: "Video" }] },
                { id: "briefs", label: "Briefs" },
                { id: "results", label: "Results" },
              ],
            },
            { id: "holiday", label: "Holiday 2026" },
          ],
        },
        { id: "brand", label: "Brand guidelines" },
      ],
    },
    { id: "finance", label: "Finance", children: [{ id: "invoices", label: "Invoices" }, { id: "payroll", label: "Payroll" }] },
    { id: "people", label: "People" },
  ],
};

/** The folders from the root down to the last id. */
const walk = (ids: string[]) =>
  ids.reduce<DriveFolder[]>((trail, id) => {
    const next = trail[trail.length - 1].children?.find((c) => c.id === id);
    return next ? [...trail, next] : trail;
  }, [DRIVE]);

export default function BreadcrumbsDemo() {
  const [trail, setTrail] = useState(() => walk(["marketing", "campaigns", "spring-launch", "assets"]));
  const here = trail[trail.length - 1];
  const items: BreadcrumbItem[] = trail.map((folder, i) => ({
    id: folder.id,
    label: folder.label,
    href: `/files/${trail
      .slice(1, i + 1)
      .map((f) => f.id)
      .join("/")}`,
    icon: i === 0 ? <HardDrive /> : undefined,
  }));
  return (
    <div className="flex w-full flex-col gap-4">
      <Breadcrumbs
        items={items}
        onNavigate={(_, index, event) => {
          // Route inside the demo instead of following the link.
          event.preventDefault();
          setTrail(trail.slice(0, index + 1));
        }}
      />
      <div className="flex flex-col gap-2">
        <p className="text-[13px] text-fg-muted">{here.children?.length ? `Folders in ${here.label}` : `${here.label} has no folders yet.`}</p>
        {here.children && here.children.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {here.children.map((child) => (
              <li key={child.id}>
                <Button size="sm" variant="outline" leadingIcon={<Folder />} onClick={() => setTrail([...trail, child])}>
                  {child.label}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
