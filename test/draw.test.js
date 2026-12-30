import test from "node:test";
import assert from "node:assert/strict";
import { judge } from "../src/judge.js";
import { chart, html, text, verdict } from "../src/draw.js";

const msg = (d, t, model = "model-a") => ({ time: new Date(2026, 0, 1 + d, 12, d % 60), text: t, agent: "Claude Code", model });
const some = judge([...Array.from({ length: 200 }, (_, i) => msg(i % 60, `fine ${i}`)), ...[3, 20, 20, 41, 41, 41, 42, 43].map((d) => msg(d, "fuck SECRETWORD", d > 40 ? "model-b" : "model-a"))]);
const bars = (s) => (s.match(/class="b"/g) || []).length;

test("the verdict names the circle and the reason", () => {
  const s = verdict(some, ["Claude Code"]);
  assert.match(s, /You are going to the 5th circle of hell/); assert.match(s, /Swore in 8 messages of 208/);
  assert.match(text(some), /-> 5 {2}Wrath/);
});
test("one bar is one message, and a crowded chart says when it is not", () => {
  assert.equal(bars(chart(some)), 8); assert.match(chart(some), /One black bar = one message/);
  const many = chart(judge(Array.from({ length: 900 }, (_, i) => msg(i % 2 ? 0 : 60, `fuck ${i}`))));
  assert.match(many, /One black bar = 4 messages/); assert.ok(bars(many) < 300);
});
test("a peak says what was new, or what you want it to say", () => {
  assert.match(chart(some), /new model: model-b/);
  assert.match(chart(some, { notes: { "2026-01-21": "She <broke> it" } }), /She &lt;broke&gt; it/);
});
test("no message ever gets into the output", () => {
  assert.ok(!/SECRETWORD|fuck/i.test(verdict(some, ["x"]) + chart(some) + text(some) + html([["chart", chart(some)]])));
});
test("a saint gets Limbo", () => assert.match(verdict(judge([msg(0, "please")]), ["Codex"]), /only going to Limbo/));
