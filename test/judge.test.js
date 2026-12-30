import test from "node:test";
import assert from "node:assert/strict";
import { judge } from "../src/judge.js";

const at = (day, min = 0) => new Date(2026, 0, 1 + day, 12, min), msg = (day, text, more = {}) => ({ time: at(day, more.min), text, agent: "Claude Code", model: "model-a", ...more });
const calm = (n, more) => Array.from({ length: n }, (_, i) => msg(i % 60, `fine ${i}`, more));
const circle = (extra, base = calm(300)) => judge([...base, ...extra]).sentence.circle;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test("each sin leads to its own circle", () => {
  assert.equal(circle([]), 1);
  assert.equal(circle(times(5, (i) => msg(i, `hi ${i}`, { model: `model-${i}` }))), 2);
  assert.equal(circle(times(150, (i) => msg(70, `more ${i}`))), 3);
  assert.equal(circle(times(6, (i) => msg(80, "continue", { min: i }))), 4);
  assert.equal(circle(times(12, (i) => msg(i * 5, `fuck ${i}`, { min: 30 }))), 5);
  assert.equal(circle(times(9, (i) => msg(i * 5, `are you sure ${i}`, { min: 30 }))), 6);
  assert.equal(circle(times(5, (i) => msg(80, `fuck ${i}`, { min: i }))), 7);
  assert.equal(circle(times(3, (i) => msg(80 + i, `please fix this shit ${i}`))), 8);
  assert.equal(circle(times(3, (i) => [msg(80 + i, `fuck ${i}`), msg(80 + i, `hello ${i}`, { model: "model-b", min: 9 })]).flat()), 9);
});

test("the deepest circle wins, and nobody is in Limbo and hell at once", () => {
  const r = judge([...calm(300), ...times(12, (i) => msg(80, `fuck ${i}`, { min: i }))]);
  assert.deepEqual(r.sins.filter((s) => s.guilty).map((s) => s.name), ["Wrath", "Violence"]);
  assert.equal(r.sentence.name, "Violence");
  assert.equal(r.sentence.evidence, "12 swearing messages in one hour");
});

test("counts messages, not words", () => {
  const r = judge([msg(0, "fuck fuck shit"), msg(1, "ok")]);
  assert.deepEqual([r.swore, r.total], [1, 2]);
});

test("a long history goes by week, a short one by day, and new models are marked", () => {
  const r = judge([...calm(300), msg(40, "fuck", { model: "model-b" })]);
  assert.equal(r.unit, "week"); assert.equal(r.columns.length, 9);
  assert.deepEqual([r.columns[5].count, r.columns[5].changed], [1, ["new model: model-b"]]);
  assert.deepEqual(r.columns[0].changed, []);
  const d = judge([msg(0, "a"), msg(3, "b")]); assert.equal(d.unit, "day"); assert.equal(d.columns.length, 4);
});

test("models are compared per 100 messages, and only when there are enough", () => {
  const r = judge([...calm(100), ...calm(90, { model: "model-b" }), ...times(10, (i) => msg(i, "fuck", { model: "model-b", min: i })), msg(1, "fuck", { model: "rare" })]);
  assert.deepEqual(r.models.map((m) => [m.model, m.per100]), [["model-b", 10], ["model-a", 0]]);
});

test("the verdict never contains a message", () => {
  assert.ok(!/SECRETWORD|fuck/i.test(JSON.stringify(judge([...calm(5), msg(1, "fuck SECRETWORD")]))));
});

test("no messages", () => assert.throws(() => judge([]), /No messages/));
