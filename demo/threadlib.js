/**
 * threadlib.js: the core operations behind the LongSocialBench demo.
 *
 * A discussion episode is a reply TREE: every comment has one parent, the root
 * post has none. A long-context LLM never sees the tree. It sees a SERIALIZED
 * sequence of tokens. Everything the benchmark measures follows from that gap:
 *
 *   tree  --serialize-->  flat transcript  --(model must rebuild)-->  tree-level judgment
 *
 * This file implements, with no dependencies:
 *   1. buildIndex          parent/child maps, depth, subtree sizes
 *   2. serialize           the flat transcript a model receives (time or DFS order)
 *   3. parentDistances     how far each reply sits from its parent once flattened
 *   4. bm25Rank            flat, comment-level lexical retrieval (the paper's BM25-k)
 *   5. retrieveTopK        top-k comments passed back in original thread order
 *   6. retrieveSubtrees    structure-aware retrieval: the k largest root-reply subtrees
 *   7. evidenceRecall      fraction of gold evidence nodes a retriever recovered
 *
 * Works in the browser (window.ThreadLib) and in Node (module.exports).
 * reference/thread_tools.py is a line-for-line Python port.
 */
(function (root) {
  "use strict";

  // ---------------------------------------------------------------- 1. index
  /**
   * @param {Array<{id:number,parent:number|null}>} comments
   * @returns {{byId:Map, children:Map, depth:Map, size:Map, rootId:number}}
   */
  function buildIndex(comments) {
    const byId = new Map(comments.map(c => [c.id, c]));
    const children = new Map(comments.map(c => [c.id, []]));
    let rootId = null;
    for (const c of comments) {
      if (c.parent === null) rootId = c.id;
      else children.get(c.parent).push(c.id);
    }
    for (const kids of children.values()) kids.sort((a, b) => byId.get(a).t - byId.get(b).t);

    const depth = new Map();
    const size = new Map();
    (function walk(id, d) {               // post-order: size = 1 + sum(child sizes)
      depth.set(id, d);
      let s = 1;
      for (const k of children.get(id)) s += walk(k, d + 1);
      size.set(id, s);
      return s;
    })(rootId, 0);
    return {byId, children, depth, size, rootId};
  }

  // ------------------------------------------------------------ 2. serialize
  /**
   * Flatten the tree into the line sequence a model reads.
   *   order "time": chronological, as most forum exports and APIs return it.
   *                 Sibling branches interleave.
   *   order "dfs":  depth-first, so every reply follows its own branch.
   * Each line carries an explicit reply link ("reply to #p"), as in the
   * benchmark's serialized threads, so the structure is recoverable, but
   * only by following ids across the sequence.
   */
  function serialize(comments, order = "time") {
    const idx = buildIndex(comments);
    let ids;
    if (order === "dfs") {
      ids = [];
      (function walk(id) { ids.push(id); for (const k of idx.children.get(id)) walk(k); })(idx.rootId);
    } else {
      ids = comments.slice().sort((a, b) => a.t - b.t).map(c => c.id);
    }
    return ids.map((id, pos) => {
      const c = idx.byId.get(id);
      const link = c.parent === null ? "root post" : `reply to #${c.parent}`;
      return {id, pos, line: `[#${id}] ${c.author} (${link}): ${c.text}`};
    });
  }

  /** Rough token estimate (~4 characters per token for English). */
  function approxTokens(s) { return Math.ceil(s.length / 4); }

  // ----------------------------------------------------- 3. parent distances
  /**
   * For every reply, how many lines and roughly how many tokens separate it
   * from its parent in the serialized sequence. In the tree this distance is
   * always one edge; in the flat transcript it grows with thread activity.
   */
  function parentDistances(comments, order = "time") {
    const lines = serialize(comments, order);
    const pos = new Map(lines.map(l => [l.id, l.pos]));
    const cumTok = [0];
    for (const l of lines) cumTok.push(cumTok[cumTok.length - 1] + approxTokens(l.line));
    return comments.filter(c => c.parent !== null).map(c => {
      const a = pos.get(c.parent), b = pos.get(c.id);
      return {
        id: c.id,
        parent: c.parent,
        linesBetween: Math.abs(b - a) - 1,
        tokensBetween: cumTok[Math.max(a, b)] - cumTok[Math.min(a, b) + 1]
      };
    });
  }

  // ------------------------------------------------------------------ 4. BM25
  const STOP = new Set(("a an and are as at be but by can do does for from has have how i if in into is it " +
    "its it's of on or so than that the their them then there these they this to was were what when where " +
    "which who whom why will with would you your our we not no just only also about any all each its one " +
    "own same other more most such very too s t don't doesn't isn't").split(" "));

  /** Lowercase, split on non-alphanumerics, drop stopwords, strip plural -s. */
  function tokenize(text) {
    return text.toLowerCase().split(/[^a-z0-9']+/)
      .map(w => w.replace(/^'+|'+$/g, ""))
      .filter(w => w && !STOP.has(w))
      .map(w => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) ? w.slice(0, -1) : w);
  }

  /**
   * Okapi BM25 over individual comments, with the question stem as the query.
   *   score(d, q) = Σ_{w ∈ q} IDF(w) · tf(w,d)·(k1+1) / (tf(w,d) + k1·(1 − b + b·|d|/avgdl))
   *   IDF(w)      = ln(1 + (N − n_w + 0.5) / (n_w + 0.5))
   * Each comment is scored ALONE: its parent, its branch, and its author's
   * other comments play no part. That is what "flat" retrieval means.
   * @returns {Array<{id:number, score:number}>} sorted by descending score
   */
  function bm25Rank(comments, query, k1 = 1.2, b = 0.75) {
    const docs = comments.map(c => ({id: c.id, toks: tokenize(c.text)}));
    const N = docs.length;
    const avgdl = docs.reduce((s, d) => s + d.toks.length, 0) / N;
    const df = new Map();
    for (const d of docs) for (const w of new Set(d.toks)) df.set(w, (df.get(w) || 0) + 1);
    const qTerms = [...new Set(tokenize(query))];
    return docs.map(d => {
      const tf = new Map();
      for (const w of d.toks) tf.set(w, (tf.get(w) || 0) + 1);
      let score = 0;
      for (const w of qTerms) {
        const f = tf.get(w) || 0;
        if (!f) continue;
        const n = df.get(w);
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        score += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.toks.length / avgdl));
      }
      return {id: d.id, score};
    }).sort((x, y) => y.score - x.score || x.id - y.id);
  }

  // -------------------------------------------------------- 5. top-k (flat)
  /** Top-k BM25 comments, returned in original thread order (as in the paper). */
  function retrieveTopK(comments, query, k) {
    const byTime = new Map(comments.map(c => [c.id, c.t]));
    return bm25Rank(comments, query).slice(0, k).map(r => r.id)
      .sort((a, b) => byTime.get(a) - byTime.get(b));
  }

  // --------------------------------------------- 6. structure-aware retrieval
  /**
   * The paper's Subtree-k: keep the k largest connected reply subtrees by node
   * count, with no use of the question or gold evidence. Branches arrive
   * whole, so structure is preserved, but the choice ignores the question.
   */
  function retrieveSubtrees(comments, k) {
    const idx = buildIndex(comments);
    const tops = idx.children.get(idx.rootId).slice()
      .sort((a, b) => idx.size.get(b) - idx.size.get(a) || a - b).slice(0, k);
    const out = [];
    const walk = id => { out.push(id); for (const c of idx.children.get(id)) walk(c); };
    tops.forEach(walk);
    return out.sort((a, b) => idx.byId.get(a).t - idx.byId.get(b).t);
  }

  // ----------------------------------------------------- 7. evidence recall
  /** |retrieved ∩ evidence| / |evidence|, the paper's Table 18 metric. */
  function evidenceRecall(retrievedIds, evidenceIds) {
    const got = new Set(retrievedIds);
    const hit = evidenceIds.filter(id => got.has(id));
    return {recall: hit.length / evidenceIds.length, hit, missed: evidenceIds.filter(id => !got.has(id))};
  }

  const api = {buildIndex, serialize, approxTokens, parentDistances, tokenize, bm25Rank,
               retrieveTopK, retrieveSubtrees, evidenceRecall};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ThreadLib = api;
})(typeof window !== "undefined" ? window : globalThis);
