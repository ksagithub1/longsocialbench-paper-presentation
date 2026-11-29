/* Thread Lab: UI. Depends on data/thread.js, data/results.js, threadlib.js. */
(function () {
  "use strict";
  const T = window.THREAD, R = window.RESULTS, L = window.ThreadLib;
  const C = T.comments;
  const IDX = L.buildIndex(C);
  const byId = IDX.byId;
  const Q = T.questions;

  // ----------------------------------------------------------- utilities
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  /** replaceChildren that skips null/false children (native replaceChildren would print "null"). */
  const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter(k => k != null && k !== false));
  const fmt1 = v => (Math.round(v * 10) / 10).toFixed(1);
  const pctStr = v => Math.round(v * 100) + "%";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  // Branch = the top-level comment a reply descends from (A–F in posting order).
  const tops = IDX.children.get(IDX.rootId);
  const branchOf = new Map([[IDX.rootId, -1]]);
  tops.forEach((tid, i) => {
    const walk = id => { branchOf.set(id, i); IDX.children.get(id).forEach(walk); };
    walk(tid);
  });
  const LETTERS = "ABCDEF";
  const dfsOrder = L.serialize(C, "dfs").map(l => l.id);
  const timeLines = L.serialize(C, "time");
  const lineText = new Map(timeLines.map(l => [l.id, l.line]));
  const tok = new Map(timeLines.map(l => [l.id, L.approxTokens(l.line)]));
  const TOTAL_TOK = [...tok.values()].reduce((a, b) => a + b, 0);
  const CHAIN = Q.find(q => q.id === "q3").scope;
  const OP_IDS = C.filter(c => c.author === "OP").map(c => c.id);
  const ZONE = IDX.children.get(3);

  // ------------------------------------------------------------ tooltip
  const tip = h("div", {class: "tip", hidden: true, role: "tooltip"});
  document.body.append(tip);
  function placeTip(x, y) {
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(x + 14, innerWidth - r.width - 8)) + "px";
    tip.style.top = Math.max(8, Math.min(y + 14, innerHeight - r.height - 8)) + "px";
  }
  function showTip(el, x, y) {
    tip.replaceChildren(h("strong", {text: el.dataset.tipV}), h("span", {text: el.dataset.tipL || ""}));
    tip.hidden = false;
    placeTip(x, y);
  }
  document.addEventListener("pointerover", e => {
    const el = e.target.closest && e.target.closest("[data-tip-v]");
    if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
  });
  document.addEventListener("pointermove", e => { if (!tip.hidden) placeTip(e.clientX, e.clientY); });
  document.addEventListener("focusin", e => {
    const el = e.target.closest && e.target.closest("[data-tip-v]");
    if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top + r.height); }
  });
  document.addEventListener("focusout", () => { tip.hidden = true; });
  addEventListener("scroll", () => { tip.hidden = true; }, {passive: true});

  // -------------------------------------------------------- thread view
  /**
   * Renders the thread as a tree or as a serialized transcript.
   * opts: {view, highlight:Set, dim:bool, selectable:bool, onSelect(id)}
   */
  class ThreadView {
    constructor(el, opts) {
      this.el = el;
      this.view = opts.view || "tree";
      this.highlight = null;
      this.dim = false;
      this.selected = null;
      this.selectable = opts.selectable !== false;
      this.onSelect = opts.onSelect || (() => {});
      el.addEventListener("click", e => {
        const row = e.target.closest("[data-id]");
        if (row && this.selectable) this.select(+row.dataset.id);
      });
      el.addEventListener("keydown", e => {
        if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-id]")) {
          e.preventDefault(); this.select(+e.target.dataset.id);
        }
      });
    }
    order() { return this.view === "tree" ? dfsOrder : (this.view === "dfs" ? dfsOrder : timeLines.map(l => l.id)); }
    select(id) {
      this.selected = this.selected === id ? null : id;
      this.render();
      this.onSelect(this.selected);
    }
    classesFor(id) {
      const cls = [];
      if (this.highlight && this.highlight.has(id)) cls.push("is-hl");
      else if (this.highlight && this.dim) cls.push("is-dim");
      if (this.selected === id) cls.push("is-sel");
      if (this.selected != null && byId.get(this.selected).parent === id) cls.push("is-parent");
      return cls.join(" ");
    }
    badges(id) {
      const out = [];
      if (this.selected === id) out.push(h("span", {class: "badge sel", text: "selected"}));
      if (this.selected != null && byId.get(this.selected).parent === id) out.push(h("span", {class: "badge par", text: "its parent"}));
      if (this.selected != null && byId.get(id).parent === this.selected) out.push(h("span", {class: "badge kid", text: "reply"}));
      return out;
    }
    render() {
      const frag = document.createDocumentFragment();
      if (this.view === "tree") {
        for (const id of dfsOrder) {
          const c = byId.get(id);
          const b = branchOf.get(id);
          frag.append(h("div", {class: "node " + this.classesFor(id), "data-id": id, style: `--d:${IDX.depth.get(id)}`,
              tabindex: this.selectable ? 0 : null, role: this.selectable ? "button" : null},
            h("div", {class: "meta"},
              h("span", {class: "idtag", text: "#" + id}),
              h("span", {class: "who" + (c.author === "OP" ? " op" : ""), text: c.author}),
              h("span", {text: b < 0 ? "root post" : `branch ${LETTERS[b]}${c.parent ? " · reply to #" + c.parent : ""}`}),
              this.badges(id)),
            h("p", {class: "text", text: c.text})));
        }
      } else {
        frag.append(h("div", {class: "lanehead", "aria-hidden": "true"},
          h("div", {class: "lanes"}, [...LETTERS].map(ch => h("span", {text: ch}))),
          h("div", {text: "branch lane · line · serialized comment (what the model reads)"})));
        this.order().forEach((id, pos) => {
          const c = byId.get(id);
          const b = branchOf.get(id);
          const lanes = h("div", {class: "lanes", "aria-hidden": "true"},
            [0, 1, 2, 3, 4, 5].map(i => h("span", null, i === b ? h("i") : null)));
          frag.append(h("div", {class: "line " + this.classesFor(id), "data-id": id,
              tabindex: this.selectable ? 0 : null, role: this.selectable ? "button" : null},
            lanes,
            h("div", {class: "code"},
              h("span", {class: "lnum", text: String(pos + 1).padStart(2, "0")}),
              `[#${id}] ${c.author} `,
              h("span", {class: "lnk", text: c.parent === null ? "(root post): " : `(reply to #${c.parent}): `}),
              c.text, " ", this.badges(id))));
        });
      }
      this.el.replaceChildren(frag);
    }
    scrollTo(id) {
      const row = this.el.querySelector(`[data-id="${id}"]`);
      if (row) this.el.scrollTo({top: row.offsetTop - this.el.offsetTop - 40, behavior: "smooth"});
    }
  }

  function segBind(group, attr, current, onChange) {
    const btns = $$("button", group);
    const sync = v => btns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset[attr] === v)));
    btns.forEach(b => b.addEventListener("click", () => { sync(b.dataset[attr]); onChange(b.dataset[attr]); }));
    sync(current);
    return sync;
  }

  function tile(label, value, sub) {
    return h("div", {class: "tile"}, h("div", {class: "label", text: label}), h("div", {class: "value", text: value}),
      sub ? h("div", {class: "sub", text: sub}) : null);
  }

  // ===================================================== STEP 1: SEE IT
  (function stepSee() {
    const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
    const dTime = L.parentDistances(C, "time");
    const chainPos = CHAIN.map(id => timeLines.findIndex(l => l.id === id) + 1);
    const span = Math.max(...chainPos) - Math.min(...chainPos) + 1;

    $("#seeTiles").append(
      tile("This thread", `${C.length} comments`, `${tops.length} branches · ~${(TOTAL_TOK / 1000).toFixed(1)}K tokens`),
      tile("Reply → parent gap", `${fmt1(avg(dTime.map(d => d.linesBetween)))} lines`, `on average in the transcript (max ${Math.max(...dTime.map(d => d.linesBetween))})`),
      tile("Longest conversation", `${CHAIN.length} turns`, `scattered over ${span} lines`),
      tile("Real benchmark threads", "16× bigger", "~73K tokens each"));

    const info = $("#seeInfo");
    const legend = $("#seeLegend");
    const view = new ThreadView($("#seeThread"), {view: "tree", onSelect: describe});

    function describe(id) {
      info.replaceChildren();
      if (id == null) {
        info.append(view.view === "tree"
          ? "Tap a comment, then switch to Transcript and tap it again."
          : "Tap a comment to see how far away its parent is.");
        return;
      }
      const c = byId.get(id);
      if (c.parent === null) { info.append(h("b", {text: "#0 is the original post."}), " Every branch starts here."); return; }
      if (view.view === "tree") {
        info.append(h("b", {text: `#${id} → parent #${c.parent}:`}), " right next to each other. Now switch to Transcript.");
      } else {
        const order = view.order();
        const a = order.indexOf(c.parent), b = order.indexOf(id);
        const between = order.slice(Math.min(a, b) + 1, Math.max(a, b));
        const t = between.reduce((s, x) => s + tok.get(x), 0);
        info.append(h("b", {text: `#${id} → parent #${c.parent}:`}),
          between.length === 0 ? " right next to each other here."
            : ` ${between.length} line${between.length > 1 ? "s" : ""} apart (~${t} tokens). The model has to connect them by id.`);
      }
    }
    function drawLegend() {
      fill(legend, 
        h("span", {class: "k"}, h("span", {class: "sw sel"}), "selected"),
        h("span", {class: "k"}, h("span", {class: "sw par"}), "its parent"),
        $("#seeHl").value ? h("span", {class: "k"}, h("span", {class: "sw hl"}), "highlighted") : null,
        view.view !== "tree" ? h("span", {class: "k", text: "dot = which branch (A–F)"}) : null);
    }
    segBind($("#seeView"), "v", "tree", v => { view.view = v; view.render(); describe(view.selected); drawLegend(); });
    $("#seeHl").addEventListener("change", e => {
      const v = e.target.value;
      view.highlight = v === "chain" ? new Set(CHAIN) : v === "op" ? new Set(OP_IDS) : v === "zone" ? new Set([3, ...ZONE]) : null;
      view.dim = !!view.highlight;
      view.render(); drawLegend();
    });
    view.render(); describe(null); drawLegend();
  })();

  // ================================================== STEP 2: ANSWER IT
  (function stepAnswer() {
    const answers = {};
    let qi = 0;
    const view = new ThreadView($("#qThread"), {view: "time", selectable: true});
    segBind($("#qView"), "v", "time", v => { view.view = v; view.render(); });

    function chips() {
      $("#qChips").replaceChildren(...Q.map((q, i) => h("button", {class: "chip", type: "button", "aria-pressed": String(i === qi),
        onclick: () => { qi = i; draw(); }},
        h("b", null, `Q${i + 1} · ${q.capability} `, answers[q.id] ? (q.options.find(o => o.key === answers[q.id]).gold
          ? h("span", {class: "done", text: "✓", title: "answered correctly"})
          : h("span", {class: "miss", text: "✗", title: "answered incorrectly"})) : null),
        h("span", {text: q.capabilityName}))));
    }
    function draw() {
      chips();
      const q = Q[qi];
      const chosen = answers[q.id];
      const card = $("#qCard");
      const capIdx = R.capabilities.indexOf(q.capability);
      const mean = R.models[0].base[capIdx], opus = R.models[1].base[capIdx];
      card.replaceChildren(
        h("div", {class: "qhead"}, h("span", {class: "cap", text: `${q.capability} · ${q.capabilityName}`})),
        h("p", {class: "stem", text: q.stem}),
        h("div", {class: "opts", role: "group", "aria-label": "Answer options"}, q.options.map(o => {
          const cls = ["opt"];
          if (chosen && o.gold) cls.push("gold");
          if (chosen === o.key && !o.gold) cls.push("wrong");
          return h("button", {class: cls.join(" "), type: "button", disabled: chosen ? true : null,
              onclick: () => { answers[q.id] = o.key; draw(); reveal(); }},
            h("span", {class: "key", text: o.key}),
            h("span", null, o.text, chosen ? h("span", {class: "why", text: o.why}) : null));
        })),
        chosen ? h("div", null,
          h("p", {class: "verdict " + (q.options.find(o => o.key === chosen).gold ? "ok" : "no"),
            text: q.options.find(o => o.key === chosen).gold ? "✓ Correct!" : `✗ Not quite. It's ${q.options.find(o => o.gold).key}.`}),
          h("div", {class: "paperstat"},
            h("b", {text: "Models on this skill: "}), `${fmt1(mean)}% avg · best ${fmt1(opus)}% · chance 25%`),
          h("details", {class: "why"}, h("summary", {text: "Why it's hard"}),
            h("dl", {class: "explain"},
              h("dt", {text: "Where to look"}), h("dd", {text: q.scopeLabel}),
              h("dt", {text: "The rule"}), h("dd", {text: q.criterion}),
              h("dt", {text: "The catch"}), h("dd", {text: q.takeaway}))),
          h("div", {style: "margin-top:10px"},
            h("button", {class: "btn", type: "button", onclick: () => { delete answers[q.id]; draw(); }}, "Try again")))
          : null);

      if (chosen) { view.highlight = new Set(q.evidence); view.dim = true; }
      else { view.highlight = null; view.dim = false; }
      view.selected = null;
      view.render();
      const done = Object.keys(answers).length;
      const right = Q.filter(x => answers[x.id] && x.options.find(o => o.key === answers[x.id]).gold).length;
      $("#qScore").textContent = done ? `Your score: ${right}/${done} · Models: 43.9% · Humans: 72.4%` : "";
    }
    function reveal() {
      const q = Q[qi];
      const first = view.order().find(id => q.evidence.includes(id));
      if (first != null) setTimeout(() => view.scrollTo(first), 50);
    }
    draw();
  })();

  // ================================================ STEP 3: RETRIEVE IT
  (function stepRetrieve() {
    let qi = 1, method = "bm25", k = 5;
    const kBy = {bm25: 5, subtree: 1};
    const slider = $("#rK");

    function chips() {
      $("#rChips").replaceChildren(...Q.map((q, i) => h("button", {class: "chip", type: "button", "aria-pressed": String(i === qi),
        onclick: () => { qi = i; draw(); }},
        h("b", {text: `Q${i + 1} · ${q.capability}`}), h("span", {text: q.capabilityName}))));
    }
    function retrieved(q) {
      if (method === "full") return C.map(c => c.id);
      if (method === "bm25") return L.retrieveTopK(C, q.stem, k);
      if (method === "subtree") return L.retrieveSubtrees(C, k);
      return q.scope.slice().sort((a, b) => byId.get(a).t - byId.get(b).t);
    }
    function syncSlider() {
      const show = method === "bm25" || method === "subtree";
      $("#rKwrap").hidden = !show;
      if (!show) return;
      slider.max = method === "bm25" ? C.length : tops.length;
      k = Math.min(kBy[method], +slider.max);
      slider.value = k;
      $("#rKval").textContent = k;
    }
    slider.addEventListener("input", () => { k = +slider.value; kBy[method] = k; $("#rKval").textContent = k; draw(); });
    segBind($("#rMethod"), "m", method, m => { method = m; syncSlider(); draw(); });

    function draw() {
      chips();
      const q = Q[qi];
      const ids = retrieved(q);
      const got = new Set(ids);
      const ev = new Set(q.evidence);
      const rec = L.evidenceRecall(ids, q.evidence);
      const scores = new Map(L.bm25Rank(C, q.stem).map(r => [r.id, r.score]));
      const keptTok = ids.reduce((s, id) => s + tok.get(id), 0);
      const orphans = ids.filter(id => byId.get(id).parent !== null && !got.has(byId.get(id).parent));

      $("#rStem").replaceChildren(h("b", {text: "Search query: "}), q.stem);
      $("#rTiles").replaceChildren(
        h("div", {class: "tile"}, h("div", {class: "label", text: "Evidence found"}),
          h("div", {class: "value", text: `${rec.hit.length} of ${q.evidence.length}`}),
          h("div", {class: "meter", role: "img", "aria-label": `Evidence found ${pctStr(rec.recall)}`}, h("span", {style: `width:${rec.recall * 100}%`}))),
        tile("Sent to the model", `${ids.length} comments`, `${pctStr(keptTok / TOTAL_TOK)} of the thread`),
        tile("Missing their parent", String(orphans.length), orphans.length === 1 ? "reply" : "replies"));

      $("#rMap").replaceChildren(...timeLines.map(l => {
        const id = l.id, c = byId.get(id);
        const cls = ["cell"]; if (got.has(id)) cls.push("ret"); if (ev.has(id)) cls.push("ev");
        const status = `${got.has(id) ? "retrieved" : "not retrieved"}${ev.has(id) ? " · gold evidence" : ""}`;
        return h("span", {class: cls.join(" "), tabindex: 0, "data-tip-v": `#${id} · ${c.author}`,
          "data-tip-l": `${status} · BM25 ${scores.get(id).toFixed(2)}`, "aria-label": `#${id}: ${status}`, text: id});
      }));

      const missed = rec.missed;
      const callout = $("#rCallout");
      if (method === "full") callout.textContent = "Nothing is lost here. The hard part is reading it all correctly.";
      else if (method === "gold") callout.textContent = "Cheating on purpose: exactly the comments that matter. Even this only lifts the model average to 55% (humans: 72.4%).";
      else if (method === "subtree") callout.textContent = `Keeps whole branches, but picks them by size, not by the question.${q.id === "q4" ? " OP is spread over 5 branches." : ""}`;
      else {
        fill(callout,
          missed.length ? h("b", {text: `Missed: ${missed.map(i => "#" + i).join(", ")}. `}) : h("b", {text: "Found everything at this k. "}),
          q.id === "q2" ? q2Decoys(ids, ev, missed) :
          q.id === "q3" ? "Word matching can't tell where a conversation turns." :
          q.id === "q4" ? "Word matching can't tell who wrote what." :
          "A reply only makes sense next to its parent.");
      }

      function q2Decoys(ids, ev, missed) {
        const decoys = ids.filter(id => !ev.has(id) && id !== 3 && /zone/i.test(byId.get(id).text));
        if (!decoys.length || !missed.length) return "Word matching can't judge how a reply answers #3.";
        return `Decoys ${decoys.map(i => "#" + i).join(", ")} mention the zone but sit in other branches.`;
      }
      const list = $("#rList");
      list.replaceChildren(...ids.map(id => {
        const c = byId.get(id);
        const orphan = c.parent !== null && !got.has(c.parent);
        return h("div", {class: "rline"},
          h("div", {class: "tags"},
            ev.has(id) ? h("span", {class: "badge ev", text: "gold evidence"}) : null,
            orphan ? h("span", {class: "badge warn", text: `parent #${c.parent} missing`}) : null,
            method === "bm25" ? h("span", {class: "score", text: `BM25 ${scores.get(id).toFixed(2)}`}) : null),
          h("div", {class: "code", text: lineText.get(id)}));
      }));

      const paper = $("#rPaper");
      paper.replaceChildren(h("h3", {text: "In the paper: search finds 20–31% of the evidence"}),
        h("p", {class: "csub", text: "Average share of evidence retrieved, 1,462 questions (Table 18)."}));
      barChart(paper, {
        rows: R.retrievalRecall.map(r => ({label: r.name, series: [{v: r.recall * 100, tipL: "mean evidence recall"}]})),
        domain: [0, 100], ticks: [0, 25, 50, 75, 100], fmt: v => Math.round(v) + "%"
      });
      tableView(paper, ["Retriever", "Mean evidence recall"], R.retrievalRecall.map(r => [r.name, r.recall.toFixed(3)]));
      paper.append(h("p", {class: "note", text: "And accuracy drops: BM25 (k=20) costs −8.2 pp on C3 questions (Fig. 2)."}));
    }
    syncSlider();
    draw();
  })();

  // ============================================== STEP 4: FIND VS JUDGE
  (function stepJudge() {
    const q = Q.find(x => x.id === "q2");
    const NAMES = {endorse: "Endorse", pushback: "Push back", other: "Other topic"};
    const labels = new Map();
    let checked = false;
    $("#jTitle").textContent = "The 8 replies to #3";
    fill($("#jCriterion"),
      h("b", {text: "Endorse"}), " = supports it (jokes count) · ",
      h("b", {text: "Push back"}), " = says it won't work (rhetorical questions count) · ",
      h("b", {text: "Other"}), " = no position");

    function draw() {
      const parent = byId.get(3);
      const items = [h("div", {class: "jitem jparent"},
        h("div", {class: "meta"}, h("span", {class: "idtag", text: "#3"}), h("span", {class: "who", text: parent.author}), h("span", {text: "the proposal"})),
        h("p", {class: "text", text: parent.text}))];
      for (const id of ZONE) {
        const c = byId.get(id);
        const mine = labels.get(id);
        const gold = q.labels[id];
        items.push(h("div", {class: "jitem"},
          h("div", {class: "meta"}, h("span", {class: "idtag", text: "#" + id}), h("span", {class: "who", text: c.author}),
            checked && mine ? h("span", {class: "badge " + (mine === gold ? "ok" : "warn"), text: mine === gold ? "✓ right" : "✗ different"}) : null),
          h("p", {class: "text", text: c.text}),
          h("div", {class: "seg", role: "group", "aria-label": `Label for #${id}`},
            Object.keys(NAMES).map(k => h("button", {type: "button", "aria-pressed": String(mine === k), disabled: checked ? true : null,
              onclick: () => { labels.set(id, k); draw(); }}, NAMES[k]))),
          checked && mine !== gold ? h("div", {class: "gold-note"}, h("b", {text: `Answer: ${NAMES[gold]}. `}), q.labelNotes[id]) : null));
      }
      $("#jItems").replaceChildren(...items);

      const n = {endorse: 0, pushback: 0, other: 0};
      for (const v of labels.values()) n[v]++;
      const left = ZONE.length - labels.size;
      const match = left === 0 ? q.options.find(o => o.counts[0] === n.endorse && o.counts[1] === n.pushback && o.counts[2] === n.other) : null;
      $("#jTally").replaceChildren(
        h("span", null, "Endorse ", h("b", {text: n.endorse})), h("span", null, "Push back ", h("b", {text: n.pushback})),
        h("span", null, "Other ", h("b", {text: n.other})),
        left ? h("span", {class: "note", text: `${left} to go`}) :
          h("span", null, "→ ", match ? h("b", {text: `that's option ${match.key} in Q2`}) : h("b", {text: "not one of Q2's options"})));

      const res = $("#jResult");
      res.replaceChildren();
      if (checked) {
        const right = ZONE.filter(id => labels.get(id) === q.labels[id]).length;
        res.append(h("div", {class: "paperstat"},
          h("b", {text: `${right} of 8 right. `}),
          right === 8 ? "With the right replies and the right labels, the count is automatic. That's why Opus 4.7 hits 98.6% when given both."
            : "You knew exactly where to look and still missed some. That's the paper's biggest error type (60%)."));
      }
      $("#jCheck").disabled = checked || labels.size < ZONE.length;
      $("#jCheck").title = labels.size < ZONE.length ? "Label all 8 replies first" : "";
    }
    $("#jCheck").addEventListener("click", () => { checked = true; draw(); });
    $("#jReset").addEventListener("click", () => { labels.clear(); checked = false; draw(); });
    draw();

    // Oracle ladder (Table 21)
    const oc = $("#oracleCard");
    oc.append(h("p", {class: "ctitle", text: "Where to look vs. how to judge"}),
      h("p", {class: "csub", text: "Claude Opus 4.7, 510-question subset (Table 21)."}));
    barChart(oc, {rows: R.oracle.map((o, i) => ({label: o.name, series: [{v: o.acc, cls: i === 0 ? "gray" : "", tipL: "accuracy"}]})),
      domain: [0, 100], ticks: [0, 25, 50, 75, 100], refs: [{v: R.human, label: "Human 72.4%"}], fmt: v => fmt1(v) + "%", lw: "12rem"});
    tableView(oc, ["Condition", "Accuracy (%)"], R.oracle.map(o => [o.name, fmt1(o.acc)]));

    // Error audit (Table 22) as a tall segmented bar
    const ac = $("#auditCard");
    ac.append(h("p", {class: "ctitle", text: "Why Opus 4.7 still fails"}),
      h("p", {class: "csub", text: "50 errors made with the right region given (Table 22)."}));
    const seg = h("div", {class: "segbar", role: "img", "aria-label": R.errorAudit.map(e => `${e.name} ${e.share}%`).join(", ")},
      R.errorAudit.map((e, i) => h("div", {class: "p" + (i + 1), style: `flex:${e.share} 1 0`, tabindex: 0,
        "data-tip-v": e.share + "%", "data-tip-l": e.name, text: e.share + "%"})));
    ac.append(seg,
      h("div", {class: "legend"}, R.errorAudit.map((e, i) => h("span", {class: "k"}, h("span", {class: "sw", style: `background:var(--s${i + 1})`}), e.name))),
      h("p", {class: "note", text: "Criterion use = right place, wrong rule."}));
    // Print a share inside its block only when it fits. Re-measured on every resize, including
    // when the panel is first shown (hidden panels measure 0 wide).
    const fitLabels = () => $$(".segbar > div", ac).forEach((d, i) => {
      if (d.offsetWidth) d.textContent = d.offsetWidth >= 36 ? R.errorAudit[i].share + "%" : "";
    });
    if (window.ResizeObserver) new ResizeObserver(fitLabels).observe(seg); else fitLabels();
    tableView(ac, ["Error type", "Share (%)"], R.errorAudit.map(e => [e.name, e.share]));

    // Gold scope by tier (Table 4)
    const tc = $("#tierCard");
    tc.append(h("p", {class: "ctitle", text: "Showing where to look: about +11 pp for every tier"}),
      h("p", {class: "csub", text: "All 1,462 questions (Table 4)."}),
      h("div", {class: "legend"}, h("span", {class: "k"}, h("span", {class: "sw s1"}), "Full context"),
        h("span", {class: "k"}, h("span", {class: "sw s2"}), "Gold scope")));
    barChart(tc, {rows: R.goldScopeTiers.map(t => ({label: t.tier, series: [{v: t.full, tipL: "full context"}, {v: t.gold, cls: "s2", tipL: "gold scope"}]})),
      domain: [0, 100], ticks: [0, 25, 50, 75, 100], refs: [{v: R.human, label: "Human 72.4%"}], fmt: v => fmt1(v) + "%"});
    tableView(tc, ["Tier", "Full", "Gold scope", "Δ"], R.goldScopeTiers.map(t => [t.tier, fmt1(t.full), fmt1(t.gold), "+" + fmt1(t.gold - t.full)]));
  })();

  // ================================================ STEP 5: THE NUMBERS
  (function stepNumbers() {
    const sel = $("#nModel");
    R.models.forEach((m, i) => sel.append(h("option", {value: i, text: m.name + (i ? ` (${m.tier})` : "")})));
    sel.value = "1";
    function drawCap() {
      const m = R.models[+sel.value];
      const card = $("#capCard");
      card.replaceChildren(h("p", {class: "ctitle", text: `By skill: ${m.name}`}),
        h("p", {class: "csub", text: "Table 3. The human line is an overall average, not per skill."}),
        h("div", {class: "legend"}, h("span", {class: "k"}, h("span", {class: "sw s1"}), "Baseline"),
          h("span", {class: "k"}, h("span", {class: "sw s2"}), "Chain-of-thought")));
      barChart(card, {
        rows: R.capabilities.map((c, i) => ({label: c, sub: R.capabilityNames[c],
          series: [{v: m.base[i], tipL: `${m.name} · ${c} baseline`}, {v: m.cot[i], cls: "s2", tipL: `${m.name} · ${c} CoT`}]})),
        domain: [0, 100], ticks: [0, 25, 50, 75, 100],
        refs: [{v: R.random, label: "Chance 25%", cls: "left"}, {v: R.human, label: "Human 72.4%"}], fmt: v => fmt1(v)
      });
      tableView(card, ["Capability", "Baseline", "CoT", "Δ"], R.capabilities.map((c, i) =>
        [`${c} ${R.capabilityNames[c]}`, fmt1(m.base[i]), fmt1(m.cot[i]), (m.cot[i] - m.base[i] >= 0 ? "+" : "") + fmt1(m.cot[i] - m.base[i])]));
    }
    sel.addEventListener("change", drawCap);
    drawCap();

    const fc = $("#famCard");
    fc.append(h("p", {class: "ctitle", text: "Every method stays below humans"}),
      h("p", {class: "csub", text: "Table 14, with 95% CIs. Gray = oracle tests, not real methods."}));
    barChart(fc, {rows: R.families.map(f => ({label: f.name, series: [{v: f.mean, cls: f.diagnostic ? "gray" : "", lo: f.lo, hi: f.hi, tipL: `95% CI ${fmt1(f.lo)}–${fmt1(f.hi)}`}]})),
      domain: [0, 100], ticks: [0, 25, 50, 75, 100], refs: [{v: R.random, label: "Chance", cls: "left"}, {v: R.human, label: "Human 72.4%"}], fmt: v => fmt1(v), lw: "11.5rem"});
    tableView(fc, ["Family", "Mean", "95% CI"], R.families.map(f => [f.name, fmt1(f.mean), `${fmt1(f.lo)}–${fmt1(f.hi)}`]));

    const lc = $("#liftCard");
    lc.append(h("p", {class: "ctitle", text: "Does \"think step by step\" help?"}),
      h("p", {class: "csub", text: "Average gain over baseline across 5 reasoning prompts, in pp (Table 17)."}));
    barChart(lc, {rows: R.reasoningLift.map(([n, v]) => ({label: n, series: [{v, cls: v < 0 ? "neg" : "", tipL: "mean lift (pp)"}]})),
      domain: [-10, 10], ticks: [-10, -5, 0, 5, 10], fmt: v => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt1(Math.abs(v)), diverging: true, thin: true});
    tableView(lc, ["Model", "Mean lift (pp)"], R.reasoningLift.map(([n, v]) => [n, (v > 0 ? "+" : "") + fmt1(v)]));
  })();

  // ----------------------------------------------------------- charts
  /**
   * Horizontal bar chart in plain HTML. rows: [{label, sub?, series:[{v, cls?, lo?, hi?, tipL}]}]
   * Bars grow from a single baseline (0, or the centre for diverging charts),
   * 4px rounded data ends, ≤ 16px thick, values at the tip, hairline grid.
   */
  function barChart(parent, o) {
    const [d0, d1] = o.domain;
    const x = v => ((v - d0) / (d1 - d0)) * 100;
    const chart = h("div", {class: "chart", style: o.lw ? `--lw:${o.lw}` : null});
    const grid = h("div", {class: "cgrid", "aria-hidden": "true"},
      o.ticks.map(t => h("div", {class: "tick" + (t === 0 ? " zero" : ""), style: `left:${x(t)}%`})),
      (o.refs || []).map(r => h("div", {class: "ref " + (r.cls || (x(r.v) > 80 ? "right" : "")), style: `left:${x(r.v)}%`}, h("span", {text: r.label}))));
    chart.append(grid);
    for (const row of o.rows) {
      const n = row.series.length;
      const thick = n === 1 ? (o.thin ? 12 : 16) : 10, gap = 2;
      const height = Math.max(n * thick + (n - 1) * gap, o.thin ? 18 : 22);
      const plot = h("div", {class: "cplot", style: `height:${height}px`});
      row.series.forEach((s, i) => {
        const top = (height - (n * thick + (n - 1) * gap)) / 2 + i * (thick + gap);
        const zero = o.diverging ? x(0) : 0;
        const left = Math.min(zero, x(s.v)), w = Math.abs(x(s.v) - zero);
        plot.append(h("div", {class: "bar " + (s.cls || ""), tabindex: 0, style: `left:${left}%;width:${w}%;top:${top}px;height:${thick}px`,
          "data-tip-v": o.fmt(s.v), "data-tip-l": `${row.label}${s.tipL ? " · " + s.tipL : ""}`,
          "aria-label": `${row.label}: ${o.fmt(s.v)}${s.tipL ? " (" + s.tipL + ")" : ""}`}));
        if (s.lo != null) plot.append(h("div", {class: "ci", style: `left:${x(s.lo)}%;width:${x(s.hi) - x(s.lo)}%;top:${top + thick / 2}px`}));
        const tipAt = o.diverging ? (s.v >= 0 ? x(s.v) : x(0)) : x(s.hi != null ? Math.max(s.v, s.hi) : s.v);
        // Near the right edge the label would overflow the card, so it moves inside the bar end.
        const inside = !o.diverging && tipAt > 86 && s.hi == null;
        plot.append(h("span", {class: "bval" + (inside ? " inside" : ""), text: o.fmt(s.v),
          style: inside ? `right:${100 - tipAt}%;top:${top + thick / 2}px` : `left:${tipAt}%;top:${top + thick / 2}px`}));
      });
      chart.append(h("div", {class: "crow"},
        h("div", {class: "clabel"}, row.label, row.sub ? h("small", {text: row.sub}) : null), plot));
    }
    chart.append(h("div", {class: "caxis", "aria-hidden": "true"}, o.ticks.map(t => h("span", {style: `left:${x(t)}%`, text: String(t)}))));
    parent.append(chart);
  }
  function tableView(parent, head, rows) {
    parent.append(h("details", {class: "tview"}, h("summary", {text: "Table view"}),
      h("div", {class: "tablewrap"}, h("table", null,
        h("thead", null, h("tr", null, head.map(c => h("th", {text: c})))),
        h("tbody", null, rows.map(r => h("tr", null, r.map(c => h("td", {text: String(c)})))))))));
  }

  // ------------------------------------------------------ navigation
  const STEPS = ["see", "answer", "retrieve", "judge", "numbers"];
  function go(step, push) {
    if (!STEPS.includes(step)) step = "see";
    STEPS.forEach(s => { $("#p-" + s).hidden = s !== step; });  // ids differ from hashes so the browser never anchor-jumps
    $$(".step").forEach(b => b.setAttribute("aria-selected", String(b.dataset.step === step)));
    if (push !== false) history.replaceState(null, "", "#" + step);
    scrollTo({top: 0});
  }
  $$(".step").forEach(b => b.addEventListener("click", () => go(b.dataset.step)));
  $$("[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go)));
  addEventListener("hashchange", () => go(location.hash.slice(1), false));
  document.addEventListener("keydown", e => {
    if (e.target.closest("input, select, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
    const cur = STEPS.indexOf(location.hash.slice(1) || "see");
    if (e.key === "ArrowRight" && cur < STEPS.length - 1) go(STEPS[cur + 1]);
    if (e.key === "ArrowLeft" && cur > 0) go(STEPS[cur - 1]);
  });
  go(location.hash.slice(1) || "see", false);

  // --------------------------------------------------- header tools
  $("#themeBtn").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("tl-theme", root.dataset.theme);
  });
  const bigBtn = $("#bigBtn");
  bigBtn.setAttribute("aria-pressed", String(document.documentElement.classList.contains("big")));
  bigBtn.addEventListener("click", () => {
    const on = document.documentElement.classList.toggle("big");
    bigBtn.setAttribute("aria-pressed", String(on));
    store.set("tl-big", on ? "1" : "0");
  });
  $("#shareBtn").addEventListener("click", () => {
    const url = location.href.split("#")[0];
    $("#shareUrl").textContent = url;
    const box = $("#qr");
    box.replaceChildren();
    if (window.QRCode && /^https?:/.test(url)) {
      new window.QRCode(box, {text: url, width: 220, height: 220});
    } else {
      box.append(h("span", {style: "color:#191919;font-size:.85rem", text: /^https?:/.test(url) ? "QR code unavailable offline. Share the link below." : "Opened from a local file. Publish to GitHub Pages to get a shareable link."}));
    }
    const dlg = $("#shareDlg");
    if (dlg.showModal) dlg.showModal(); else alert(url);
  });
})();
