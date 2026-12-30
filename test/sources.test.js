import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { claudeCode, codex, hermes, telegram, clean } from "../src/sources.js";

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), "bleep-"));
const lines = (f, rows) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, rows.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n")); };
const all = async (it) => { const out = []; for await (const x of it) out.push(x); return out; };
const at = (n) => `2026-09-0${n}T10:00:00.000Z`;

test("Claude Code: only what a person typed, once, with the model that had just answered", async () => {
  const d = dir(), user = (n, content, more = {}) => ({ type: "user", timestamp: at(n), version: "2.1.300", message: { role: "user", content }, ...more });
  const rows = [
    user(1, "first message"),
    { type: "assistant", timestamp: at(1), message: { model: "model-a", content: [] } },
    { type: "assistant", timestamp: at(1), message: { model: "<synthetic>", content: [] } },
    user(2, "second message", { origin: { kind: "human" }, promptSource: "sdk" }),
    user(3, [{ type: "text", text: "third message" }]),
    user(3, [{ type: "tool_result", content: "fuck" }]),
    user(3, "fuck, says a program", { origin: { kind: "task-notification" } }),
    user(3, "fuck, meta", { isMeta: true }),
    user(3, "fuck, subagent", { isSidechain: true }),
    user(3, "fuck, summary", { isCompactSummary: true }),
    user(3, "fuck, a script ran claude -p", { promptSource: "sdk" }),
    user(3, "fuck, another script", { entrypoint: "sdk-cli" }),
    user(3, "This session is being continued from a previous conversation. fuck"),
    user(3, "<command-name>/fuck</command-name>"),
    user(3, "[Request interrupted by user]"),
    { type: "attachment", timestamp: at(4), attachment: { type: "queued_command", commandMode: "prompt", prompt: "sent while it was working", origin: { kind: "human" } } },
    { type: "attachment", timestamp: at(4), attachment: { type: "queued_command", commandMode: "task-notification", prompt: "fuck" } },
    "{broken json",
  ];
  lines(path.join(d, "projects/p/one.jsonl"), rows);
  lines(path.join(d, "projects/p/resumed.jsonl"), rows);
  const got = await all(claudeCode(d));
  assert.deepEqual(got.map((m) => m.text), ["first message", "second message", "third message", "sent while it was working"]);
  assert.deepEqual(got.map((m) => m.model), [undefined, "model-a", "model-a", "model-a"]);
  assert.equal(got[1].version, "2.1.300");
  assert.equal(got[1].agent, "Claude Code");
});

test("Codex: typed messages, model from the turn", async () => {
  const d = dir(), say = (n, text, role = "user") => ({ type: "response_item", timestamp: at(n), payload: { type: "message", role, content: [{ type: "input_text", text }] } });
  lines(path.join(d, "sessions/2026/09/01/rollout.jsonl"), [
    { type: "session_meta", timestamp: at(1), payload: { cli_version: "0.200.0" } },
    say(1, "<environment_context>fuck</environment_context>"), say(1, "# AGENTS.md instructions fuck"),
    { type: "turn_context", timestamp: at(1), payload: { model: "model-b" } }, say(2, "hello codex"), say(2, "fuck", "developer"),
  ]);
  lines(path.join(d, "sessions/2026/09/01/script.jsonl"), [{ type: "session_meta", timestamp: at(1), payload: { cli_version: "0.200.0", source: "exec" } }, say(3, "fuck, a script")]);
  lines(path.join(d, "sessions/2026/09/01/sub.jsonl"), [{ type: "session_meta", timestamp: at(1), payload: { source: { subagent: "review" } } }, say(3, "fuck, a subagent")]);
  assert.deepEqual((await all(codex(d))).map(({ text, model, version, agent }) => ({ text, model, version, agent })), [{ text: "hello codex", model: "model-b", version: "0.200.0", agent: "Codex" }]);
});

test("Hermes: only the person who talks to it most, no scheduled jobs", async (t) => {
  let sqlite; try { sqlite = await import("node:sqlite"); } catch { return t.skip("this Node has no sqlite"); }
  const f = path.join(dir(), "state.db"), db = new sqlite.DatabaseSync(f);
  db.exec("create table sessions(id text, source text, user_id text, model text); create table messages(id integer primary key, session_id text, role text, content text, timestamp real)");
  db.exec("insert into sessions values('a','telegram','me','model-c'),('b','telegram','someone else','model-c'),('c','cron','me','model-c')");
  const add = db.prepare("insert into messages(session_id,role,content,timestamp) values(?,?,?,?)");
  for (const [s, r, c] of [["a", "user", "hello"], ["a", "user", "again"], ["a", "assistant", "fuck"], ["b", "user", "not me"], ["c", "user", "a job"]]) add.run(s, r, c, 1788256800);
  db.close();
  const got = await all(hermes(f));
  assert.deepEqual(got.map((m) => m.text), ["hello", "again"]);
  assert.equal(got[0].model, "model-c");
  assert.equal(got[0].time.getTime(), 1788256800000);
});

test("Telegram export: my side of a chat with a bot", async () => {
  const f = path.join(dir(), "result.json");
  fs.writeFileSync(f, JSON.stringify({ name: "Klava", type: "bot_chat", id: 777, messages: [
    { id: 1, type: "message", date_unixtime: "1788256800", from_id: "user1", text: "plain" },
    { id: 2, type: "message", date_unixtime: "1788256801", from_id: "user1", text: ["with ", { type: "bold", text: "bold" }] },
    { id: 3, type: "message", date_unixtime: "1788256802", from_id: "user777", text: "fuck, says the bot" },
    { id: 4, type: "message", date_unixtime: "1788256803", from_id: "user1", forwarded_from: "X", text: "forwarded" },
    { id: 5, type: "service", date_unixtime: "1788256804", text: "" } ] }));
  const got = await all(telegram(f));
  assert.deepEqual(got.map((m) => m.text), ["plain", "with bold"]);
  assert.equal(got[0].agent, "Klava");
});

test("Telegram export: groups are refused, because nobody says who you are", async () => {
  const f = path.join(dir(), "result.json");
  fs.writeFileSync(f, JSON.stringify({ name: "Team", type: "private_group", id: 5, messages: [] }));
  await assert.rejects(all(telegram(f)), /one chat with a bot/);
});

test("code, pasted text and quotes do not count as your words", () => {
  assert.equal(clean("look:\n```\nfuck = 1\n```\nok <system-reminder>shit</system-reminder>").replace(/\s+/g, " "), "look: ok");
  assert.equal(clean('<pasted_content id="1">shit</pasted_content id="1">mine').trim(), "mine");
  assert.equal(clean('[Replying to: "shit"]\nmine').trim(), "mine");
  assert.equal(clean("fuck ".repeat(2000)), "");
});

test("no history is not an error", async () => {
  const d = path.join(dir(), "nothing");
  assert.deepEqual([...(await all(claudeCode(d))), ...(await all(codex(d))), ...(await all(hermes(path.join(d, "x.db"))))], []);
});
