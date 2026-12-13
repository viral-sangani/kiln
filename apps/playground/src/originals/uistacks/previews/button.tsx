/* The same scene as Kiln's button demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the ripple press effect. */
import { Button } from "../components/actions/button";
import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";

export default function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" leadingIcon={<Plus />}>
          New invoice
        </Button>
        <Button variant="secondary">Export</Button>
        <Button variant="outline" trailingIcon={<ArrowRight />}>
          Continue
        </Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs">Extra small</Button>
        <Button size="sm" shape="rounded">
          Small
        </Button>
        <Button
          size="lg"
          loading={saving}
          onClick={() => {
            setSaving(true);
            setTimeout(() => setSaving(false), 1600);
          }}
        >
          {saving ? "Saving" : "Save changes"}
        </Button>
        <Button size="lg" variant="secondary" shortcut={["⌘", "K"]}>
          Search
        </Button>
        <Button size="lg" variant="outline">
          Add to cart
        </Button>
      </div>
    </div>
  );
}
