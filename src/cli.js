#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { claudeCode, codex, hermes, telegram } from "./sources.js";
import { chart, html, text, verdict } from "./draw.js";
import { judge } from "./judge.js";

const HELP = `go-to-hell: which circle of Dante's hell are you going to for how you talk to your AI agent?

Reads the history of Claude Code, Codex and Hermes on this computer. Nothing is sent anywhere.

  --telegram FILE    a chat with a bot, exported from Telegram Desktop as JSON (then only this chat counts)
  --since DATE       only messages from this day on, like 2026-09-01
  --note DATE=TEXT   your own words on the chart, like --note "2026-09-06=New version"
  --out DIR          where to put the pictures (default: ./go-to-hell)
  --no-open          do not open the result in a browser`;

async function main() {
  const { values: o } = parseArgs({ options: { telegram: { type: "string", multiple: true }, since: { type: "string" }, note: { type: "string", multiple: true, default: [] }, out: { type: "string", default: "go-to-hell" }, "no-open": { type: "boolean" }, help: { type: "boolean", short: "h" } } });
  if (o.help) return console.log(HELP);
  const home = (...p) => path.join(os.homedir(), ...p), env = process.env;
  const sources = o.telegram ? o.telegram.map(telegram) : [claudeCode(env.CLAUDE_CONFIG_DIR || home(".claude")), codex(env.CODEX_HOME || home(".codex")), hermes(path.join(env.HERMES_HOME || home(".hermes"), "state.db"))];
  const since = o.since && new Date(`${o.since}T00:00:00`), messages = [];
  if (since && isNaN(since)) throw new Error("--since wants a date like 2026-09-01");
  for (const s of sources) for await (const m of s) if (!since || m.time >= since) messages.push(m);
  if (!messages.length) throw new Error("No messages found. go-to-hell looks for Claude Code, Codex and Hermes on this computer, or takes --telegram FILE.");
  const r = judge(messages), agents = [...new Set(messages.map((m) => m.agent))], notes = Object.fromEntries(o.note.map((x) => [x.slice(0, 10), x.slice(11)]));
  const pictures = [["verdict", verdict(r, agents)], ["chart", chart(r, { notes })]];
  fs.mkdirSync(o.out, { recursive: true });
  for (const [name, svg] of pictures) fs.writeFileSync(path.join(o.out, `${name}.svg`), svg);
  const page = path.resolve(o.out, "index.html");
  fs.writeFileSync(page, html(pictures));
  console.log(text(r) + `\nPictures: ${page}`);
  if (!o["no-open"] && process.stdout.isTTY) {
    const [cmd, ...args] = process.platform === "darwin" ? ["open", page] : process.platform === "win32" ? ["cmd", "/c", "start", "", page] : ["xdg-open", page];
    spawn(cmd, args, { detached: true, stdio: "ignore" }).on("error", () => {}).unref();
  }
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; });
