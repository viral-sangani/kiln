"use client";

import { ArrowButton } from "@kilnui/react/porcelain";

export default function ArrowButtonDemo() {
  return (
    <section className="flex w-full max-w-md flex-col items-center gap-4 text-center">
      <h2 className="text-title font-medium text-ink">Dinner, decided in a minute</h2>
      <p className="text-body text-ink-muted">Tell us what is in the fridge and we will suggest three recipes you can cook tonight.</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ArrowButton>Find a recipe</ArrowButton>
        <ArrowButton variant="secondary" size="md">
          Browse the collection
        </ArrowButton>
      </div>
    </section>
  );
}
