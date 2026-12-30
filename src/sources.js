// Where the messages come from. Each source yields { time, text, agent, model?, version? } for what the person typed.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const jsonl = (dir) => { try { return fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(dir, f)); } catch { return []; } };
async function* rows(file) {
  for await (const line of readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity })) try { yield JSON.parse(line); } catch {}
}
const words = (c) => (typeof c === "string" ? c : Array.isArray(c) && !c.some((x) => x.type === "tool_result") ? c.map((x) => (typeof x === "string" ? x : x.text || "")).join("") : "");
const typed = (t) => t.trim() && !/^\s*(?:<|# AGENTS\.md|\[Request interrupted|Caveat:|This session is being continued)/.test(t);

// Code, pasted text, quotes and anything too long to be typed are not your words.
export function clean(t) {
  t = t.replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/<([a-z_-]+)[^>]*>[\s\S]*?<\/\1[^>]*>/g, " ").replace(/^\[Replying to: "[\s\S]*?"\]\s*$/gm, " ").replace(/^>.*$/gm, " ");
  return t.length > 3000 ? "" : t.trim();
}

export async function* claudeCode(home) {
  const seen = new Set();
  for (const file of jsonl(path.join(home, "projects"))) {
    let model, version;
    for await (const d of rows(file)) {
      const a = d.attachment;
      version = d.version || version;
      if (d.type === "assistant" && d.message?.model && !d.message.model.startsWith("<")) model = d.message.model;
      const queued = d.type === "attachment" && a?.type === "queued_command" && a.commandMode === "prompt";
      if (!queued && (d.type !== "user" || d.isMeta || d.isSidechain || d.isCompactSummary || d.isVisibleInTranscriptOnly)) continue;
      const from = (queued ? a : d).origin?.kind;
      if (from ? from !== "human" : d.promptSource === "sdk" || d.entrypoint?.startsWith("sdk")) continue; // a program wrote it, not you
      const text = words(queued ? a.prompt : d.message?.content), key = d.timestamp + text;
      if (!typed(text) || seen.has(key)) continue; // a resumed session copies the old one
      seen.add(key);
      yield { time: new Date(d.timestamp), text, agent: "Claude Code", model, version };
    }
  }
}

export async function* codex(home) {
  const seen = new Set();
  for (const file of [...jsonl(path.join(home, "sessions")), ...jsonl(path.join(home, "archived_sessions"))]) {
    let model, version;
    for await (const { type, timestamp, payload: p } of rows(file)) {
      if (type === "session_meta" && (p?.source === "exec" || typeof p?.source === "object")) break; // a script or a subagent
      if (type === "session_meta") version = p?.cli_version;
      if (type === "turn_context") model = p?.model || model;
      if (type !== "response_item" || p?.type !== "message" || p.role !== "user") continue;
      const text = words(p.content), key = timestamp + text;
      if (!typed(text) || seen.has(key)) continue;
      seen.add(key);
      yield { time: new Date(timestamp), text, agent: "Codex", model, version };
    }
  }
}

export async function* hermes(file) {
  if (!fs.existsSync(file)) return;
  let sqlite;
  try { sqlite = await import("node:sqlite"); } catch { return console.error("Hermes history found, but reading it needs Node 22.5 or newer."); }
  const db = new sqlite.DatabaseSync(file, { readOnly: true });
  try {
    const all = db.prepare("select m.content text, m.timestamp t, s.model model, coalesce(s.user_id, '') who from messages m join sessions s on s.id = m.session_id where m.role = 'user' and m.content is not null and s.source not in ('cron', 'subagent', 'webhook', 'api_server') order by m.timestamp").all();
    const n = {}; for (const m of all) n[m.who] = (n[m.who] || 0) + 1;
    const me = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    for (const m of all) if (m.who === me && typed(m.text)) yield { time: new Date(m.t * 1000), text: m.text, agent: "Hermes", model: m.model || undefined };
  } finally { db.close(); }
}

export async function* telegram(file) {
  const chat = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!["bot_chat", "personal_chat"].includes(chat.type)) throw new Error("A Telegram export has to be one chat with a bot, saved from Telegram Desktop as JSON.");
  for (const m of chat.messages) {
    if (m.type !== "message" || m.forwarded_from || m.from_id === `user${chat.id}`) continue;
    const text = words(m.text);
    if (text.trim()) yield { time: new Date(m.date_unixtime * 1000), text, agent: chat.name || "Telegram" };
  }
}
