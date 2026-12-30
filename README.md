# go-to-hell

Which circle of Dante's hell are you going to for how you talk to your AI agent?

![You are going to the 9th circle of hell. Treachery: swore, then left for another model within the hour, 7 times](docs/verdict.png)

```sh
npx github:klava-labs/go-to-hell
```

It reads the history of Claude Code, Codex and Hermes that is already on your computer and opens two pictures you can save. There is no account, no install and no AI in it. Nothing leaves your machine, and your messages never appear in the pictures, only counts. Needs Node 18.17 or newer, 22.5 for Hermes.

## The law

| Circle | You end up here if |
|---|---|
| 1. Limbo | you did nothing below |
| 2. Lust | you have been with 5 or more models |
| 3. Gluttony | you sent 150 messages in one day |
| 4. Greed | you sent the same message twice in a row, 5 times or more |
| 5. Wrath | 3 of every 100 messages have a swear word |
| 6. Heresy | 2 of every 100 messages are "are you sure?" and the like |
| 7. Violence | 5 swearing messages within an hour |
| 8. Fraud | "please" and a swear word in the same message, 3 times |
| 9. Treachery | you swore at a model and were with another one within the hour, 3 times |

You go to the deepest one you qualify for. Those are Dante's rules, not ours.

## When did you lose it?

![Every time I swore at my AI agent, week by week](docs/chart.png)

The second picture has one black bar for every message with a swear word. The highest weeks say which model was new that week. You can add your own reasons:

```sh
npx github:klava-labs/go-to-hell --note "2026-09-06=She started fixing herself"
```

In the terminal you also get the models ranked by how often you swore right after they answered.

## An agent in Telegram

If your agent lives in Telegram, open the chat in Telegram Desktop, choose Export chat history, pick JSON, and point to the file:

```sh
npx github:klava-labs/go-to-hell --telegram result.json
```

## What counts

- Only what you typed. Code blocks, pasted text, tool output, subagents and prompts sent by scripts are left out.
- A message counts once, however creative it was. Praise counts too: "fucking brilliant" is still swearing.
- It knows English and Russian. Other languages look innocent.

## Add your language or your agent

A language is three patterns in [`src/words.js`](src/words.js). An agent is one function in [`src/sources.js`](src/sources.js) that returns what you typed and when. Both have tests next to them, and a pull request with either is very welcome.

## Others who count swearing

[swear-jar](https://github.com/charlesthomas/swear-jar) draws a yearly heatmap, [AgenticSwearJar](https://github.com/marcelpetrick/AgenticSwearJar) a dashboard, and [swearbench](https://github.com/AlenHay/swearbench) asks a language model to judge how mad you were.

MIT. Made by [Klava Labs](https://github.com/klava-labs), who keep a personal agent and swear at it.
