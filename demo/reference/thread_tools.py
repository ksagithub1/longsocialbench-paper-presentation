"""
thread_tools.py: reference implementation of the operations behind the demo.

A line-for-line Python port of ../threadlib.js (standard library only), so the
numbers shown in the browser can be reproduced and checked from a terminal:

    python3 demo/reference/thread_tools.py            # report for all four questions
    python3 demo/reference/thread_tools.py --k 12     # different retrieval budget

The pipeline it illustrates:

    reply tree --serialize--> flat transcript --retrieve top-k--> model context
        |                          |                                  |
     depth, subtree size     parent distance                 evidence recall

Core step (pseudocode)
----------------------
    SERIALIZE(tree, order):
        ids <- comments sorted by post time         # "time": what a forum export gives
              or DFS from the root                   # "dfs":  branches kept contiguous
        return ["[#id] author (reply to #parent): text" for id in ids]

    BM25-TOPK(comments, question, k):                # the paper's flat retriever
        for each comment d (scored ALONE, with no parent, branch, or author context):
            s(d) = sum over terms w in question of
                   IDF(w) * tf(w,d)(k1+1) / (tf(w,d) + k1(1 - b + b|d|/avgdl))
        return the k highest-scoring comments, re-sorted into thread order

    EVIDENCE-RECALL(retrieved, gold_evidence) = |retrieved ∩ gold| / |gold|
"""
from __future__ import annotations

import argparse
import json
import math
import re
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "thread.js"


def load_thread(path: Path = DATA) -> dict:
    """thread.js is `window.THREAD = {json};`. Strip the JS wrapper and parse the JSON."""
    src = path.read_text(encoding="utf-8")
    body = src.rsplit("window.THREAD =", 1)[1].strip()  # last occurrence: the header comment mentions it too
    return json.loads(body.rstrip(";").strip())


# --------------------------------------------------------------------- index
def build_index(comments: list[dict]) -> dict:
    by_id = {c["id"]: c for c in comments}
    children = {c["id"]: [] for c in comments}
    root = next(c["id"] for c in comments if c["parent"] is None)
    for c in comments:
        if c["parent"] is not None:
            children[c["parent"]].append(c["id"])
    for kids in children.values():
        kids.sort(key=lambda i: by_id[i]["t"])
    depth, size = {}, {}

    def walk(i: int, d: int) -> int:
        depth[i] = d
        size[i] = 1 + sum(walk(k, d + 1) for k in children[i])
        return size[i]

    walk(root, 0)
    return {"by_id": by_id, "children": children, "depth": depth, "size": size, "root": root}


# ----------------------------------------------------------------- serialize
def serialize(comments: list[dict], order: str = "time") -> list[tuple[int, str]]:
    idx = build_index(comments)
    if order == "dfs":
        ids: list[int] = []

        def walk(i: int) -> None:
            ids.append(i)
            for k in idx["children"][i]:
                walk(k)

        walk(idx["root"])
    else:
        ids = [c["id"] for c in sorted(comments, key=lambda c: c["t"])]
    out = []
    for i in ids:
        c = idx["by_id"][i]
        link = "root post" if c["parent"] is None else f"reply to #{c['parent']}"
        out.append((i, f"[#{i}] {c['author']} ({link}): {c['text']}"))
    return out


def approx_tokens(s: str) -> int:
    return math.ceil(len(s) / 4)


def parent_distances(comments: list[dict], order: str = "time") -> list[dict]:
    lines = serialize(comments, order)
    pos = {i: p for p, (i, _) in enumerate(lines)}
    cum = [0]
    for _, line in lines:
        cum.append(cum[-1] + approx_tokens(line))
    out = []
    for c in comments:
        if c["parent"] is None:
            continue
        a, b = pos[c["parent"]], pos[c["id"]]
        lo, hi = min(a, b), max(a, b)
        out.append({"id": c["id"], "lines_between": hi - lo - 1, "tokens_between": cum[hi] - cum[lo + 1]})
    return out


# ---------------------------------------------------------------------- BM25
STOP = set((
    "a an and are as at be but by can do does for from has have how i if in into is it "
    "its it's of on or so than that the their them then there these they this to was were what when where "
    "which who whom why will with would you your our we not no just only also about any all each its one "
    "own same other more most such very too s t don't doesn't isn't").split())


def tokenize(text: str) -> list[str]:
    words = (w.strip("'") for w in re.split(r"[^a-z0-9']+", text.lower()))
    words = [w for w in words if w and w not in STOP]
    return [w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in words]


def bm25_rank(comments: list[dict], query: str, k1: float = 1.2, b: float = 0.75) -> list[tuple[int, float]]:
    docs = [(c["id"], tokenize(c["text"])) for c in comments]
    n_docs = len(docs)
    avgdl = sum(len(t) for _, t in docs) / n_docs
    df = Counter(w for _, toks in docs for w in set(toks))
    q_terms = list(dict.fromkeys(tokenize(query)))
    scored = []
    for i, toks in docs:
        tf = Counter(toks)
        s = 0.0
        for w in q_terms:
            f = tf.get(w, 0)
            if not f:
                continue
            idf = math.log(1 + (n_docs - df[w] + 0.5) / (df[w] + 0.5))
            s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * len(toks) / avgdl))
        scored.append((i, s))
    return sorted(scored, key=lambda x: (-x[1], x[0]))


def retrieve_top_k(comments: list[dict], query: str, k: int) -> list[int]:
    t = {c["id"]: c["t"] for c in comments}
    return sorted((i for i, _ in bm25_rank(comments, query)[:k]), key=t.get)


def retrieve_subtrees(comments: list[dict], k: int) -> list[int]:
    """Structure-aware retrieval: the k largest root-reply subtrees, by node count."""
    idx = build_index(comments)
    tops = sorted(idx["children"][idx["root"]], key=lambda i: (-idx["size"][i], i))[:k]
    out: list[int] = []

    def walk(i: int) -> None:
        out.append(i)
        for c in idx["children"][i]:
            walk(c)

    for top in tops:
        walk(top)
    return sorted(out, key=lambda i: idx["by_id"][i]["t"])


def evidence_recall(retrieved: list[int], evidence: list[int]) -> float:
    got = set(retrieved)
    return sum(1 for e in evidence if e in got) / len(evidence)


# -------------------------------------------------------------------- report
def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[1])
    ap.add_argument("--k", type=int, default=None, help="BM25 budget (default: the game's budget, 3)")
    args = ap.parse_args()

    thread = load_thread()
    comments = thread["comments"]
    idx = build_index(comments)
    by_id = idx["by_id"]
    total = sum(approx_tokens(line) for _, line in serialize(comments))
    print(f"{thread['title']}\n{len(comments)} messages, ~{total} tokens, max depth {max(idx['depth'].values())}\n")

    # Round 1: how scattered is Leo and Sam's argument in the flat list?
    chain = thread["untangle"]["chain"]
    lines = [i for i, _ in serialize(comments, "time")]
    pos = [lines.index(c) + 1 for c in chain]
    print(f"Round 1 chain {chain}: lines {pos} of the flat list "
          f"({pos[-1] - pos[0] + 1 - len(chain)} other messages in between)")
    for order in ("time", "dfs"):
        d = parent_distances(comments, order)
        avg = sum(x["lines_between"] for x in d) / len(d)
        print(f"  reply-to-parent gap [{order:4}]  mean {avg:4.1f} lines, max {max(x['lines_between'] for x in d)}")

    # Round 3: what does keyword search send?
    s = thread["search"]
    k = args.k or s["budget"]
    ranked = bm25_rank(comments, s["question"])[:k]
    picks = [i for i, _ in ranked]
    useful = s["useful"]   # hand-picked reactions (#16 replies to #2 but is off topic)
    hits = [i for i in picks if i in useful]
    print(f"\nRound 3 query: {s['question']!r}")
    print(f"  BM25 top-{k}: {picks} -> {len(hits)} of {k} picks useful; "
          f"recall {evidence_recall(picks, useful):.0%} of the {len(useful)} useful messages {useful}")
    for i, score in ranked:
        print(f"    #{i:<2} score {score:.2f}  {by_id[i]['author']:6} {by_id[i]['text'][:60]}")
    print("\nPaper, Table 18 (mean evidence recall, 1,462 items): BM25 k=20 0.201 · E5 k=20 0.203 · "
          "BM25 k=50 0.308 · E5 k=50 0.310")


if __name__ == "__main__":
    main()
