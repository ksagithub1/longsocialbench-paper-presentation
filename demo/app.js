/* Thread Detective: a 4-round, ~5-minute game about LongSocialBench (EMNLP 2026).
 *
 *   Round 1  Untangle         follow a reply chain through the flat list (what the model must do)
 *   Round 2  Be the AI        two benchmark-style questions, answered from the flat list only
 *   Round 3  Beat the search  pick 3 messages to send vs. live BM25 keyword search
 *   Round 4  Judge it         told where to look, label each reply (finding vs. judging)
 *
 * Navigation: ← Back on every round, clickable round numbers in the top bar, and the
 * results screen links to each round. A finished round opens in review mode (your
 * results) with a "Try again" button. Jump directly with #r1 … #r4 or #end.
 *
 * Depends on data/thread.js, data/results.js, threadlib.js. No build step.
 */
(function () {
  "use strict";
  const T = window.THREAD, R = window.RESULTS, L = window.ThreadLib;
  const C = T.comments;
  const byId = new Map(C.map(c => [c.id, c]));
  const IDX = L.buildIndex(C);
  const TIME = L.serialize(C, "time").map(l => l.id);   // the flat list the model reads
  const DFS = L.serialize(C, "dfs").map(l => l.id);     // the same thread as a tree
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----------------------------------------------------------- helpers
  const $ = (s, el = document) => el.querySelector(s);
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

  // Round instructions. `do`/`learn` appear on the start page; `goal`/`steps`/`tip` in each round's
  // "How this round works" box. **double asterisks** mark bold text.
  const ROUNDS = [
    {icon: "🧶", title: "Untangle",
      do: "Tap through one argument in a long list, against the clock.",
      learn: "why AI loses track of who's replying to whom",
      goal: "Follow Leo and Sam's argument through the list as fast as you can.",
      steps: [
        ["⏱", "Press **Go!** to start the timer."],
        ["1️⃣", "Leo's message **#1** is already marked. Find the reply to it: look for the tag **↩ #1** (it's Sam's)."],
        ["👆", "Keep tapping each next reply in their argument. The bar at the top tells you whose reply to find."],
        ["🧶", "After 7 taps you're done. Press **Untangle** to see the same thread as a tree."]]},
    {icon: "🤖", title: "Be the AI",
      do: "Answer 2 questions using only the list.",
      learn: "what the benchmark actually asks AI",
      goal: "Answer 2 questions about the thread, the way the AI has to.",
      steps: [
        ["📖", "Read the question in the card."],
        ["📜", "Scroll the list below it to find the messages you need. There's no tree here, just like for the AI."],
        ["👆", "Tap your answer. You'll see if you're right, and the messages that mattered light up."]]},
    {icon: "🔎", title: "Beat the search",
      do: "Pick the 3 most useful messages, then race keyword search.",
      learn: "why search tools miss key messages",
      goal: "Choose the best 3 messages for answering a question, then see if you beat keyword search.",
      steps: [
        ["❓", `The question is: **${T.search.question}** (Priya's idea is #2.) Keyword search will search for exactly these words.`],
        ["👆", "Tap the **3 messages** you'd send to the AI. Tap one again to unselect it."],
        ["📨", "Press **Send to AI** to compare your picks with what keyword search picked."]],
      tip: "Reactions to Priya's idea are replies to #2 (look for ↩ #2). But not every reply is about the idea."},
    {icon: "⚖️", title: "Judge it",
      do: "Sort 6 replies: 👍 for · 👎 against · 🤷 off topic.",
      learn: "why judging is AI's weakest spot",
      goal: "Decide what each reply to Priya's idea really means.",
      steps: [
        ["💡", "Read Priya's idea in the 💡 box."],
        ["🃏", "A reply shows up on a card. Is it 👍 **For it**, 👎 **Against it**, or 🤷 **Off topic**?"],
        ["✅", "You'll see right away if you're right. There are 6 cards."]],
      tip: "Jokes and questions can mean more than they say. Read carefully!"}
  ];
  /** Turn "plain **bold** plain" into text and <b> nodes (content is our own, never user input). */
  const rich = str => str.split("**").map((part, i) => (i % 2 ? h("b", {text: part}) : part));
  const JUDGE_NAMES = {for: "For it", against: "Against it", off: "Off topic"};
  const JUDGE_EMOJI = {for: "👍", against: "👎", off: "🤷"};

  // Per-round results. res[i] is null until round i is finished; then the round opens in review mode.
  const state = {stars: [0, 0, 0, 0], detail: ["", "", "", ""], res: [null, null, null, null]};
  let current = -1;   // -1 intro · 0..3 rounds · 4 results
  let screenId = 0;   // bumps on every navigation, so timers from a screen you left do nothing
  const stage = $("#stage");

  // ------------------------------------------------------- navigation
  function progress() {
    $("#rounds").replaceChildren(...ROUNDS.map((r, i) => {
      const done = !!state.res[i];
      return h("li", null, h("button", {
          type: "button", class: i === current ? "now" : done ? "done" : "",
          "aria-current": i === current ? "step" : null, title: done ? `Review ${r.title}` : r.title,
          onclick: () => show(i)},
        h("span", {class: "n", text: done && i !== current ? "✓" : String(i + 1)}),
        h("span", {class: "lab", text: r.title}),
        done && i !== current ? h("span", {class: "st", text: "★".repeat(state.stars[i]), "aria-label": `${state.stars[i]} stars`}) : null));
    }));
  }
  function show(i) {
    screenId++;
    current = i;
    progress();
    const hash = i < 0 ? "" : "#" + (i >= ROUNDS.length ? "end" : "r" + (i + 1));
    history.replaceState(null, "", location.pathname + location.search + hash);
    const screen = h("section", {class: "screen"});
    stage.replaceChildren(screen);
    scrollTo({top: 0});
    (i < 0 ? intro : i >= ROUNDS.length ? finale : [untangle, quiz, search, judge][i])(screen);
  }
  /** Wrap a delayed callback so it only runs if the player is still on the same screen. */
  const live = fn => { const sid = screenId; return (...a) => { if (sid === screenId) fn(...a); }; };
  function replay(i) {
    state.res[i] = null; state.stars[i] = 0; state.detail[i] = "";
    show(i);
  }
  function finishRound(i, res, stars, detail) {
    state.res[i] = res; state.stars[i] = stars; state.detail[i] = detail;
    progress();
  }

  // ---------------------------------------------------- shared pieces
  function msgEl(c, tappable) {
    return h("div", {class: "msg" + (tappable ? " tap" : ""), "data-id": c.id, style: `--d:${IDX.depth.get(c.id)}`,
        role: tappable ? "button" : null, tabindex: tappable ? 0 : null},
      h("span", {class: "av", style: `--av:${T.people[c.author]}`, "aria-hidden": "true", text: c.author[0]}),
      h("div", {class: "body"},
        h("span", {class: "who"}, h("b", {text: c.author}), h("span", {class: "id", text: "#" + c.id}),
          c.parent === null ? h("span", {class: "re op", text: "started it"})
            : h("span", {class: "re", title: "reply to #" + c.parent, "aria-label": "reply to #" + c.parent, text: "↩ #" + c.parent})),
        " ", h("span", {class: "txt", text: c.text})));
  }
  /** The flat list. `tall` = no inner scrollbar; the page scrolls instead (less nested scrolling on phones). */
  function threadEl(onTap, tall) {
    const box = h("div", {class: "thread" + (tall ? " tall" : "")});
    TIME.forEach(id => box.append(msgEl(byId.get(id), !!onTap)));
    if (onTap) {
      box.addEventListener("click", e => { const m = e.target.closest(".msg"); if (m) onTap(+m.dataset.id, m); });
      box.addEventListener("keydown", e => {
        if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("msg")) { e.preventDefault(); onTap(+e.target.dataset.id, e.target); }
      });
    }
    return box;
  }
  const msgIn = (list, id) => list.querySelector(`[data-id="${id}"]`);
  function badge(m, text, cls) {
    m.querySelector(".badge")?.remove();
    m.classList.toggle("badged", !!text);
    if (text) m.append(h("span", {class: "badge" + (cls ? " " + cls : ""), text}));
  }
  function shake(m) {
    m.classList.remove("shake"); void m.offsetWidth; m.classList.add("shake");
    setTimeout(() => m.classList.remove("shake"), 450);   // flash red, then go back to normal
  }
  function scrollInto(list, m) { list.scrollTo({top: m.offsetTop - list.offsetTop - 12, behavior: REDUCED ? "auto" : "smooth"}); }
  const bot = (...say) => h("div", {class: "bot"}, h("div", {class: "face", "aria-hidden": "true", text: "🤖"}), h("div", {class: "say"}, ...say));
  function starsEl(n, of = 3) {
    return h("div", {class: "stars", role: "img", "aria-label": `${n} of ${of} stars`},
      Array.from({length: of}, (_, i) => h("span", {class: i < n ? "pop" : "off", style: `animation-delay:${i * 0.15}s`, text: "★"})));
  }
  const scoreCard = (title, note, stars) => h("div", {class: "card"},
    h("p", {class: "q", style: "font-weight:900;font-size:1.3rem;margin:0", text: title}),
    note ? h("p", {class: "tiny", style: "margin:2px 0 0", text: note}) : null,
    starsEl(stars));
  /** Bottom navigation: ← Back, ↻ Try again (once the round is finished), Next →. */
  function navRow(i) {
    const last = i === ROUNDS.length - 1;
    return h("div", {class: "navrow"},
      h("button", {class: "btn secondary", type: "button", onclick: () => show(i - 1)}, "← Back"),
      h("button", {class: "btn secondary", type: "button", onclick: () => replay(i)}, "↻ Try again"),
      h("button", {class: "btn", type: "button", onclick: () => show(i + 1)}, last ? "See your results →" : "Next round →"));
  }
  /** Round title plus the "How this round works" box (folded up when reviewing a finished round). */
  function header(i) {
    const r = ROUNDS[i], reviewing = !!state.res[i];
    const body = [
      h("p", {class: "goal"}, h("b", {text: "Goal: "}), r.goal),
      h("ol", {class: "steps"}, r.steps.map(([ico, text]) =>
        h("li", null, h("span", {class: "ico", "aria-hidden": "true", text: ico}), h("span", null, rich(text))))),
      r.tip ? h("p", {class: "tip"}, h("b", {text: "Tip: "}), r.tip) : null];
    return [
      h("div", {class: "topnav"},
        h("button", {class: "link", type: "button", onclick: () => show(i - 1)}, "← Back"),
        h("p", {class: "kicker", text: `Round ${i + 1} of 4`}),
        reviewing ? h("span", {class: "pill good", text: "Your results"}) : null),
      h("h2", {text: `${r.icon} ${r.title}`}),
      reviewing
        ? h("details", {class: "instr"}, h("summary", {text: "📋 How this round works"}), ...body)
        : h("div", {class: "instr"}, h("p", {class: "kicker", text: "How this round works"}), ...body)];
  }

  // ============================================================ INTRO
  function intro(s) {
    s.append(h("div", {class: "hero"},
      h("span", {class: "emoji", "aria-hidden": "true", text: "🕵️"}),
      h("h1", {text: "Can AI follow an online argument?"}),
      h("p", {class: "sub", text: "AI can now read a whole discussion at once. But does it get who's replying to whom? Play 4 quick rounds and find out."}),
      h("div", {class: "howto"},
        h("p", {class: "kicker", text: "How to play"}),
        h("ol", null,
          h("li", null, h("span", {class: "ico", "aria-hidden": "true", text: "👆"}), h("b", {text: "One small task per round."}), " Follow the hint at the top of the screen."),
          h("li", null, h("span", {class: "ico", "aria-hidden": "true", text: "⭐"}), h("b", {text: "Earn up to 3 stars."}), " Speed and right answers count."),
          h("li", null, h("span", {class: "ico", "aria-hidden": "true", text: "🔁"}), h("b", {text: "Go back anytime."}), " Tap a round number at the top to see your results or try again."))),
      h("p", {class: "kicker", style: "margin:20px 0 0", text: "The 4 rounds"}),
      h("div", {class: "preview"}, ROUNDS.map((r, i) => h("button", {type: "button", onclick: () => show(i)},
        h("span", {class: "num", text: state.res[i] ? "✓" : String(i + 1)}), `${r.icon} ${r.title}`,
        h("small", {text: r.do}),
        h("small", {class: "learn"}, "You'll learn: ", r.learn)))),
      h("button", {class: "btn big", type: "button", onclick: () => show(state.res.findIndex(x => !x) < 0 ? ROUNDS.length : state.res.findIndex(x => !x))},
        state.res.some(Boolean) ? "Continue →" : "Start →"),
      h("p", {class: "tiny", style: "margin-top:14px", text: "About 5 minutes · Based on LongSocialBench (EMNLP 2026)"}),
      h("p", {class: "tiny", style: "margin-top:2px", text: "The thread is an original example written for this game, not taken from the benchmark."})));
  }

  // ========================================================= ROUND 1
  const untangleTakeaway = () => bot("As a tree, it's one glance. ", h("b", {text: "The AI never gets the tree."}),
    ` It only gets the list, and real threads in the paper average ${R.meanNodes} messages (median ${R.medianTokens} tokens).`);

  function untangle(s) {
    const chain = T.untangle.chain;
    s.append(...header(0));
    if (state.res[0]) return review();

    const go = h("button", {class: "btn big", type: "button"}, "Go! ⏱");
    const startRow = h("div", {class: "row center"}, go);
    s.append(startRow);
    go.addEventListener("click", () => { startRow.remove(); play(); });

    function play() {
      let step = 1, done = false;
      const hint = h("span"), clock = h("span", {class: "pill", text: "0.0 s"});
      const list = threadEl(onTap, true);
      s.append(h("div", {class: "task"}, hint, clock), list);
      const first = msgIn(list, chain[0]);
      first.classList.add("hit"); badge(first, "1");
      setHint();
      const t0 = performance.now(), sid = screenId;
      const timer = setInterval(() => {
        if (sid !== screenId || done) { clearInterval(timer); return; }
        clock.textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s";
      }, 100);

      function setHint(miss) {
        const want = byId.get(chain[step]);
        fill(hint, miss ? h("span", {style: "color:var(--bad-ink)", text: "Not that one. "}) : null,
          `Find ${want.author}'s reply `, h("b", {text: `↩ #${chain[step - 1]}`}), `  (${step}/${chain.length - 1})`);
      }
      function onTap(id, m) {
        if (done || chain.slice(0, step).includes(id)) return;
        if (id !== chain[step]) { shake(m); setHint(true); return; }
        m.classList.add("hit"); badge(m, String(step + 1));
        step++;
        if (step < chain.length) setHint(); else finish();
      }
      function finish() {
        done = true;
        const secs = (performance.now() - t0) / 1000;
        finishRound(0, {secs}, secs <= 30 ? 3 : secs <= 60 ? 2 : 1, `${secs.toFixed(0)} s`);
        clock.textContent = secs.toFixed(1) + " s"; clock.classList.add("good");
        fill(hint, h("b", {text: `🎉 Done in ${secs.toFixed(1)} seconds!`}));
        confetti();
        const btn = h("button", {class: "btn", type: "button"}, "🧶 Untangle");
        const row = h("div", {class: "row center", style: "margin-top:14px"}, btn);
        s.append(row);
        btn.addEventListener("click", () => {
          row.remove();
          flipToTree(list, true, live(() => s.append(untangleTakeaway(), starsEl(state.stars[0]), navRow(0))));
        });
      }
    }
    function review() {
      const secs = state.res[0].secs;
      const list = threadEl(null, true);
      flipToTree(list, false);
      chain.forEach((id, k) => { const m = msgIn(list, id); m.classList.add("hit"); badge(m, String(k + 1)); });
      s.append(h("div", {class: "task"}, h("b", {text: "Your time"}), h("span", {class: "pill good", text: secs.toFixed(1) + " s"})),
        list, untangleTakeaway(), starsEl(state.stars[0]), navRow(0));
    }
  }
  /** FLIP animation: reorder the flat list into tree order and indent, animating each message to its new spot. */
  function flipToTree(list, animate, then) {
    if (!animate || !list.isConnected) {
      list.classList.add("tree");
      DFS.forEach(id => list.append(msgIn(list, id)));
      if (then) then();
      return;
    }
    list.scrollIntoView({block: "start"});   // jump to the top first so the whole tree forms on screen
    const items = [...list.children];
    const before = new Map(items.map(el => [el, el.getBoundingClientRect()]));
    list.classList.add("tree");
    DFS.forEach(id => list.append(msgIn(list, id)));
    if (REDUCED || !Element.prototype.animate) { then(); return; }
    items.forEach((el, i) => {
      const a = before.get(el), b = el.getBoundingClientRect();
      el.animate([{transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`}, {transform: "none"}],
        {duration: 800, easing: "cubic-bezier(.2,.8,.2,1)", delay: i * 15, fill: "backwards"});
    });
    setTimeout(then, 900);
  }

  // ========================================================= ROUND 2
  const quizTakeaway = () => bot("On the paper's benchmark, the ", h("b", {text: `best AI scores ${R.bestModel}%`}),
    ` and the average AI ${R.avgModel}%. Humans score ${R.human}%.`);
  /** Answer buttons for a question; once `chosen` is set they show right/wrong and the reason. */
  function optionsEl(q, chosen, onPick) {
    const opts = h("div", {class: "opts"});
    q.options.forEach((o, k) => {
      const b = h("button", {class: "opt", type: "button", onclick: () => onPick && onPick(k)}, o.text);
      if (chosen != null) {
        b.disabled = true;
        if (o.gold) b.classList.add("right");
        if (k === chosen && !o.gold) b.classList.add("wrong");
        if (o.gold || k === chosen) b.append(h("small", {text: o.why}));
      }
      opts.append(b);
    });
    return opts;
  }
  const qCard = (q, k, ...rest) => h("div", {class: "card qcard"},
    h("span", {class: "cap", text: `Question ${k + 1} of ${T.quiz.length} · ${q.capability}`}),
    h("p", {class: "q", text: q.question}),
    q.hint ? h("p", {class: "qhint"}, "💡 ", q.hint) : null, ...rest);

  function quiz(s) {
    s.append(...header(1));
    if (state.res[1]) return review();
    let qi = 0;
    const answers = [];
    const qbox = h("div"), list = threadEl(null);
    s.append(qbox, h("div", {class: "spacer"}), list);
    draw();

    function draw() {
      const q = T.quiz[qi];
      list.querySelectorAll(".msg").forEach(m => m.classList.remove("ev", "dim"));
      list.scrollTop = 0;
      fill(qbox, qCard(q, qi, optionsEl(q, null, pick)));

      function pick(k) {
        answers[qi] = k;
        const o = q.options[k];
        if (o.gold) confetti(60);
        const ev = new Set(q.evidence);
        list.querySelectorAll(".msg").forEach(m => m.classList.add(ev.has(+m.dataset.id) ? "ev" : "dim"));
        scrollInto(list, msgIn(list, TIME.find(id => ev.has(id))));
        const last = qi === T.quiz.length - 1;
        fill(qbox, qCard(q, qi, optionsEl(q, k),
          h("p", {class: "verdict " + (o.gold ? "ok" : "no"), text: o.gold ? "✓ Nice!" : "✗ Not quite. The answer is in green."}),
          h("p", {class: "tiny", text: "The messages you needed are highlighted in the list below."}),
          h("div", {class: "row end"}, h("button", {class: "btn", type: "button", onclick: () => (last ? finish() : (qi++, draw()))},
            last ? "See how AI did →" : "Next question →"))));
      }
    }
    function finish() {
      const right = answers.filter((k, i) => T.quiz[i].options[k].gold).length;
      finishRound(1, {answers: answers.slice()}, 1 + right, `${right}/${T.quiz.length} right`);
      list.remove();
      fill(qbox, scoreCard(`You got ${right} of ${T.quiz.length}!`, null, state.stars[1]), quizTakeaway(), navRow(1));
    }
    function review() {
      const ans = state.res[1].answers;
      const right = ans.filter((k, i) => T.quiz[i].options[k].gold).length;
      s.append(scoreCard(`You got ${right} of ${T.quiz.length}`, null, state.stars[1]),
        ...T.quiz.map((q, i) => qCard(q, i, optionsEl(q, ans[i]))), quizTakeaway(), navRow(1));
    }
  }

  // ========================================================= ROUND 3
  function search(s) {
    const S = T.search;
    // Useful = the hand-picked reactions to the idea (like the paper's author-chosen evidence),
    // not "any reply to #2": #16 replies to #2 but is off topic.
    const usefulSet = new Set(S.useful);
    const isReaction = id => usefulSet.has(id);
    s.append(...header(2));
    if (state.res[2]) return results(state.res[2].picked);

    const picked = [];
    const count = h("span", {class: "pill", text: `0/${S.budget} picked`});
    const send = h("button", {class: "btn", type: "button", disabled: true}, "Send to AI →");
    const task = h("div", {class: "task"}, count, send);
    const list = threadEl(onTap, true);
    s.append(task, list);

    function onTap(id, m) {
      const at = picked.indexOf(id);
      if (at >= 0) { picked.splice(at, 1); m.classList.remove("picked"); badge(m, null); }
      else if (picked.length < S.budget) { picked.push(id); m.classList.add("picked"); badge(m, "✓", "pick"); }
      else { shake(m); return; }
      count.textContent = `${picked.length}/${S.budget} picked`;
      send.disabled = picked.length < S.budget;
    }
    send.addEventListener("click", () => {
      const mine = picked.filter(isReaction).length;
      finishRound(2, {picked: picked.slice()}, Math.max(1, mine), "");
      task.remove(); list.remove();
      results(picked, true);
    });

    function results(mineIds, celebrate) {
      const bm25 = L.bm25Rank(C, S.question).slice(0, S.budget).map(r => r.id);
      const mine = mineIds.filter(isReaction).length, theirs = bm25.filter(isReaction).length;
      state.detail[2] = `${mine} vs ${theirs}`;
      const reason = id => isReaction(id) ? "✓ A reaction to the idea"
        : id === S.about ? "✗ The idea itself, not a reaction"
        : byId.get(id).parent === S.about ? `✗ Replies to #${S.about}, but it's off topic`
        : `✗ Not a reply to #${S.about}` + (/fire/i.test(byId.get(id).text) ? ' (it just says "fire")' : "");
      const side = (title, ids, n) => h("div", {class: "side"},
        h("h3", null, title, h("span", {class: "pill" + (n ? " good" : ""), text: `${n}/${S.budget} useful`})),
        ids.map(id => h("div", {class: "item " + (isReaction(id) ? "yes" : "no")},
          h("b", {text: reason(id)}), `#${id} ${byId.get(id).author}: ${byId.get(id).text}`)));
      s.append(h("p", {class: "searched"}, "🔎 Keyword search looked for the words in: ", h("b", {text: `“${S.question}”`})),
        h("div", {class: "vs"}, side("🙋 You", mineIds, mine), side("🔎 Keyword search", bm25, theirs)));
      if (celebrate && mine > theirs) confetti();
      s.append(bot("Keyword search grabs messages that share words with the question, like a fire alarm story. ",
        h("b", {text: `In the paper, search finds only ${R.searchRecall[0]}–${R.searchRecall[1]}% of the messages the AI needs,`}),
        " and every search method did worse than sending the whole thread."), starsEl(state.stars[2]), navRow(2));
    }
  }

  // ========================================================= ROUND 4
  function judge(s) {
    const J = T.judge, about = byId.get(J.about);
    s.append(...header(3));
    const note = h("div", {class: "parentnote"}, "💡 ", h("b", {text: `#${about.id} ${about.author}: `}), about.text);
    s.append(note);
    if (state.res[3]) return results(state.res[3].choices);

    let i = 0, busy = false;
    const choices = {};
    const deck = h("div", {class: "deck"});
    const flash = h("div", {class: "flash", "aria-live": "polite"});
    const counter = h("p", {class: "counter"});
    const buttons = h("div", {class: "choices"},
      Object.keys(JUDGE_NAMES).map(k =>
        h("button", {class: "choice", type: "button", onclick: () => choose(k)}, h("span", {"aria-hidden": "true", text: JUDGE_EMOJI[k]}), JUDGE_NAMES[k])));
    // Like round 1's "Go!": read the instructions first, then jump down so the idea, the card
    // and the answer buttons all fit on screen (small phones included).
    const start = h("button", {class: "btn big", type: "button"}, "Start sorting →");
    const startRow = h("div", {class: "row center"}, start);
    s.append(startRow);
    start.addEventListener("click", () => {
      startRow.remove();
      s.append(deck, buttons, flash, counter);
      showCard();
      note.scrollIntoView({block: "start", behavior: REDUCED ? "auto" : "smooth"});
    });

    function showCard() {
      const c = byId.get(J.order[i]);
      fill(deck, h("div", {class: "jcard"},
        h("div", {class: "who"}, h("span", {class: "av", style: `--av:${T.people[c.author]};width:28px;height:28px;font-size:.8rem`, text: c.author[0]}),
          h("b", {text: c.author}), h("span", {class: "id", text: "#" + c.id})),
        c.text));
      counter.textContent = `${i + 1} of ${J.order.length}`;
      flash.className = "flash"; flash.replaceChildren();   // feedback always belongs to the card it's about
      buttons.querySelectorAll("button").forEach(b => { b.disabled = false; });
    }
    function next() {
      i++; busy = false;
      if (i < J.order.length) showCard(); else finish();
    }
    function choose(k) {
      if (busy) return;
      busy = true;
      buttons.querySelectorAll("button").forEach(b => { b.disabled = true; });
      const id = J.order[i], gold = J.labels[id], ok = k === gold;
      choices[id] = k;
      flash.className = "flash " + (ok ? "ok" : "no");
      deck.firstChild.classList.add("out-" + k);
      if (ok) {
        flash.textContent = `✓ ${id === 7 || id === 10 ? "Tricky one, nice! " : ""}${J.notes[id]}`;
        setTimeout(live(next), 900);
      } else {
        // Wrong: explain, and let the player move on when they've read it.
        const last = i === J.order.length - 1;
        fill(flash, h("div", {text: `✗ #${id}: it's "${JUDGE_NAMES[gold]}". ${J.notes[id]}`}),
          h("button", {class: "btn", type: "button", onclick: next}, last ? "See results →" : "Next card →"));
      }
    }
    function finish() {
      const right = J.order.filter(id => choices[id] === J.labels[id]).length;
      finishRound(3, {choices: {...choices}}, right >= J.order.length ? 3 : right >= J.order.length - 2 ? 2 : 1, `${right}/${J.order.length} right`);
      deck.remove(); buttons.remove(); counter.remove(); flash.remove();
      if (right >= J.order.length - 1) confetti();
      results(choices);
    }
    function results(ch) {
      const right = J.order.filter(id => ch[id] === J.labels[id]).length;
      const ladder = h("div", {class: "ladder"}, R.oracle.map(o =>
        h("div", {class: "r"}, h("span", {text: o.name}), h("div", {class: "track"}, h("div", {class: "fill", "data-w": o.acc, text: o.acc + "%"})))));
      const yours = h("div", {class: "picks"}, J.order.map(id => {
        const c = byId.get(id), ok = ch[id] === J.labels[id];
        return h("div", {class: "pk " + (ok ? "yes" : "no")},
          h("span", {class: "mark", text: ok ? "✓" : "✗"}),
          h("span", {class: "t"}, h("b", {text: `#${id} ${c.author}: `}), c.text),
          h("span", {class: "lab", title: `You said ${JUDGE_NAMES[ch[id]]}`},
            JUDGE_EMOJI[ch[id]], ok ? null : h("small", {text: ` → ${JUDGE_EMOJI[J.labels[id]]}`})));
      }));
      s.append(scoreCard(`You got ${right} of ${J.order.length}!`, "The joke (#10) is a yes, and the question (#7) is a no.", state.stars[3]),
        yours,
        bot("For the best AI, being told where to look helps only a little. Knowing how to judge each message helps a lot. Here's ", h("b", {text: "Claude Opus 4.7"}), ":", ladder,
          h("p", {class: "tiny", style: "margin:8px 0 0", text: "The big jump comes from knowing how to judge each message, not where to look. (Table 21, 510-question subset)"})),
        navRow(3));
      requestAnimationFrame(() => requestAnimationFrame(() =>
        ladder.querySelectorAll(".fill").forEach(f => { f.style.width = f.dataset.w + "%"; })));
    }
  }

  // ========================================================== RESULTS
  // "You vs. AI": the player's own answers next to the paper's AI scores on the same skill.
  // Nothing is sent anywhere, and no other player's answers are shown.
  const TOTAL_ITEMS = T.quiz.length + T.search.budget + T.judge.order.length;   // 2 + 3 + 6 = 11 judgment items
  /** Per-round correctness from this player's saved answers (null for rounds not played yet). */
  function myResults() {
    const quiz = state.res[1] ? state.res[1].answers.map((k, i) => !!T.quiz[i].options[k].gold) : null;
    const useful = state.res[2] ? state.res[2].picked.filter(id => T.search.useful.includes(id)).length : null;
    const sorted = state.res[3] ? T.judge.order.filter(id => state.res[3].choices[id] === T.judge.labels[id]).length : null;
    const all = quiz && useful != null && sorted != null;
    const correct = all ? quiz.filter(Boolean).length + useful + sorted : null;
    return {quiz, useful, sorted, correct, pct: all ? Math.round(correct / TOTAL_ITEMS * 100) : null};
  }
  /** How many useful messages live BM25 keyword search finds with the same 3-message budget. */
  const searchFound = () => L.bm25Rank(C, T.search.question).slice(0, T.search.budget)
    .filter(r => T.search.useful.includes(r.id)).length;
  /** Horizontal bars: "You" first (if played), then the comparison rows, highest first. */
  function cmpBars(you, rows) {
    const list = [...rows].sort((a, b) => b.pct - a.pct);
    if (you != null) list.unshift({name: "You", pct: you, you: true});
    const box = h("div", {class: "cmp"}, list.map(r =>
      h("div", {class: "r" + (r.you ? " you" : r.human ? " human" : r.tool ? " tool" : "")},
        h("span", {class: "nm"}, r.you ? "⭐ You" : r.human ? "👥 " + r.name : r.tool ? "🔎 " + r.name : "🤖 " + r.name),
        h("div", {class: "track"}, h("div", {class: "fill", "data-w": r.pct})),
        h("span", {class: "pc", text: (r.you ? String(r.pct) : r.pct.toFixed(1)) + "%"}))));
    requestAnimationFrame(() => requestAnimationFrame(() =>
      box.querySelectorAll(".fill").forEach(f => { f.style.width = Math.max(1.5, +f.dataset.w) + "%"; })));
    return box;
  }
  function cmpCard({icon, title, where, you, bars, insight}) {
    return h("div", {class: "card cmpcard"},
      h("div", {class: "cmphead"},
        h("div", null, h("p", {class: "cmptitle"}, `${icon} ${title}`), h("p", {class: "cmpwhere", text: where})),
        you),
      bars,
      insight ? h("p", {class: "cmpinsight", text: insight}) : null);
  }
  const youChip = ok => ok == null ? h("span", {class: "ychip na", text: "Not played yet"})
    : h("span", {class: "ychip " + (ok ? "ok" : "no"), text: ok ? "✓ You got it" : "✗ You missed it"});
  const scoreChip = (n, of) => n == null ? youChip(null) : h("span", {class: "ychip " + (n / of >= 0.5 ? "ok" : "no"), text: `You: ${n} of ${of}`});

  function finale(s) {
    const total = state.stars.reduce((a, b) => a + b, 0);
    const played = state.res.filter(Boolean).length;
    const me = myResults();
    const M = R.compareModels;
    const skill = key => M.map(m => ({name: m.name, pct: m[key]}));
    const title = played < ROUNDS.length ? "Almost there!" : total >= 10 ? "Thread Detective 🏆" : total >= 7 ? "Sharp Reader 🔍" : "Getting the Hang of It 🌱";

    s.append(h("div", {class: "hero", style: "padding-top:6px"},
        h("p", {class: "kicker", text: "Your results"}), h("h1", {text: title}), starsEl(Math.round(total / 4), 3),
        h("p", {class: "tiny", text: `${total} of 12 stars` + (played < ROUNDS.length ? ` · ${ROUNDS.length - played} round${ROUNDS.length - played > 1 ? "s" : ""} left` : "")})),
      h("div", {class: "roundsum"}, ROUNDS.map((r, i) =>
        h("button", {type: "button", onclick: () => show(i)},
          h("span", null, `${r.icon} ${r.title} `, h("small", {style: "color:var(--ink-2)", text: state.res[i] ? state.detail[i] : "not played yet"})),
          h("span", {class: "go"}, h("span", {class: "st", text: "★".repeat(state.stars[i]) + "☆".repeat(3 - state.stars[i])}), " ›")))),
      h("p", {class: "tiny", style: "text-align:center;margin:6px 0 0", text: "Tap a round to see your answers or try it again."}),

      h("h2", {style: "margin:28px 0 4px", text: "🤖 You vs. AI"}),
      h("p", {class: "sub", text: "Your answers next to how AI models score on the same kind of question in the paper."}),

      h("div", {class: "card cmpcard overall"},
        h("div", {class: "cmphead"},
          h("div", null, h("p", {class: "cmptitle", text: "🏁 Overall"}),
            h("p", {class: "cmpwhere", text: me.pct == null ? "Finish rounds 2–4 to get your overall score" : `You got ${me.correct} of ${TOTAL_ITEMS} questions right in rounds 2–4`}))),
        cmpBars(me.pct, [{name: "Human readers", pct: R.human, human: true}, ...M.map(m => ({name: m.name, pct: m.overall}))]),
        h("p", {class: "cmpinsight", text: "No AI model gets close to human readers."})),

      cmpCard({icon: "🔀", title: "Spotting when a conversation changes topic", where: "Round 2 · question 1",
        you: youChip(me.quiz ? me.quiz[0] : null), bars: cmpBars(null, skill("C4")),
        insight: "Even the best of all 18 models in the paper misses this about 1 in 3 times."}),
      cmpCard({icon: "🧍", title: "Tracking one person across the thread", where: "Round 2 · question 2",
        you: youChip(me.quiz ? me.quiz[1] : null), bars: cmpBars(null, skill("C5")),
        insight: "None of the paper's 18 models gets this right more than about 2 in 3 times."}),
      // Same measure as the paper's Table 18: share of the needed messages that were found (recall).
      cmpCard({icon: "🔎", title: "Finding the messages that matter",
        where: `Round 3 · share of the ${T.search.useful.length} useful messages found (you could pick ${T.search.budget})`,
        you: me.useful == null ? youChip(null) : h("span", {class: "ychip " + (me.useful / T.search.budget >= 0.5 ? "ok" : "no"), text: `You found ${me.useful} of ${T.search.useful.length}`}),
        bars: cmpBars(me.useful == null ? null : Math.round(me.useful / T.search.useful.length * 100),
          [{name: "Keyword · here", pct: Math.round(searchFound() / T.search.useful.length * 100), tool: true},
            ...R.compareSearch.map(x => ({...x, tool: true}))]),
        insight: "Search tools grab messages with matching words. In the paper they find only 20–31% of what's needed, even when picking 20–50 messages."}),
      cmpCard({icon: "⚖️", title: "Reading how a set of replies splits", where: "Round 4 · your 6 cards",
        you: scoreChip(me.sorted, T.judge.order.length),
        bars: cmpBars(me.sorted == null ? null : Math.round(me.sorted / T.judge.order.length * 100), skill("C3")),
        insight: "One of AI's weakest skills: the average model gets 41%."}),

      h("p", {class: "tiny", style: "margin:12px 4px 0", text:
        "AI scores are from the paper (Tables 3, 13, 15 and 18), with the whole thread given. Models answered the paper's own questions on much longer threads, not these ones, so compare loosely."}),
      h("p", {class: "lesson", text: "Reading the whole thread isn't enough. AI has to find the right messages, then judge them correctly."}),
      h("div", {class: "row center"},
        h("button", {class: "btn secondary", type: "button", onclick: () => show(ROUNDS.length - 1)}, "← Back"),
        h("button", {class: "btn", type: "button", onclick: () => {
          state.stars = [0, 0, 0, 0]; state.detail = ["", "", "", ""]; state.res = [null, null, null, null]; show(-1);
        }}, "Play again"),
        h("a", {class: "btn secondary", href: "https://aclanthology.org/2026.emnlp-main.896/", target: "_blank", rel: "noopener",
          style: "text-decoration:none;display:inline-flex;align-items:center"}, "Read the paper ↗")));
    if (played === ROUNDS.length && total >= 7) confetti(160);
  }

  // ---------------------------------------------------------- confetti
  function confetti(n = 110) {
    if (REDUCED) return;
    const cv = $("#confetti"), ctx = cv.getContext("2d"), dpr = devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const cols = ["#7b6cf6", "#f6b04f", "#2fae7f", "#f4b0c9", "#a9c8f5", "#f7b7a3"];
    const ps = Array.from({length: n}, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 160, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 4,
      c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3
    }));
    const t0 = performance.now();
    (function tick(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
      }
      if (t - t0 < 1800) requestAnimationFrame(tick); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ------------------------------------------------------------- share
  $("#shareBtn").addEventListener("click", () => {
    const url = location.href.split("#")[0];
    $("#shareUrl").textContent = url;
    const box = $("#qr");
    box.replaceChildren();
    if (window.QRCode && /^https?:/.test(url)) new window.QRCode(box, {text: url, width: 220, height: 220});
    else box.textContent = /^https?:/.test(url) ? "QR code needs internet. Share the link below." : "Opened from a file. Use the GitHub Pages link to share.";
    const dlg = $("#shareDlg");
    if (dlg.showModal) dlg.showModal(); else alert(url);
  });
  $("#homeBtn").addEventListener("click", () => show(-1));

  // -------------------------------------------------------------- start
  const m = /^#(?:r([1-4])|(end))$/.exec(location.hash);
  show(!m ? -1 : m[2] ? ROUNDS.length : +m[1] - 1);
})();
