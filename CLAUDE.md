# CLAUDE.md

Working notes for AI coding assistants (and teammates) on this repository.

## What this is

A Gen AI course deliverable (Vanderbilt, "AI SOTA Paper Presentations"). Our team of two presents **LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads?** (Liu, Khaziev, Hakkani-Tür & Abdelzaher, EMNLP 2026, https://aclanthology.org/2026.emnlp-main.896/) in a 15-minute talk. The repo itself must stand alone as a learning resource.

- **This repo owner is responsible for the interactive demo (`demo/`).** The partner owns README sections 1–3 (problem, method, results/critique). Don't rewrite the `TODO` sections in `README.md` unless asked.
- Remote: https://github.com/ksagithub1/longsocialbench-paper-presentation (branch `main`). The demo's Pages URL is https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/. **Commit or push only when the owner asks.**
- Submission is a zipped repo plus a GitHub link. It has to work in a private browser window with no special access, so assume GitHub Pages serves from the repo root and the demo lives at `/demo/`.

Assignment requirements that constrain changes:
- The interactive component must *illuminate a technical concept*. Showing code or a video doesn't count.
- It must be reachable by a link, tested on a device other than ours, and have a fallback (`demo/fallback/`, `demo/DEMO_GUIDE.md`).
- README needs: problem, approach, key technical details, results, critique, pseudocode or documented code, figures, a demo link, and references (the paper plus at least 3 resources, each with a sentence on why it helps).
- The course explicitly penalizes generic, superficial AI-generated content. Every claim should be specific and traceable to the paper.

## Demo architecture (`demo/`)

Static page with no build step, no framework, no server, and no API keys. Opening `index.html` from disk must keep working, because that is the offline fallback.

| File | Role |
|---|---|
| `index.html` | Five step panels (`#p-see`, `#p-answer`, `#p-retrieve`, `#p-judge`, `#p-numbers`), routed by URL hash (`#see` … `#numbers`) |
| `app.js` | All UI: `ThreadView` (tree / transcript rendering), the questions, the retrieval lab, the labeling activity, HTML bar charts, tooltip, navigation |
| `threadlib.js` | Pure logic, runs in the browser and in Node: `buildIndex`, `serialize`, `parentDistances`, `tokenize`, `bm25Rank`, `retrieveTopK`, `retrieveSubtrees`, `evidenceRecall` |
| `data/thread.js` | `window.THREAD = {…}`: the synthetic episode and the 4 questions |
| `data/results.js` | `window.RESULTS = {…}`: paper numbers, each block annotated with its table |
| `reference/thread_tools.py` | Line-for-line Python port of `threadlib.js` (standard library only) |

### Rules that keep it working

- **No `fetch()`.** Data is loaded as `<script>` globals so `file://` works. Keep it that way.
- **`data/thread.js` must stay valid JSON after `window.THREAD =`.** The Python port parses it (`rsplit` on the last `window.THREAD =`): double quotes only, no trailing commas, no comments inside the object.
- **Keep `threadlib.js` and `thread_tools.py` in sync.** That covers tokenizer regex, stopword list, plural stripping, BM25 params (k1=1.2, b=0.75), and tie-break (score desc, then id asc). Run the parity check below after touching either.
- **Panel element ids must differ from the URL hashes.** They are `p-see` vs `#see`. If they matched, the browser would anchor-jump on load and hide the header. (This was a real bug.)
- **Use the `fill(el, ...kids)` helper, not native `replaceChildren`, when a child may be `null`.** Native `replaceChildren` prints the literal text "null".
- **Never measure layout inside a hidden panel.** Width is 0 there. Use `ResizeObserver` (see the error-audit segmented bar).
- Insert data-derived text with `textContent`/`h()`, never `innerHTML`.

### Thread and question data

- The thread is an **original synthetic r/ChangeMyView-style episode** written for this demo. Do not paste real benchmark items or real forum text into it, and keep the footer disclosure.
- Comment ids follow posting time (`t`). The six root replies (#1, #2, #3, #4, #12, #29) define branches A–F.
- Structural facts the questions depend on, so check them before editing comments:
  - The longest chain is #4→#8→#13→#17→#22→#27→#31→#35→#38→#39 (unique, depth 10). The Q3 gold answer is position 7 (#31).
  - #3 has exactly 8 direct replies, which are the Q2/step-4 scope; gold labels are in `labels`/`labelNotes`. #37 (in another branch) is the deliberate scope-error decoy, and #19/#37 are the lexical "zone" decoys for BM25.
  - OP's trajectory for Q4 is a narrowed claim (#23, #39); #36 is the partial-concession decoy.
- Each question carries `capability`, `stem`, `scope`, `criterion`, `evidence`, `options[]` (with `gold`, a `why` naming the error type, and `counts` for Q2), and `takeaway`.

### Paper numbers

- Every number in `results.js`, in on-page text, and in README must match a specific table or section of the paper. Cite the table next to it. Do not round differently from the paper, and do not invent per-capability human numbers: the human 72.4% is an overall mean on a 150-item sample.
- Commonly reused: baseline 43.9% (18-model mean), gold scope 55.0%, human 72.4%, best setting Opus 4.7 + option elimination 63.0%, CoT macro +2.4 pp, BM25/E5 evidence recall 0.201–0.310, oracle ladder 63.1 / 66.7 / 81.4 / 98.6 (Opus 4.7, 510-item subset), gold-scope error audit 60/16/14/10.

## Design conventions

- **Keep on-screen text short.** The owner found the first version word-heavy. Each step shows a short title, one `.idea` line, and one `.try` instruction. Longer explanations go in a collapsed `<details class="more">` ("Why this matters"). Answer feedback is one short line per option, with the rest under "Why it's hard". Prefer plain words ("evidence found", "where to look") over paper jargon ("evidence recall", "gold scope") in visible UI. Keep the precise terms and table citations in chart subtitles and table views.

- Color tokens live on `:root` in `style.css`. Dark mode is **defined explicitly** under both `@media (prefers-color-scheme: dark)` (guarded by `:root:not([data-theme="light"])`) and `:root[data-theme="dark"]`. When you add a token, add it to all three blocks.
- Only two accent colors carry meaning: `--s1` (blue: selected, retrieved, baseline) and `--s2` (orange: parent, gold evidence, second series). `--neg` is used only for negative bars in the diverging lift chart. `--s1…--s4` appear together only in the error-audit segmented bar.
- Branches are encoded by **position** (the six-lane gutter in transcript view), not color. A six-color palette failed colorblind-separation checks.
- Never encode with color alone. Pair it with a text badge ("its parent", "gold evidence"), a ring vs. fill, or a legend. Every chart has a "Table view".
- Charts are plain HTML/CSS bars: ≤16px thick, 4px rounded data end, square at the baseline, values at the tip (moved inside the bar when near the right edge), hairline grid.
- Must work at 390px width with no horizontal page scroll. The **A+** button enlarges text for the projector.

## Commands

```bash
# open the demo (macOS)
open demo/index.html

# reproduce the retrieval numbers shown in step 3
python3 demo/reference/thread_tools.py           # BM25 k=5
python3 demo/reference/thread_tools.py --k 12

# JS/Python parity check: both lines must print identical id lists
node -e 'global.window={};require("./demo/data/thread.js");const L=require("./demo/threadlib.js");for(const q of window.THREAD.questions)console.log(q.id,JSON.stringify(L.retrieveTopK(window.THREAD.comments,q.stem,5)))'
python3 -c 'import sys,json;sys.path.insert(0,"demo/reference");import thread_tools as t;th=t.load_thread();[print(q["id"],json.dumps(t.retrieve_top_k(th["comments"],q["stem"],5)).replace(" ","")) for q in th["questions"]]'

# serve over HTTP (to test the QR code / share link locally)
python3 -m http.server 8000   # then visit http://localhost:8000/demo/
```

After changing the UI, click through all five steps at desktop width and at ~390px, in both light and dark mode. If the screens changed meaningfully, refresh `demo/fallback/`.
