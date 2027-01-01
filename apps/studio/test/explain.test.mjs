import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange } from "../src/ExplainGeometry.ts";
import { objects, sample } from "../src/explanation.ts";
import { explanation } from "../server/schema.ts";

const empty = { vertical: false, offsets: {}, strokes: [] };
test("object identity and percentages survive data updates and both canvas orientations", () => {
  const doc = explanation.parse(sample);
  const before = arrange(doc, empty);
  assert.equal(before.charts[0].mean, 96);
  assert.equal(objects(doc).get("hit"), "Hit · 80%");
  doc.charts[0].points[0].weight = 95;
  doc.charts[0].points[1].weight = 5;
  for (const vertical of [true, false]) {
    const result = arrange(doc, { ...empty, vertical });
    assert.equal(result.charts[0].mean, 39);
    assert.equal(result.edges[1].label, "Hit · 95%");
    assert.deepEqual(new Set(result.anchors.keys()), new Set(objects(doc).keys()));
    const moved = arrange(doc, { ...empty, vertical, offsets: { cache: { x: 45, y: -30 } } });
    assert.equal(moved.anchors.get("cache").x, result.anchors.get("cache").x + 45);
    assert.notEqual(result.edges[0].path, moved.edges[0].path);
    assert.equal(result.anchors.get("slow").y, moved.anchors.get("slow").y);
  }
});
test("chart-only boards support negative values and lines, and cycles lay out deterministically", () => {
  const chart = {
    id: "cost",
    type: "line",
    title: "Cost",
    points: [
      { id: "jan", label: "January", value: -8 },
      { id: "feb", label: "February", value: 6 },
    ],
  };
  const {
    charts: [line],
  } = arrange(explanation.parse({ title: "Cash flow", charts: [chart] }), empty);
  assert.ok(line.points[0].y > line.base && line.points[1].y < line.base);
  const doc = explanation.parse({
    ...sample,
    edges: [...sample.edges, { id: "return", from: "origin", to: "browser" }],
  });
  assert.equal(arrange(doc, empty).nodes.size, 4);
  assert.deepEqual(arrange(doc, empty), arrange(doc, empty));
});
test("the structured input rejects dangling references, unsafe IDs, mismatched weights and invalid data", () => {
  for (const item of [
    { title: "Empty" },
    { ...sample, edges: [{ id: "orphan", from: "cache", to: "absent" }] },
    { ...sample, nodes: [...sample.nodes, { id: "hit", label: "duplicate" }] },
    {
      ...sample,
      charts: [{ ...sample.charts[0], points: [{ id: "slow", label: "Slow", value: 0, weight: 0 }] }],
    },
    {
      ...sample,
      charts: [
        { ...sample.charts[0], points: [{ id: "slow", label: "Slow", value: 1, edge: "wrong", weight: 1 }] },
      ],
    },
    { title: "Invalid", nodes: [{ id: "constructor", label: "broken" }] },
    { ...sample, html: "<div>Not part of a drawing</div>" },
  ])
    assert.equal(explanation.safeParse(item).success, false);
});

test("a six-day line chart uses phone width and keeps the pin above the value", () => {
  const points = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label, i) => ({
    id: label.toLowerCase(),
    label,
    value: i + 8,
  }));
  const doc = explanation.parse({
    title: "Week",
    charts: [{ id: "time", title: "Travel", unit: "min", type: "line", points }],
  });
  const layout = arrange(doc, { ...empty, vertical: true });
  assert.equal(layout.width, 432);
  const [first, second] = layout.charts[0].points;
  assert.ok(second.x - first.x >= 64);
  assert.ok(layout.anchors.get(second.id).y <= second.y - 50);
});

test("a configured model takes priority and keeps the chat credential on the server", async (t) => {
  const { createServer } = await import("node:http");
  const { nodeAssistant } = await import("../server/on-device.ts");
  let sent;
  const server = createServer(async (req, res) => {
    let content = "";
    for await (const chunk of req) content += chunk;
    sent = { url: req.url, auth: req.headers.authorization, body: JSON.parse(content) };
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: "A chart reply." } }] }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const config = {
    STUDIO_CHAT_URL: "http://127.0.0.1:" + server.address().port + "/v1/chat/completions",
    STUDIO_CHAT_MODEL: "test-chat",
    STUDIO_CHAT_KEY: "test-only",
  };
  assert.equal(await nodeAssistant({ ...config, STUDIO_CHAT_DISABLED: "1" }), undefined);
  const assistant = await nodeAssistant(config);
  const messages = [{ role: "user", content: "Explain the chart" }];
  assert.equal(await assistant.run(messages, new AbortController().signal), "A chart reply.");
  assert.equal(sent.url, "/v1/chat/completions");
  assert.equal(sent.auth, "Bearer test-only");
  assert.deepEqual(sent.body, { model: "test-chat", messages, max_tokens: 600 });
});
