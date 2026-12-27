import { FunnelChart } from "@kilnui/react/porcelain";

// Funnel chart: when the Ouse flooded York in February, how many homes in the flood zone heard the warning in time to act?
// Most of the loss is at the first step: people who never signed up for warnings.
const WARNING_STAGES = [
  { label: "Homes in the flood zone", value: 4820 },
  { label: "Signed up for warnings", value: 2910 },
  { label: "Warning reached them", value: 2640 },
  { label: "Moved things upstairs", value: 1710 },
];

export default function FloodWarningReach() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <FunnelChart title="Who heard the flood warning" description="River Ouse, York · February 2026" stages={WARNING_STAGES} unit="homes" labels={{ overall: "Acted on it" }} />
    </div>
  );
}
