# Thread Lab: presenter guide

Run sheet for the interactive part of our LongSocialBench talk. The demo is a single static page (`demo/index.html`) with no build step, no server, and no API keys. It works from GitHub Pages, from a local file, and offline.

## What the class should leave with

One idea, shown three ways: **a long-context model that has the whole thread in its window still has to (1) find the right part of the reply tree and (2) judge each comment in it correctly, and these are separate skills.**

| Step | Concept from the paper | Evidence in the paper |
|---|---|---|
| 1 · See it | Serialization destroys locality: a reply and its parent can sit far apart in the token stream | §3.1 (serialized thread with reply links); Table 6 (≈73K-token median, 662 mean nodes) |
| 2 · Answer it | The six capability surfaces; distractors are plausible wrong readings | Table 2/7, Table 9, App. F |
| 3 · Retrieve it | Flat, comment-level retrieval loses both evidence and structure | §5.4, Fig. 2, Table 18 |
| 4 · Find vs. judge | Localization vs. criterion application | §5.6, Tables 4, 21, 22 |
| 5 · The numbers | Model results across capabilities, workflows, and prompts | Tables 3, 14, 17 |

## Timing (about 4½ minutes of the 15)

| Time | Who | What to do | What to say |
|---|---|---|---|
| 0:00 | Presenter | Show the QR code (**Share link**) so people can open the page on their phones. Start on **1 · See it**, Tree view. | "This is one 41-comment debate. Humans read it as a tree." |
| 0:20 | Presenter | Switch to **Transcript · time order**, set Highlight to **The longest reply chain**. | "This is what the model reads. The 10 turns of one conversation are spread over lines 5 to 40, interleaved with five other branches. A real benchmark thread is 16× bigger." |
| 0:45 | Class | Go to **2 · Answer it**, open **Q3 (C4)**. Everyone answers on their phone *from the transcript*. Allow 60–75 s. | "Where does this chain permanently change topic? Use the transcript, like the model does." |
| 2:00 | Presenter | Answer on screen, reveal. Point out distractor A (an early mention that gets dropped) and C (where the keyword "academic freedom" first appears). | "Distractors are built from the mistakes models make: stopping at the first mention, or matching a keyword." |
| 2:30 | Presenter | **3 · Retrieve it**, Q2, BM25 k=5 → evidence recall 1/8. Drag k up to 12, then to 20. | "RAG retrieves comments by word overlap. It pulls in two decoys from other branches and misses replies like 'Love this.' The paper finds BM25/E5 recover only 20–31% of the evidence." |
| 3:15 | Class | **4 · Find vs. judge**: the scope is given, so label the 8 replies. Ask for a show of hands: "Who labeled #11 (the Netflix joke) as push back? Who labeled #15 (who'll patrol it?) as off topic?" | "Even with the region handed to you, people disagree. That's criterion application, which is 60% of Opus 4.7's gold-scope errors." |
| 4:15 | Presenter | Flash the oracle ladder (63.1 → 66.7 → 81.4 → 98.6). | "Knowing where to look helps a little. Knowing how to judge each comment is what closes the gap." |

Step 5 is for the Results section of the talk, or for anyone exploring later.

**If short on time:** skip step 4's labeling and just show the oracle ladder chart.
**If ahead of time:** in step 1, tap **#31** in the transcript view. The info bar shows how far it sits from its parent.

## Before class (do all of these)

- [ ] Enable GitHub Pages (repo Settings → Pages → Deploy from branch → `main` / root). The demo is then at https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/
- [ ] Open that URL in a **private window** on a **device that isn't ours** (classmate's phone + a lab machine). Click through all five steps.
- [ ] Check the QR code in **Share link** scans on both iPhone and Android.
- [ ] Turn on **A+** on the projector laptop and check the back row can read the transcript.
- [ ] Have the fallbacks below ready on the presenting laptop's desktop.

## Fallback plan

1. **No Wi-Fi / Pages down:** open `demo/index.html` directly from the zipped repo. Everything except the QR code works offline. Run it on the projector and have the class answer by show of hands.
2. **Projector laptop fails:** the other partner opens the same link on their laptop. Both of us should have the repo zipped locally.
3. **Browser problem:** use the screenshots in `demo/fallback/` (one per step, plus answer reveals), taken from the live page.

## Discussion-question ideas that build on the demo

Any of these could be the talk's "question for the class" (Part 4). Each one asks people to reason, not recall:

1. **Design choice.** "Gold scope gives +11 pp, but gold per-comment labels give Opus +18 pp. If you could add one stage to a RAG pipeline for threads *without* gold annotations, would you spend it on better localization or better labeling, and how would you build it?"
2. **Prediction.** "Switch the transcript to depth-first order. Would Q3 (find the chain's turning point) get easier for a model? What failure would remain even then?" (Depth-first keeps the chain contiguous, but the model still has to spot the boundary, and Q2/Q4 evidence is still spread out.)
3. **Extension.** "BM25 can't see authorship, so Q4 was hopeless for it. Sketch a retriever that would handle participant-trajectory questions. What would it need from the serialized format?"

## Files

```
demo/
  index.html          page structure (5 steps)
  style.css           light/dark tokens, layout
  app.js              UI: thread views, questions, retrieval lab, labeling, charts
  threadlib.js        core logic: serialize, parent distance, BM25, subtree retrieval, evidence recall
  data/thread.js      the synthetic 41-comment episode + 4 benchmark-style questions
  data/results.js     numbers transcribed from the paper (tables noted inline)
  reference/thread_tools.py   Python port of threadlib.js; prints the same numbers
  fallback/           screenshots for the no-demo fallback
```

To change a question or the thread, edit `data/thread.js` only. Each question carries its scope, criterion, gold option, evidence nodes, and per-distractor explanation. Then run `python3 demo/reference/thread_tools.py` to confirm the retrieval numbers still make the point.
