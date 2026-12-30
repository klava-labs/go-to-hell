// Dante's Inferno, applied to a chat log. The sentence is the deepest circle you qualify for.
import { swears, doubts, polite } from "./words.js";
import { clean } from "./sources.js";

const HOUR = 3600e3, n = (x) => x.toLocaleString("en-US"), s = (x, one, many = one + "s") => `${n(x)} ${x === 1 ? one : many}`;
const date = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
const start = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate());

export const circles = [
  { name: "Limbo", place: "A quiet meadow with Homer and Plato. No pain. No way out." },
  { name: "Lust", place: "A storm blows you around in the dark and never sets you down." },
  { name: "Gluttony", place: "You lie in freezing mud while a three-headed dog has opinions." },
  { name: "Greed", place: "You push a boulder. It rolls back. You push the same boulder." },
  { name: "Wrath", place: "You fight everyone in a swamp. Forever. You are losing." },
  { name: "Heresy", place: "A tomb of your own. It is on fire." },
  { name: "Violence", place: "A river of boiling blood. Centaurs shoot you if you stand up." },
  { name: "Fraud", place: "You walk in a beautiful golden cloak. It is made of lead." },
  { name: "Treachery", place: "Frozen in a lake up to the face. Even your tears are ice." },
];

export function judge(input) {
  const messages = input.map((m) => ({ ...m, text: clean(m.text) })).filter((m) => m.text && !isNaN(m.time)).sort((a, b) => a.time - b.time);
  if (!messages.length) throw new Error("No messages found.");
  const total = messages.length, bad = messages.filter((m) => (m.swore = swears(m.text))), days = {}, by = {};
  let doubt = 0, twoFaced = 0, again = 0, left = 0, burst = 0, from = 0;
  messages.forEach((m, i) => {
    const prev = messages[i - 1], next = messages[i + 1], who = (x) => x.model || x.agent;
    days[date(m.time)] = (days[date(m.time)] || 0) + 1;
    if (doubts(m.text)) doubt++;
    if (m.swore && polite(m.text)) twoFaced++;
    if (prev && prev.text.toLowerCase() === m.text.toLowerCase()) again++;
    if (m.swore && next && next.time - m.time < HOUR && who(next) !== who(m)) left++;
    if (m.model) { const c = (by[m.model] ||= { model: m.model, total: 0, swore: 0 }); c.total++; if (m.swore) c.swore++; }
  });
  bad.forEach((m, i) => { while (m.time - bad[from].time > HOUR) from++; burst = Math.max(burst, i - from + 1); });
  const swore = bad.length, per = (x) => (100 * x) / total, busiest = Math.max(...Object.values(days)), models = Object.keys(by).length;
  const evidence = [
    [true, swore ? `${s(total - swore, "message")} without a swear word` : "Not one swear word"],
    [models >= 5, models ? `${s(models, "model")} so far` : "Faithful"],
    [busiest >= 150, `${s(busiest, "message")} in one day`],
    [again >= 5, `Sent the same thing again ${s(again, "time")}`],
    [per(swore) >= 3, `Swore in ${s(swore, "message")} of ${n(total)}`],
    [per(doubt) >= 2, `Did not believe it ${s(doubt, "time")}`],
    [burst >= 5, `${s(burst, "swearing message")} in one hour`],
    [twoFaced >= 3, `“Please” and a swear word in one message: ${n(twoFaced)}`],
    [left >= 3, `Swore, then left for another model within the hour: ${n(left)}`],
  ];
  const sins = circles.map((c, i) => ({ circle: i + 1, ...c, guilty: evidence[i][0], evidence: evidence[i][1] }));
  const sentence = sins.filter((x) => x.guilty).at(-1);
  if (sentence.circle > 1) sins[0].guilty = false;
  return { total, swore, sins, sentence, ...weeks(messages), models: Object.values(by).filter((m) => m.total >= 50).map((m) => ({ ...m, per100: Math.round((1000 * m.swore) / m.total) / 10 })).sort((a, b) => b.per100 - a.per100) };
}

function weeks(messages) {
  const first = start(messages[0].time), last = start(messages.at(-1).time), span = Math.round((last - first) / 864e5) + 1, unit = span > 45 ? "week" : "day", size = unit === "week" ? 7 : 1;
  const columns = Array.from({ length: Math.ceil(span / size) }, (_, i) => ({ from: new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * size), total: 0, count: 0, changed: [] })), known = new Set();
  for (const m of messages) {
    const i = Math.floor(Math.round((start(m.time) - first) / 864e5) / size), c = columns[i];
    c.total++; if (m.swore) c.count++;
    if (m.model && !known.has(m.model)) { known.add(m.model); if (i) c.changed.push(`new model: ${m.model}`); }
  }
  return { unit, columns: columns.map((c) => ({ ...c, from: date(c.from) })), until: date(last) };
}
