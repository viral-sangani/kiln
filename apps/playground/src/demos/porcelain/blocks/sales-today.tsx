import { SalesToday } from "@kiln/ui/porcelain/blocks";

const YESTERDAY = [210, 140, 90, 70, 60, 110, 260, 520, 840, 1120, 1310, 1420, 1580, 1490, 1360, 1290, 1340, 1450, 1620, 1710, 1530, 1120, 760, 420];

const TODAY = [240, 150, 110, 60, 80, 130, 300, 610, 910, 1260, 1390, 1510, 1690, 1580, 920];

export default function SalesTodayExample() {
  return <SalesToday headingLevel={3} today={TODAY} yesterday={YESTERDAY} orders={214} />;
}
