# LongSocialBench: Do Long-Context LLMs Understand Online Discussion Threads?

A learning resource on Liu, Khaziev, Hakkani-Tür & Abdelzaher (EMNLP 2026), prepared for the AI SOTA Paper Presentations.

**▶ Play the demo: [Thread Detective](https://ksagithub1.github.io/longsocialbench-paper-presentation/demo/)**, a 5-minute game. You can also open [`demo/index.html`](demo/index.html) locally; it works offline.

> **Draft status.** Sections marked `TODO` are owned by the other half of the team. The demo section and `demo/` folder are complete.

**Read in order:** 1 Problem → 2 How it works → 3 Results & critique → 4 Interactive demo → 5 Question for the class → References.

## Repository layout

```
README.md                  this file: the standalone write-up
CLAUDE.md                  working notes for AI coding assistants on this repo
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

<!-- TODO (partner): the limitation that motivated the work, earlier approaches, what this paper adds. -->

Key facts to build from (all from the paper):

- Long-context benchmarks (LongBench, RULER, HELMET…) use documents or linear dialogue. Social-reasoning benchmarks (SocialIQA, ToMBench) use short, already-localized contexts. Neither tests **branching, multi-party reply trees** (Table 1).
- LongSocialBench: **1,462** verified, human-authored 4-option items over **94** complete Hacker News, Reddit r/ChangeMyView, and Stack Exchange threads; median ≈**73K** tokens, max 119K.
- Six capability surfaces: C1 local social meaning, C2 reply-pair interaction, C3 collective structure, C4 temporal dynamics, C5 participant profile, C6 cross-subdiscussion variation.

## 2. How it works

<!-- TODO (partner): construction + verification pipeline (Fig. 1), relation to the transformer / long-context attention, diagrams, pseudocode. -->

Documented code for the evaluation side of the method (serialization, flat BM25 retrieval, structure-aware subtree retrieval, evidence recall) is in [`demo/threadlib.js`](demo/threadlib.js), with a Python port in [`demo/reference/thread_tools.py`](demo/reference/thread_tools.py). Pseudocode is in that file's docstring.

## 3. Results, critique, and application

<!-- TODO (partner): evidence behind claims, where it's useful, tradeoffs/open questions, our critique. -->

Headline numbers: 18-model full-context baseline **43.9%**, best single setting Claude-Opus-4.7 + option elimination **63.0%**, human readers **72.4%**. Gold evidence scope raises the 18-model average to **55.0%**.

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

<!-- TODO (team): pick one. Candidates that build on the demo are in demo/DEMO_GUIDE.md. -->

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

**Additional resources** <!-- TODO (team): review / swap; the assignment needs at least three. -->

- Hsieh et al. 2024. *RULER: What's the Real Context Size of Your Long-Context Language Models?* COLM 2024. Shows that advertised context windows overstate usable context on synthetic tasks, which is the baseline LongSocialBench pushes past with real, structured input.
- Bai et al. 2025. *LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-Context Multitasks.* ACL 2025. The closest "realistic long input" benchmark, useful for contrasting document-style inputs with reply trees.
- Tan, Niculae, Danescu-Niculescu-Mizil & Lee. 2016. *Winning Arguments: Interaction Dynamics and Persuasion Strategies in Good-Faith Online Discussions.* WWW 2016. The classic r/ChangeMyView study. It explains why CMV threads are a good testbed for stance shifts (the C4/C5 capabilities).
- Robertson & Zaragoza. 2009. *The Probabilistic Relevance Framework: BM25 and Beyond.* Foundations and Trends in Information Retrieval 3(4). The standard reference for the BM25 scoring function used in the demo's "Beat the search" round.
