import { BuildHealth } from "@kilnui/react/porcelain/blocks";

export default function BuildHealthExample() {
  return (
    <BuildHealth
      headingLevel={3}
      scope="main · last 7 days"
      target={0.9}
      days={[
        { label: "Thu", rate: 0.93, runs: 48 },
        { label: "Fri", rate: 0.88, runs: 52 },
        { label: "Sat", rate: 0.96, runs: 11 },
        { label: "Sun", rate: 1, runs: 6 },
        { label: "Mon", rate: 0.81, runs: 64 },
        { label: "Tue", rate: 0.86, runs: 58 },
        { label: "Wed", rate: 0.91, runs: 61 },
      ]}
      reruns={38}
      rerunsDelta={-12}
      medianSeconds={402}
      medianDelta={4.3}
    />
  );
}
