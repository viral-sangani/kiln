import { ProfitAndLoss } from "@kilnui/react/porcelain/blocks";

export default function ProfitAndLossExample() {
  return (
    <ProfitAndLoss
      headingLevel={3}
      months={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
      revenue={[142_000, 151_500, 148_200, 163_900, 171_400, 184_300]}
      costs={[104_300, 108_900, 110_200, 114_600, 117_800, 121_500]}
    />
  );
}
