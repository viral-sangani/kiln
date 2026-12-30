import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeBoard } from "../src/model.ts";
import { handoff, search, selectArtifact, themes } from "../server/source.ts";

const revision = (p) => ({
  design: p.design,
  id: 1,
  sdk: "0.2.0",
  reason: "Approved",
  dark: true,
  threads: p.draftThreads,
});
function board(kind = "agent", theme = "glass") {
  return makeBoard("test", { kind, name: "June", screen: "Overview", theme });
}

test("handoff parts preserve approved inheritance, tokens, notes and fixtures across later changes", () => {
  const p = board();
  p.sections = [
    { id: "shell", type: "Group", title: "Dashboard" },
    { id: "main", type: "Group", title: "Content" },
    { id: "sales", type: "Heading", title: "Approved title", controls: ["Button"] },
    { id: "table", type: "CatalogExample", title: "Records", slug: "records-table" },
    { id: "other", type: "Text", title: "Unrelated content" },
  ];
  p.directions = [
    {
      name: "Split",
      parents: [],
      placements: [
        { id: "shell", typography: "editorial", density: "compact" },
        { id: "main", parent: "shell", spacing: "wide" },
        { id: "sales", parent: "main", density: "relaxed" },
        { id: "table", parent: "main" },
        { id: "other" },
      ],
    },
  ];
  p.locks = ["Button"];
  p.frozen = ["table"];
  p.draftThreads = { sales: { at: "mobile", comments: [{ body: "Leave this title" }], resolved: false } };
  const frozen = JSON.parse(JSON.stringify(handoff(p, revision(p))));
  p.sections[2].title = "Changed later";
  p.design.elements.Button.label = "Other";
  const full = selectArtifact(frozen);
  assert.equal(full.files, undefined);
  assert.deepEqual(full.decisions.locks, ["Button"]);
  assert.deepEqual(full.decisions.frozen, ["table"]);
  assert.ok(full.tokens["--kiln-ink"]);
  assert.ok(full.tokens["--kiln-glass-action"]);
  assert.equal(full.notes[0].comments[0].body, "Leave this title");
  const single = selectArtifact(frozen, "section:sales");
  assert.match(single.source, /"typography": "editorial"/);
  assert.match(single.source, /"density": "relaxed"/);
  assert.match(single.source, /"spacing": "wide"/);
  assert.match(single.source, /Approved title/);
  assert.doesNotMatch(single.source, /Unrelated content|Changed later|RecordsTableDemo/);
  const group = selectArtifact(frozen, "section:main");
  assert.match(group.source, /Approved title/);
  assert.match(group.source, /RecordsTableDemo/);
  assert.doesNotMatch(group.source, /Unrelated content/);
  assert.match(selectArtifact(frozen, "control:Button").source, /kind="Button"/);
  assert.equal(selectArtifact(frozen, "control:Badge"), undefined);
  assert.equal(selectArtifact(frozen, "constructor"), undefined);
  const legacy = { source: "unchanged", filename: "old.tsx" };
  assert.deepEqual(selectArtifact(legacy), legacy);
  assert.equal(selectArtifact(legacy, "section:main"), undefined);
});

test("every catalog example and starter branch can ship in an independent, typed approval", (t) => {
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(".cache/approved-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = [];
  function compile(file) {
    const path = join(dir, "Approval" + files.length + ".tsx");
    writeFileSync(path, file.source);
    files.push(path);
  }
  for (const { id: theme } of themes) {
    const items = search(theme, "");
    for (let i = 0; i < items.length; i += 16) {
      const p = board("agent", theme);
      p.sections = items
        .slice(i, i + 16)
        .map(({ slug, name }) => ({ type: "CatalogExample", slug, id: slug, title: name }));
      p.directions = [{ name: "Study", parents: [], placements: p.sections.map(({ id }) => ({ id })) }];
      const approval = handoff(p, revision(p));
      compile(selectArtifact(approval));
      if (i === 0) compile(selectArtifact(approval, "section:" + items[0].slug));
    }
  }
  for (const kind of ["folio", "coast"]) {
    const p = board(kind);
    p.directions = [{ template: 3, name: "Fork", placements: [], parents: [3] }];
    p.design.primary = 8;
    const frozen = handoff(p, revision(p));
    const block = selectArtifact(frozen, "section:Lead section");
    assert.match(block.source, /"primary": 3/);
    assert.match(block.source, /region=\{"Lead section"\}/);
    compile(block);
    compile(selectArtifact(frozen, "control:Button"));
  }
  execFileSync(
    "pnpm",
    [
      "exec",
      "tsc",
      "--ignoreConfig",
      "--strict",
      "--noEmit",
      "--skipLibCheck",
      "--moduleResolution",
      "bundler",
      "--module",
      "ESNext",
      "--target",
      "ES2022",
      "--jsx",
      "react-jsx",
      ...files,
    ],
    { stdio: "inherit" },
  );
});
