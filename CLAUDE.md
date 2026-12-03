# CLAUDE.md

Working notes for AI coding assistants (and teammates) on this repository.

## What this is

A Gen AI course deliverable (Vanderbilt, "AI SOTA Paper Presentations"). Our team of two presents **LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads?** (Liu, Khaziev, Hakkani-Tür & Abdelzaher, EMNLP 2026, https://aclanthology.org/2026.emnlp-main.896/) in a 15-minute talk. The repo must stand alone as a learning resource.

- **The repo owner is responsible for the interactive demo (`demo/`).** The partner owns README sections 1–3. Don't rewrite the `TODO` sections in `README.md` unless asked.
- Remote: https://github.com/ksagithub1/longsocialbench-paper-presentation (branch `main`, GitHub Pages from root). The live demo is at https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/. **Commit or push only when the owner asks.**
- Submission is a zipped repo plus the GitHub link, and it must work in a private window with no special access.

Assignment rules that constrain changes: the demo must illuminate a technical concept (not just show code or video), be reachable by link, be tested on another device, and have a fallback (`demo/fallback/`). The README needs the full write-up and at least 3 extra references. The course penalizes generic AI-generated filler.

## The demo: Thread Detective

A playful 4-round game that should take **5 minutes, 10 at most**. The owner explicitly asked for it to be simple, step-by-step, soft-colored and fun, after an earlier detailed version was too long and wordy. Protect that: one action per screen, very little text, and no new rounds or panels unless asked.

| Round | Mechanic | Paper concept |
|---|---|---|
| 1 🧶 Untangle | Timed: tap each next reply in Leo and Sam's chain (#1→4→6→8→11→13→15→17) in the flat list; then a FLIP animation turns the list into a tree | The model only sees serialized text (Table 6: mean 662 messages) |
| 2 🤖 Be the AI | 2 multiple-choice questions answered from the flat list (turning point = #13; Maya partly changes her mind) | C4/C5 capabilities; best AI 63.0%, humans 72.4% |
| 3 🔎 Beat the search | Pick 3 messages to send vs. live BM25 top-3 (`[2, 19, 12]`, scores 4.43 / 3.51 / 3.22, 0 useful). "Useful" is the explicit list `search.useful` = #5 #7 #9 #10 #18, not "any reply to #2" (#16 replies to #2 but is off topic) | Table 18 (20–31% evidence recall), Table 14 |
| 4 ⚖️ Judge it | Card stack over the 6 replies to #2: for / against / off topic. #10 (joke) is "for", #7 (rhetorical question) is "against" | Table 21 oracle ladder 63.1 / 66.7 / 81.4 / 98.6 |

Stars: 1–3 per round, so 12 in total. The results screen shows 44% average AI, 63% best AI, 72% humans.

Navigation: the start page has a 3-step "How to play" box. Every round has ← Back, and the top-bar round buttons and results rows jump to any round. A finished round re-renders in **review mode** from `state.res[i]` (round 1 `{secs}`, round 2 `{answers}`, round 3 `{picked}`, round 4 `{choices}`), and its ↻ Try again calls `replay(i)`. Delayed callbacks are wrapped with `live()` or check `screenId`, so leaving mid-round never fires stale timers. URL hashes `#r1`–`#r4` and `#end` jump to a screen.

Results page ("You vs. AI"): it shows **only the current player's own answers**. There is no leaderboard and no backend, and nothing is sent anywhere; the owner explicitly removed a live class leaderboard and asked that no one else's responses be shown. Each card pairs one round with the paper's score for the same skill:
- Round 2 Q1 → C4 and Q2 → C5 (Table 3 baseline).
- Round 3 → search recall (Table 18).
- Round 4 → C3 (Table 3, the paper's own "how do replies split" example).
- Overall → % right on the 11 judgment items in rounds 2–4, against each model's full-context overall score (Table 13) and human readers (Table 15).

The data is `RESULTS.compareModels` and `RESULTS.compareSearch`. Keep the note that models answered the paper's questions on much longer threads, not this game's questions. Never present those numbers as AI answers to our items.

### Files

| File | Role |
|---|---|
| `index.html` | Shell: top bar with round progress, `#stage`, confetti canvas, share dialog |
| `app.js` | One function per screen (`intro`, `untangle`, `quiz`, `search`, `judge`, `finale`), with `show(i)` to navigate |
| `style.css` | Soft pastel tokens (light and dark), messages, cards, animations |
| `threadlib.js` | Pure logic shared with Node: `buildIndex`, `serialize`, `parentDistances`, `bm25Rank`, `retrieveTopK`, `retrieveSubtrees`, `evidenceRecall` |
| `data/thread.js` | `window.THREAD`: 20 messages, people's avatar colors, and each round's content (`untangle`, `quiz`, `search`, `judge`) |
| `data/results.js` | `window.RESULTS`: the handful of paper numbers used, each with its table |
| `reference/thread_tools.py` | Python port of `threadlib.js`. Prints round 1's chain spread and round 3's BM25 picks |

### Rules that keep it working

- **No `fetch()` and no build step.** `file://` must keep working because it's the offline fallback.
- **`data/thread.js` must stay valid JSON after `window.THREAD =`.** Python parses it, so use double quotes only, no trailing commas, and no comments inside the object.
- **Round 3 depends on the wording.** Keyword search must keep grabbing decoys (the idea itself, #19 "fire people", #12 "fire alarm") and miss the reactions. Reactions to #2 must not reuse query words ("people", "team", "idea", "fire"). After any text edit, run `python3 demo/reference/thread_tools.py` and confirm 0 of 3 picks are useful. Quote BM25 scores only from that script's output, since any wording change shifts them.
- **Compare like with like.** The results page's round 3 card uses recall (useful messages found ÷ 5), the same measure as the paper's Table 18. Claims about "all models" must hold for all 18 rows of the cited table, not just the 3 shown. The start page must keep its line saying the thread is an original example, not from the benchmark.
- **The round 1 hint names the next author** ("Find Sam's reply to #1") because #1 has two replies (#4 Sam, #19 Maya).
- Use the `fill()` helper, not native `replaceChildren`, when a child may be `null`. Insert text with `textContent`/`h()`, never `innerHTML`.
- Respect `prefers-reduced-motion`: confetti and the FLIP animation are skipped.

## Design conventions

- Soft pastel palette: cream background with blurred lavender, mint and peach blobs; white rounded cards (22px radius); violet accent. Dark mode is defined separately under both the media query and `[data-theme="dark"]`, so add any new token to all three blocks.
- Font: Nunito (Google Fonts) with a system fallback.
- Short text only: a title, one line of instruction, and a one-line robot ("🤖") takeaway per round, with a paper number in it. Never color alone; correct and incorrect states always carry ✓/✗ text.
- Must fit 360–390px phones with no sideways scroll. On narrow screens the top bar hides labels and stars.

## Commands

```bash
open demo/index.html                       # play locally (macOS)
python3 demo/reference/thread_tools.py     # check round 1 chain spread + round 3 keyword-search picks
python3 -m http.server 8000                # serve over HTTP to test the QR/share dialog → http://localhost:8000/demo/
```

After changing the game, play it through at desktop width and at about 390px, in light and dark mode, then refresh `demo/fallback/` (one screenshot per screen, named in play order).
