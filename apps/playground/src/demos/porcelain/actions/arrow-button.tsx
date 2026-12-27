import { ArrowButton } from "@kiln/ui/porcelain";

export default function ArrowButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ArrowButton>Start building</ArrowButton>
      <ArrowButton variant="secondary" size="md">
        Book a demo
      </ArrowButton>
    </div>
  );
}
