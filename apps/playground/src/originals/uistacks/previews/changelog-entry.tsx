/* The same scene as Kiln's changelog-entry demo, built from the UI Stacks original. */
import { ChangelogEntry } from "../components/marketing/changelog-entry";

export default function ChangelogEntryExample() {
  return (
    <ChangelogEntry
      version="v2.4"
      date="Dec 8, 2026"
      dateTime="2026-12-08"
      title="Charts follow your theme"
      description="Every chart now reads Kiln's data colours, so a custom theme reaches your dashboards with no extra code."
      changes={[
        { kind: "new", text: "Grouped bar chart with a tooltip per group and arrow-key navigation." },
        { kind: "improved", text: "Donut slices stay distinct at six segments in Dark." },
        { kind: "fixed", text: "Compare bars no longer shift when a period still has days to come." },
      ]}
      details={
        <>
          <p>Charts used to take a colour list as a prop. They now read the viz-1 to viz-5 tokens, so overriding those on any element rethemes every chart inside it.</p>
          <p>Passing your own colours still works and wins over the tokens. Nothing to change when you upgrade.</p>
        </>
      }
      author={{ name: "Noor Halvorsen", role: "Design engineer" }}
    />
  );
}
