# Thread Detective: presenter guide

A 4-round game, about 5 minutes per person. It's one static page (`demo/index.html`): no install, no keys, and it works offline.

**Live link:** https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/

## The one idea

Giving AI the whole thread isn't enough. It has to **find** the right messages and then **judge** them correctly, and it struggles with both.

## The rounds

| Round | What players do | What it shows (paper) |
|---|---|---|
| 🧶 Untangle | Follow Leo and Sam's argument through the flat list, tapping each next reply against the clock. Then hit **Untangle** to watch it become a tree. | The model only sees a flat list; real threads average 662 messages (Table 6). |
| 🤖 Be the AI | Answer 2 questions from the flat list: where the argument turns, and whether Maya changed her mind. | Temporal (C4) and participant (C5) questions; best AI 63%, humans 72% (Tables 13, 15). |
| 🔎 Beat the search | Pick 3 messages to send to the AI. Then compare with what keyword search (live BM25) sends: the idea itself, a different conversation, and a fire-alarm story. | Search finds only 20–31% of needed evidence, and every search method underperforms the full thread (Tables 14, 18). |
| ⚖️ Judge it | Told where to look, sort 6 reply cards: 👍 for / 👎 against / 🤷 off topic. The joke and the rhetorical question are the traps. | Telling the best model where to look: 63→67%. Telling it how to judge: 81%. Both: 99% (Table 21). |

## Running it in class (about 6 minutes)

1. **0:00** Click **Share** to show the QR code. Everyone opens it on their phone and taps **Start**.
2. **0:30** Let everyone play. Walk around; the game explains itself.
3. **5:00** Each player ends on their own **You vs. AI** page, showing their answers next to Claude Opus 4.7, GPT-5, Gemini 2.5 Pro and the average AI on the same skills.
4. **5:30** Ask: "Who beat the AI on the card-sorting round? Who got the joke card wrong?" A show of hands makes the point that judging is hard even when you know where to look.

**Moving around:** every round has **← Back**, and the round numbers in the top bar jump to any round. A finished round opens in review mode (your time, answers, picks or sorts) with **↻ Try again**. When presenting, you can also add `#r1`–`#r4` or `#end` to the URL.

## Before class

- [ ] Open the live link in a **private window** on someone else's phone and play to the end.
- [ ] Scan the QR code from the projector with both an iPhone and an Android phone.
- [ ] Have the fallbacks below ready.

## If something breaks

1. **No Wi-Fi:** open `demo/index.html` from the zipped repo on the projector laptop. Everything works offline except the QR code. Play one round on screen and have the class call out answers.
2. **Laptop fails:** the other partner opens the live link.
3. **Nothing works:** walk through the screenshots in `demo/fallback/` (one per screen, in order).

## Discussion-question ideas

1. "Telling the model *how to judge* helped far more than telling it *where to look*. How would you build that into an AI system without a human labeling every message?"
2. "Keyword search sent a fire-alarm story. Design a search that would have found the replies to Priya's idea. What would it need to know about the thread?"

## Editing the game

Everything content-related is in `data/thread.js`: the messages, the 2 quiz questions, the search question, and the judge labels. After editing, run `python3 demo/reference/thread_tools.py` to check what keyword search picks.
