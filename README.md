# LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads?

Kevin Amanna and Andrew Whiteside, DS 5690 (Generative AI), paper presentation on Liu, Khaziev, Hakkani-Tür & Abdelzaher (EMNLP 2026). We tried to write this so someone who missed our talk could still read through it and get the paper.

**▶ Play the demo: [Thread Detective](https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/)**, a 5-minute game. You can also open [`demo/index.html`](demo/index.html) locally; it works offline.

Our slides are in [`slides/LongSocialBench-slides.pdf`](slides/LongSocialBench-slides.pdf), but everything in them is also covered below.

## Repository layout

```
README.md                  this file: the standalone write-up
slides/LongSocialBench-slides.pdf   the 15-minute talk deck
demo/
  index.html               Thread Detective, the interactive demo (open directly; no build, works offline)
  style.css · app.js       styling and game logic (4 rounds + results)
  threadlib.js             core logic: serialize a reply tree, parent distance, BM25, subtree retrieval, evidence recall
  data/thread.js           the synthetic 20-message thread and each round's content
  data/results.js          numbers from the paper (table noted beside each value)
  reference/thread_tools.py  Python port of threadlib.js with pseudocode; reproduces the demo's numbers
  DEMO_GUIDE.md            presenter guide, fallback plan, pre-class checklist
  fallback/                screenshots of every screen, for when the live demo fails
```

---

## 1. Problem and contribution

Think about a big Reddit or Hacker News post with a few hundred comments. Some people answer the original question, some reply to someone else's reply, a few go completely off topic, and every so often someone changes their mind halfway through. Models can now fit a whole thread like that in their context window (the median thread in this benchmark is about 73K tokens, and the longest is 119K). So it's easy to assume that if a model can read the whole thing, it understands it. This paper checks whether that's actually true, and for the most part it isn't.

The authors point out that earlier benchmarks only get at half of this problem (Table 1). Long-context benchmarks like LongBench, RULER and HELMET use long inputs, but they're documents or back-and-forth dialogues, so nothing branches. Social reasoning benchmarks like SocialIQA and ToMBench do ask about stance and intent, but on short passages where the evidence is already sitting right there. Nobody had tested long, branching, multi-person reply trees where the model has to find the right comments and then figure out what people actually meant.

To fill that gap, they built LongSocialBench: 1,462 multiple-choice questions written and checked by people, over 94 full threads from Hacker News, r/ChangeMyView and Stack Exchange. They split the questions into six capabilities (covered in section 2), ran 18 models through them under a bunch of different setups, and then ran a set of "oracle" experiments to figure out whether models were failing at finding the evidence or at interpreting it. Their conclusion in the abstract is that "the missing capability is not context access or prompting alone, but social understanding over structured reply trees."

## 2. How it works

### 2.1 A conversation is a tree, but the model gets a list

A thread is a rooted tree $T=(V,E)$: every comment $v\in V$ has one parent $p(v)$, and the original post is the root. A transformer can't take a tree as input, so the thread gets **serialized** into one long sequence, one line per comment. Each line has an id, parent id, depth and author, and then the text:

```
[12 | parent=ROOT | depth=0 | kayak ]  Is public transit free here?
[48 | parent=12   | depth=1 | busfan]  No — someone pays every ride.
[51 | parent=48   | depth=2 | city  ]  Who pays — riders or the city?
[52 | parent=48   | depth=2 | fares ]  Fares cover most of it.
```

```mermaid
flowchart LR
  subgraph Tree["Reply tree (what the thread is)"]
    R[01 This plan saves money] --> A[02 Only for small firms]
    R --> B[03 Who pays for it?]
    A --> C[04 Not true for mine]
    A --> D[05 My city tried this]
    B --> E[06 What about jobs?]
    C --> F[07 Ridership went up]
    F --> G[08 Not in the suburbs]
  end
  Tree -- serialize --> L["Flat list (what the model reads)<br/>01 · 02 · 03 · 04 · 05 · 06 · 07 · 08"]
```

**How this connects to transformers.** This is the part that clicked for us, since it goes back to how attention works. Attention doesn't know what a "reply" is. It only has tokens and where they are in the sequence:

$$\text{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V$$

Positional encodings like RoPE tell the model how far apart two tokens are in the text, not in the tree. If comments are listed in time order, different branches get mixed together, and a reply can end up hundreds of comments away from the comment it's answering. The only thing connecting them is `parent=48`. So the model has to look back from the reply and find the line that starts with `[48 |`, and it has to do that for every comment, and then again for that comment's parent, and so on. A bigger context window means the model can see everything, but it doesn't make that reconstruction any easier. Round 1 of our demo makes you do this by hand. It's harder than it sounds even with 20 messages, and the real threads average 662.

### 2.2 What is measured: six capabilities

| | Capability | Question it asks |
|---|---|---|
| C1 | Local social meaning | What is this comment doing: supporting, arguing, or neither? |
| C2 | Reply-pair interaction | Does the reply agree with its parent, push back, or add to it? |
| C3 | Collective structure | How do the positions across the thread fit together? |
| C4 | Temporal dynamics | Where does the argument change as the thread runs on? |
| C5 | Participant profile | Where does one person's stance shift? |
| C6 | Cross-subdiscussion | How do two branches of the same thread differ? |

C1 and C2 only need you to look at one comment or one reply pair. C3 through C6 need you to pull things together from all over the tree, and that's where models do worst.

### 2.3 How the inputs are prepared (the four families of settings)

1. **Full context.** The whole serialized thread plus the question.
2. **Reasoning prompts.** The model is told to list its evidence, follow how the argument changes, rule out wrong options and check itself.
3. **Flat retrieval.** A retriever (BM25 for words, E5 for meaning, or an LLM reranker) scores each comment against the question, and only the top $k$ comments are sent.
4. **Structure-aware retrieval.** Whole root-reply subtrees are sent instead, so each reply arrives with the comment it answers.

**BM25**, the word-match scorer used in demo round 3, scores comment $D$ against query $Q$:

$$\text{BM25}(D,Q)=\sum_{q\in Q}\text{IDF}(q)\cdot\frac{f(q,D)\,(k_1+1)}{f(q,D)+k_1\left(1-b+b\,\frac{|D|}{\text{avgdl}}\right)}$$

Here $f(q,D)$ is how many times the word shows up in the comment, with $k_1=1.2$ and $b=0.75$. Basically it rewards comments that share words with the question. That's the problem: a reply like "that would never work" doesn't share any words with the idea it's reacting to, so BM25 skips it. You can watch this happen in round 3.

**Evidence recall** is just the fraction of the comments you actually needed ($G$) that the retriever picked ($R$):

$$\text{Recall}(R,G)=\frac{|R\cap G|}{|G|}$$

### 2.4 Pseudocode

None of this is complicated to implement. A documented, runnable version is in [`demo/threadlib.js`](demo/threadlib.js), with a line-for-line Python port in [`demo/reference/thread_tools.py`](demo/reference/thread_tools.py).

```
SERIALIZE(tree, order = "time"):
    nodes ← sort comments by timestamp            # or depth-first for order = "dfs"
    return [ f"[{v.id} | parent={p(v) or ROOT} | depth={depth(v)} | {v.author}] {v.text}"
             for v in nodes ]

FLAT_RETRIEVE(comments, question, k):             # paper's BM25-k / E5-k
    scores ← { v : BM25(v.text, question) for v in comments }
    top    ← k highest-scoring comments
    return top sorted back into thread order       # the model still sees them as a list

SUBTREE_RETRIEVE(tree, k):                        # structure-aware variant
    branches ← children(root)
    return the k branches with the largest subtree size, each sent whole

EVALUATE(model, thread, question, options, setting):
    context ← SERIALIZE(thread)                    if setting = full
              FLAT_RETRIEVE(thread, question, k)   if setting = retrieval
              SUBTREE_RETRIEVE(thread, k)          if setting = structure
    answer  ← model(context, question, options)    # one of A–D
    return answer = gold
```

### 2.5 Splitting up finding and judging

To figure out where models were going wrong, the authors split answering a question into three steps and ran them with Claude Opus 4.7:

```mermaid
flowchart LR
  E["01 Enumerate<br/>find relevant comments and branches<br/><i>evidence localization</i>"] --> L["02 Label<br/>judge each against the question's criterion<br/><i>evidence interpretation</i>"] --> A["03 Aggregate<br/>combine the labels into an answer<br/><i>final reasoning</i>"]
```

Then they replaced one step at a time with correct human answers (the "oracle") to see which step was actually holding the model back. That's in section 3.

## 3. Results, critique, and application

### 3.1 Evidence

**All 18 models, 1,462 questions.**

| Setting | Accuracy |
|---|---|
| Random guessing (4 options) | 25.0% |
| Word-search retrieval (BM25) | 37.2% |
| Whole thread in context | **43.9%** |
| Right comments supplied (gold evidence scope) | 55.0% |
| Best setting of 29 (Claude Opus 4.7 + option elimination) | **63.0%** |
| Five human readers (separate, shorter set) | **72.4%** |

**By capability (18-model average, full context).** C1 59.8% · C2 50.7% · C3 40.8% · C4 43.0% · C5 42.7% · C6 38.6%. As soon as a question needs the whole tree (C3–C6) instead of one comment or pair (C1–C2), accuracy drops by 10 to 20 points.

Retrieval actually made things worse. Searching for the relevant comments only found 20–31% of the ones that mattered (20.1% for BM25 top-20, 31.0% for E5 top-50; Table 18), and it often scored lower than just giving the model the whole thread, especially on C3 (Fig. 2). Reasoning prompts helped a bit, but in the authors' words, "additional reasoning … does little to resolve the capabilities that require organizing evidence across larger thread structures" (§5.1).

**Oracle ladder (Claude Opus 4.7, 510 questions, Table 21).**

| Help given | Accuracy | Gain |
|---|---|---|
| None | 63.1% | |
| Told where to look (gold evidence) | 66.7% | +3.6 |
| Told how to judge (gold labels) | 81.4% | +18.3 |
| Both | 98.6% | +35.5 |
| Structured Enumerate→Label→Aggregate pipeline, no oracle | 70.0% | +6.9 |

This table was the most surprising part of the paper for us. Pointing the model at the right comments barely helped (+3.6). Telling it how to read those comments helped a lot (+18.3). With both it got 98.6%, so once it has the right labels it can put them together fine. The hard part isn't finding the evidence, it's understanding it.

### 3.2 Where this is useful

The obvious place this matters is any tool that summarizes discussions, like a "what's this Reddit thread saying" feature, a Slack recap bot, or moderation tools that try to spot pile-ons. Those all depend on C3–C5, which is exactly where models are weakest, so just pasting the whole thread in probably won't give you a reliable summary. It also matters for RAG. If you chunk a conversation into individual comments and retrieve by similarity, you lose who was replying to whom, which is a lot of the meaning. Sending whole branches, or at least keeping each reply's parent with it, seems like a better default. And the enumerate → label → aggregate setup got Claude from 63.1% to 70.0% with no new model, which is an easy thing to try in an agent pipeline.

### 3.3 Critique and open questions

We think the paper's main point holds up, but there are some things we'd push back on.

The data is pretty narrow. All 94 threads are English and text-only, from three sites, and two of those (CMV and Stack Exchange) are places where people are expected to argue carefully. Twitter/X quote chains, Discord, or threads in other languages would probably be messier and harder, and none of those were tested.

Multiple choice probably makes models look better than they are. With four options you can rule out wrong answers instead of actually understanding the thread, and the best-scoring setup in the paper literally is option elimination. Asking the model to write its own summary of the different sides would be a harder and more realistic test.

The human comparison is a little shaky. The 72.4% is from five people on a different, shorter set of questions, so it's not an apples-to-apples comparison with the models.

The input format never changes. Every model gets the same flat list with parent ids. We wondered how much of the C3–C6 gap is the model's fault versus the format's. An indented layout, or quoting each parent inside its reply, might help a lot, and the paper doesn't check.

The numbers will probably age fast. These threads are public, models keep getting better, and some of this could end up in training data. We think the oracle experiments are the part that will still be useful later, since you can rerun that method on any new model.

One question we kept coming back to: models are already better at C1/C2 (single comments and reply pairs) than at the whole-thread questions. So could a model label every comment itself and then combine those labels? If that works, it might close a lot of the 63 → 81 gap without a person labeling anything.

## 4. Interactive demo: Thread Detective

Our demo is a short game, 4 rounds and about 5 minutes. [Play it here](https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/).

1. **🧶 Untangle.** Follow one argument through the flat list the AI sees, then watch it untangle into a tree.
2. **🤖 Be the AI.** Answer two benchmark-style questions using only the flat list.
3. **🔎 Beat the search.** Pick 3 messages to send to the AI, then compare with live keyword search (BM25).
4. **⚖️ Judge it.** You're told where to look; sort each reply as for, against, or off topic.

The final **You vs. AI** page puts each player's own answers next to how Claude Opus 4.7, GPT-5, Gemini 2.5 Pro and the average AI score on the same skill in the paper (Tables 3, 13, 15 and 18). It shows only that player's results; nothing is sent anywhere.

We wrote the thread ourselves in the same format as the benchmark. It isn't taken from the benchmark. Model results come from the paper. The presenter guide is in [`demo/DEMO_GUIDE.md`](demo/DEMO_GUIDE.md).

To reproduce round 3's keyword-search picks from a terminal (standard library only), run:

```bash
python3 demo/reference/thread_tools.py
```

## 5. Question for the class

> **Telling Claude Opus 4.7 *how to judge* each reply raised its accuracy from 63% to 81%, but telling it *where to look* only raised it to 67%. Design a system that gets most of that 81% without a human labeling anything. Where would your design still fail, and what in the demo's "Judge it" round (the joke #10 or the rhetorical question #7) would break it?**

There isn't one right answer. You have to use a few things from the talk: single comments are easier than whole threads, labeling is the real bottleneck, and jokes and rhetorical questions can make a comment look like it means the opposite of what it does. One idea is to have the model label each comment with its parent attached, then combine the labels. But that still breaks where a comment's meaning depends on context *outside* its parent, such as a joke that only lands given earlier branches or a user whose stance drifts across the thread (C5).

Before that, we use the three questions on our last slide to warm up: (1) Why is a conversation tree more useful than a flat list? (2) Why isn't keyword search enough? (3) Why do models struggle even when given the right comments?

## References

**Paper.** Xinyi Liu, Rinat Khaziev, Dilek Hakkani-Tür, and Tarek F. Abdelzaher. 2026. LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads? In *Proceedings of the 2026 Conference on Empirical Methods in Natural Language Processing*, pages 20638–20660, Budapest, Hungary. Association for Computational Linguistics. https://aclanthology.org/2026.emnlp-main.896/

```bibtex
@inproceedings{liu-etal-2026-longsocialbench,
    title = "{L}ong{S}ocial{B}ench: Do Long-Context {LLM}s Understand Online Discussion Threads?",
    author = {Liu, Xinyi and Khaziev, Rinat and Hakkani-T{\"u}r, Dilek and Abdelzaher, Tarek F.},
    booktitle = "Proceedings of the 2026 Conference on Empirical Methods in Natural Language Processing",
    month = oct, year = "2026", address = "Budapest, Hungary",
    publisher = "Association for Computational Linguistics",
    url = "https://aclanthology.org/2026.emnlp-main.896/",
    doi = "10.18653/2026.emnlp-main.896",
    pages = "20638--20660"
}
```

**Additional resources**

- Hsieh et al. 2024. *RULER: What's the Real Context Size of Your Long-Context Language Models?* COLM 2024. Shows that advertised context windows overstate usable context on synthetic tasks, which is the baseline LongSocialBench pushes past with real, structured input.
- Bai et al. 2025. *LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-Context Multitasks.* ACL 2025. The closest "realistic long input" benchmark, useful for contrasting document-style inputs with reply trees.
- Tan, Niculae, Danescu-Niculescu-Mizil & Lee. 2016. *Winning Arguments: Interaction Dynamics and Persuasion Strategies in Good-Faith Online Discussions.* WWW 2016. The classic r/ChangeMyView study. It explains why CMV threads are a good testbed for stance shifts (the C4/C5 capabilities).
- Robertson & Zaragoza. 2009. *The Probabilistic Relevance Framework: BM25 and Beyond.* Foundations and Trends in Information Retrieval 3(4). The standard reference for the BM25 scoring function used in the demo's "Beat the search" round.
