import {
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
  Switch,
} from "@kiln/ui/porcelain";

/* Collapsible: advanced options tucked under a toggle. */
export default function CollapsibleDemo() {
  return (
    <Collapsible className="w-full max-w-sm rounded-panel bg-panel p-2 shadow-resting">
      <CollapsibleTrigger className="w-full justify-between">
        Advanced options
        <CollapsibleIndicator />
      </CollapsibleTrigger>
      <CollapsibleContent contentClassName="flex flex-col gap-4 px-3 pb-3 pt-1">
        <Switch label="Cache build dependencies" description="Reuses packages between runs." defaultChecked side="left" />
        <Switch label="Run tests in parallel" description="Splits the suite across four workers." side="left" />
      </CollapsibleContent>
    </Collapsible>
  );
}
