import { circles } from "./judge.js";

const INK = "#10201d", GROUND = "#f7df1e", RED = "#c8201a", PALE = "#fbf6e6", W = 1600, H = 900;
const n = (x) => x.toLocaleString("en-US"), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nth = (x) => x + (["th", "st", "nd", "rd"][x] || "th");
const say = (x, y, t, size = 22, { bold, end, fill = INK } = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" font-weight="${bold ? 700 : 500}" fill="${fill}"${end ? ' text-anchor="end"' : ""}>${esc(t)}</text>`;
const box = (x, y, w, h, fill, more = "") => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"${more}/>`;
const page = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${box(0, 0, W, H, GROUND)}<g font-family="'Avenir Next Condensed','Roboto Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif">${body.join("")}</g></svg>`;

export function verdict(r, agents) {
  const { sentence: me } = r, top = 286, step = 58, out = [
    say(67, 118, me.circle === 1 ? "You are only going to Limbo." : `You are going to the ${nth(me.circle)} circle of hell.`, 74, { bold: true }),
    say(70, 172, `${me.name}. ${me.place}`, 31),
  ];
  r.sins.forEach((c, i) => {
    const x = 70 + i * 74, y = top + i * step, mine = c.circle === me.circle, on = mine || c.guilty, fill = on ? PALE : INK;
    if (on) out.push(box(x, y, W - 70 - x, step - 8, mine ? RED : INK));
    else out.push(box(x, y + step - 9, W - 70 - x, 1.5, INK));
    out.push(say(x + 18, y + 35, c.circle, 28, { bold: true, fill }), say(x + 52, y + 35, c.name, 28, { bold: on, fill }), say(W - 90, y + 35, c.evidence, 25, { end: true, fill }));
  });
  out.push(say(70, H - 36, `Judged by ${n(r.total)} messages to ${agents.join(", ")}`, 21), say(W - 70, H - 36, "github.com/klava-labs/go-to-hell", 21, { end: true }));
  return page(out);
}

export function chart(r, { notes = {} } = {}) {
  const base = 798, room = 540, left = 70, width = W - 140, cols = r.columns, slot = Math.min(width / cols.length, 90), gap = Math.max(2, slot * 0.16);
  const most = Math.max(1, ...cols.map((c) => c.count)), each = Math.max(1, Math.ceil(most / 135)), unit = Math.min(14, room / (most / each)), out = [];
  const x = (i) => left + i * slot, y = (c) => base - Math.ceil(c / each) * unit;
  cols.forEach((c, i) => { for (let j = 1; j <= Math.ceil(c.count / each); j++) out.push(box(x(i), base - j * unit, slot - gap, unit * 0.75, INK, ' class="b"')); });
  out.push(box(left, base, width, 2, INK));
  let last = -200;
  cols.forEach((c, i) => {
    const [yy, m, d] = c.from.split("-").map(Number), month = new Date(yy, m - 1, d).toLocaleString("en-US", { month: "short" });
    const label = r.unit === "day" ? `${month} ${d}` : i === 0 || cols[i - 1].from.slice(0, 7) !== c.from.slice(0, 7) ? month : "";
    if (label && x(i) - last > 80) { out.push(say(x(i), base + 30, label, 20)); last = x(i); }
  });
  const own = new Map(Object.entries(notes).map(([d, t]) => [cols.findLastIndex((c) => c.from <= d), t])), taken = [];
  const peaks = cols.map((c, i) => ({ i, ...c })).filter((c) => own.has(c.i) || c.count > 0).sort((a, b) => own.has(b.i) - own.has(a.i) || b.count - a.count);
  for (const p of peaks) {
    if (taken.length >= Math.max(3, own.size) || taken.some((t) => Math.abs(t - p.i) * slot < 230)) continue;
    taken.push(p.i);
    const words = own.get(p.i) || p.changed.slice(0, 2).join(", "), end = x(p.i) > W - 420, tx = end ? x(p.i) + slot - gap : x(p.i), ty = y(p.count) - (words ? 40 : 12);
    out.push(say(tx, ty, n(p.count), 24, { bold: true, end }));
    if (words) out.push(say(tx, ty + 26, words, 22, { end }));
  }
  out.push(say(67, 112, "Every time I swore at my AI agent", 66, { bold: true }), say(70, 162, `One black bar = ${each === 1 ? "one message" : `${each} messages`} with a swear word. One column = one ${r.unit}.`, 27),
    say(70, H - 26, `${n(r.swore)} of ${n(r.total)} messages, ${cols[0].from} to ${r.until}`, 21), say(W - 70, H - 26, "github.com/klava-labs/go-to-hell", 21, { end: true }));
  return page(out);
}

export function text(r) {
  const row = (c) => `  ${c.circle === r.sentence.circle ? "->" : c.guilty ? " x" : "  "} ${c.circle}  ${c.name.padEnd(10)} ${c.evidence}`;
  return ["", r.sentence.circle === 1 ? "You are only going to Limbo." : `You are going to the ${nth(r.sentence.circle)} circle of hell: ${r.sentence.name}.`, r.sentence.place, "", ...r.sins.map(row),
    ...(r.models.length > 1 ? ["", "Swearing messages per 100, by the model that had just answered:", ...r.models.map((m) => `  ${String(m.per100).padStart(5)}  ${m.model} (${n(m.total)} messages)`)] : []), ""].join("\n");
}

export const html = (pictures) => `<!doctype html><meta charset="utf-8"><title>go-to-hell</title><style>body{margin:0;background:${INK};font:18px system-ui;display:grid;gap:32px;padding:32px;justify-items:center}figure{margin:0;width:min(1200px,100%)}svg{width:100%;height:auto;display:block}button{margin-top:12px;font:inherit;padding:10px 18px;border:0;background:${GROUND};color:${INK};cursor:pointer}</style>
${pictures.map(([name, svg]) => `<figure id="${name}">${svg}<button>Save as PNG</button></figure>`).join("\n")}
<script>for(const f of document.querySelectorAll("figure"))f.querySelector("button").onclick=()=>{const i=new Image;i.onload=()=>{const c=document.createElement("canvas");c.width=3200;c.height=1800;c.getContext("2d").drawImage(i,0,0,3200,1800);const a=document.createElement("a");a.download=f.id+".png";a.href=c.toDataURL("image/png");a.click()};i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(f.querySelector("svg").outerHTML)}</script>`;
