import test from "node:test";
import assert from "node:assert/strict";
import { swears } from "../src/words.js";

test("finds swearing in English and Russian", () => {
  for (const t of ["what the fuck", "FUCKING hell", "this is bullshit", "wtf", "motherfucker", "you broke it, asshole", "goddamn it", "shitty code", "ffs",
    "это пиздец", "Блять", "бля", "заебала", "нахуй", "похуй", "хуйня", "ахуела", "сука", "гавно", "ёбаный", "долбоёб", "ебать круто", "пиздёж"]) assert.ok(swears(t), t);
});

test("leaves innocent words alone", () => {
  for (const t of ["Scunthorpe", "class assignment", "assert passes", "shiitake mushrooms", "cockpit", "hello", "peacock", "Dickens", "assess the bass", "analysis", "document", "grasshopper", "cocktail", "pass the hash", "shift it", "damping",
    "себе", "небо", "хлеба", "требует", "учеба", "художник", "похудел", "оскорблять", "скука", "рисунка", "употреблять", "команда", "колебался", "корабля", "Ебитда", "хуже", "барсука", "дубляж", "психует"]) assert.ok(!swears(t), t);
});
