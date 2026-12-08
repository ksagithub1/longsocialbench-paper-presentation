# LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads?

This repository is our learning resource for Liu, Khaziev, Hakkani-Tür & Abdelzaher (EMNLP 2026), which we presented for the AI SOTA Paper Presentations in DS 5690. It was put together by Kevin Amanna and Andrew Whiteside, and our goal was for anyone to be able to read through it and understand the paper without us being in the room.

**▶ Play the demo: [Thread Detective](https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/)**, a 5-minute game. You can also open [`demo/index.html`](demo/index.html) locally; it works offline.

**Slides:** [`slides/LongSocialBench-slides.pdf`](slides/LongSocialBench-slides.pdf) (13 slides; supplementary, since this README is complete without them).

**Read in order:** 1 Problem → 2 How it works → 3 Results & critique → 4 Interactive demo → 5 Question for the class → References.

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

**The limitation.** A popular Reddit or Hacker News post can collect hundreds of comments, and those comments are rarely simple. Some answer the original post, some reply to a reply, some go completely off topic, and some people change their minds halfway through the discussion. Context windows have now grown large enough to hold an entire thread (the median benchmark thread is about **73K tokens**, and the longest is 119K), so it is easy to assume that a model that can *read* a whole thread can also *understand* it. This paper tests whether that assumption actually holds. As the authors put it, "it remains unclear whether current systems can understand such discussions as structured social interaction" (§1).

**What earlier work did.** Before this paper, there were two kinds of benchmarks, and each of them only covered half of the problem (Table 1). Long-context benchmarks like LongBench, RULER and HELMET test long inputs, but those inputs are documents or linear dialogues where nothing branches. Social-reasoning benchmarks like SocialIQA and ToMBench test stance, intent and theory of mind, but on short passages where the relevant evidence is already in front of the model. Neither one tests **branching, multi-party reply trees** at real length, where the model has to not only find the evidence, but also interpret it socially.

**What this paper adds.** The paper contributes three things:

1. **A benchmark** of **1,462** verified, human-authored, 4-option questions over **94** complete threads from Hacker News, Reddit r/ChangeMyView and Stack Exchange.
2. **A capability taxonomy** of six capabilities, ranging from reading a single comment to reasoning over the whole tree (see section 2).
3. **A diagnosis** of **18 models** across full context, reasoning prompts, retrieval and structure-aware retrieval, followed by oracle experiments that separate *finding* the evidence from *interpreting* it. Their headline finding is that "the missing capability is not context access or prompting alone, but social understanding over structured reply trees" (abstract).

## 2. How it works

### 2.1 A conversation is a tree, but the model gets a list

A thread is a rooted tree $T=(V,E)$. Each comment $v\in V$ has one parent $p(v)$, and the original post is the root. A transformer cannot take a tree as input. The thread is **serialized** into one token sequence with one line per comment, carrying four fields and then the text:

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

**Connection to the transformer.** This was the part of the paper we found the most insightful, because it ties directly back to the transformer as we studied it in class. Self-attention has no built-in understanding of what "reply to" means, and all it has to work with are tokens and their positions:

$$\text{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V$$

Positional encodings (such as RoPE) tell the model how far apart two tokens are *in the sequence*, not how far apart they are in the tree. When the list is in time order, sibling branches interleave, which means a reply can sit hundreds of comments (thousands of tokens) away from its parent. The only link between them is the string `parent=48`, so to use it the model has to attend from the reply back to whichever earlier line begins with `[48 |`. That is a long-range, content-addressed lookup, and it has to be repeated for every comment and chained across every level of depth. A bigger context window lets the model *see* every comment, but it does not make rebuilding the tree any easier. Round 1 of our demo has you do this lookup by hand, and we found that it is surprisingly difficult even with only 20 messages.

### 2.2 What is measured: six capabilities

| | Capability | Question it asks |
|---|---|---|
| C1 | Local social meaning | What is this comment doing: supporting, arguing, or neither? |
| C2 | Reply-pair interaction | Does the reply agree with its parent, push back, or add to it? |
| C3 | Collective structure | How do the positions across the thread fit together? |
| C4 | Temporal dynamics | Where does the argument change as the thread runs on? |
| C5 | Participant profile | Where does one person's stance shift? |
| C6 | Cross-subdiscussion | How do two branches of the same thread differ? |

C1–C2 need one comment or one reply pair. C3–C6 need evidence gathered from across the whole tree.

### 2.3 How the inputs are prepared (the four families of settings)

1. **Full context.** The whole serialized thread plus the question.
2. **Reasoning prompts.** The model is told to list its evidence, follow how the argument changes, rule out wrong options and check itself.
3. **Flat retrieval.** A retriever (BM25 for words, E5 for meaning, or an LLM reranker) scores each comment against the question, and only the top $k$ comments are sent.
4. **Structure-aware retrieval.** Whole root-reply subtrees are sent instead, so each reply arrives with the comment it answers.

**BM25**, the word-match scorer used in demo round 3, scores comment $D$ against query $Q$:

$$\text{BM25}(D,Q)=\sum_{q\in Q}\text{IDF}(q)\cdot\frac{f(q,D)\,(k_1+1)}{f(q,D)+k_1\left(1-b+b\,\frac{|D|}{\text{avgdl}}\right)}$$

Here $f(q,D)$ is how often the term appears in the comment, and $k_1=1.2$, $b=0.75$. It rewards *shared words*, so it cannot tell that a reaction with no shared words (like the replies to #2 in round 3) is about the idea.

**Evidence recall** measures how much of the gold evidence set $G$ a retriever's picks $R$ recover:

$$\text{Recall}(R,G)=\frac{|R\cap G|}{|G|}$$

### 2.4 Pseudocode

The core steps are short enough for another student to implement on their own. A documented, runnable version is in [`demo/threadlib.js`](demo/threadlib.js), with a line-for-line Python port in [`demo/reference/thread_tools.py`](demo/reference/thread_tools.py).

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

### 2.5 The paper's fix: separate finding the evidence from judging it

To understand *where* models go wrong, the authors broke the process of answering into three stages and ran them with Claude Opus 4.7:

```mermaid
flowchart LR
  E["01 Enumerate<br/>find relevant comments and branches<br/><i>evidence localization</i>"] --> L["02 Label<br/>judge each against the question's criterion<br/><i>evidence interpretation</i>"] --> A["03 Aggregate<br/>combine the labels into an answer<br/><i>final reasoning</i>"]
```

They then swapped in human (oracle) answers for one stage at a time, which allowed them to see which stage was really holding the model back. These results are discussed in section 3.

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

**By capability (18-model average, full context).** C1 59.8% · C2 50.7% · C3 40.8% · C4 43.0% · C5 42.7% · C6 38.6%. Once a question requires the whole tree (C3–C6) rather than one comment or one reply pair (C1–C2), accuracy falls by about 10 to 20 points.

**Retrieval hurts.** Flat retrieval was able to recover only **20–31%** of the gold evidence comments (BM25 top-20 recovers 20.1%, E5 top-50 recovers 31.0%; Table 18). Flat retrieval often scores *below* simply giving the model the full thread, and the drop is worst on C3 (Fig. 2). Reasoning prompts generally help, but "additional reasoning … does little to resolve the capabilities that require organizing evidence across larger thread structures" (§5.1).

**Oracle ladder (Claude Opus 4.7, 510 questions, Table 21).**

| Help given | Accuracy | Gain |
|---|---|---|
| None | 63.1% | |
| Told where to look (gold evidence) | 66.7% | +3.6 |
| Told how to judge (gold labels) | 81.4% | +18.3 |
| Both | 98.6% | +35.5 |
| Structured Enumerate→Label→Aggregate pipeline, no oracle | 70.0% | +6.9 |

This was the result that stood out to us the most. *Understanding* the evidence is a much bigger problem for these models than *finding* it. Giving the model the right comments only adds 3.6 points, but giving it the correct labels adds 18.3. With both kinds of help, it reaches 98.6%, which tells us that the final step of putting the labels together is not where the model is struggling.

### 3.2 Where this is useful

We think these findings matter most for anyone building tools on top of online discussions. Anything that summarizes a Reddit or Slack thread, flags pile-ons, or reports "what the community thinks" depends heavily on C3–C5, and based on these results, simply pasting the whole thread into a model will often get the big picture wrong. This also has implications for **RAG design**, since chunking a conversation into separate comments and retrieving by similarity throws away the reply structure that gives those comments meaning. Retrieving whole branches, or keeping the parent attached to each reply, is a better starting point. Finally, for **agent pipelines**, an explicit enumerate → label → aggregate loop gave a +6.9-point improvement without needing a new model at all.

### 3.3 Critique and open questions

While we think this paper makes a strong case, there are a few limitations we want to point out.

- **Narrow sources.** All 94 threads come from three English-language, text-only platforms, and two of them (CMV and Stack Exchange) have strong norms of reasoned argument. Messier settings such as Twitter/X quote chains, Discord servers and multilingual threads are untested, and we would expect them to be even harder.
- **Multiple choice overstates understanding.** Four options allow a model to rely on elimination, and in fact the best-performing setting *is* option elimination. A free-form task, such as "summarize the camps in this thread," would be a stricter test and much closer to how these models are actually used.
- **The human baseline is not directly comparable.** The 72.4% comes from five readers on a separate, shorter set, so the gap between humans and models is suggestive rather than a matched comparison.
- **Serialization is held fixed.** Every model receives the same flat, parent-id format, and the paper does not test richer encodings like indented trees, quoting the parent directly, or tree-aware positional schemes. Some of the C3–C6 gap may come from the format rather than the model itself.
- **Snapshot risk.** The threads are public and models are improving quickly, so contamination and newer frontier models could make the 2026 numbers look dated. We think the oracle-ladder *method* is the part of this paper most likely to stay useful.
- **Open question.** Since labeling is the bottleneck, could a model produce its own C1/C2 labels for every comment (where it is already more accurate) and then aggregate them? If so, it could close most of the 63→81 gap without needing a human at all.

## 4. Interactive demo: Thread Detective

A 4-round game, about 5 minutes. [Play it here](https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/).

1. **🧶 Untangle.** Follow one argument through the flat list the AI sees, then watch it untangle into a tree.
2. **🤖 Be the AI.** Answer two benchmark-style questions using only the flat list.
3. **🔎 Beat the search.** Pick 3 messages to send to the AI, then compare with live keyword search (BM25).
4. **⚖️ Judge it.** You're told where to look; sort each reply as for, against, or off topic.

The final **You vs. AI** page puts each player's own answers next to how Claude Opus 4.7, GPT-5, Gemini 2.5 Pro and the average AI score on the same skill in the paper (Tables 3, 13, 15 and 18). It shows only that player's results; nothing is sent anywhere.

The thread is an **original synthetic one** in the benchmark's format, not a benchmark item. Model results come from the paper. The presenter guide is in [`demo/DEMO_GUIDE.md`](demo/DEMO_GUIDE.md).

To reproduce round 3's keyword-search picks from a terminal (standard library only), run:

```bash
python3 demo/reference/thread_tools.py
```

## 5. Question for the class

> **Telling Claude Opus 4.7 *how to judge* each reply raised its accuracy from 63% to 81%, but telling it *where to look* only raised it to 67%. Design a system that gets most of that 81% without a human labeling anything. Where would your design still fail, and what in the demo's "Judge it" round (the joke #10 or the rhetorical question #7) would break it?**

Answering this requires putting together three ideas from our talk: C1/C2 are easier than C3–C6, labeling is the real bottleneck, and sarcasm and rhetorical questions can flip a comment's surface stance. One possible approach is to label each comment locally with its parent attached (C2-style) and then aggregate those labels. However, that design still fails where a comment's meaning depends on context *outside* its parent, such as a joke that only lands given earlier branches or a user whose stance drifts across the thread (C5).

Our slides also include three warm-up questions that we use to lead into the main one: (1) Why is a conversation tree more useful than a flat list? (2) Why isn't keyword search enough? (3) Why do models struggle even when given the right comments?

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
