// Numbers from Liu et al. (EMNLP 2026), "LongSocialBench: Do Long-Context LLMs
// Understand Online Discussion Threads?". Source table noted beside each value.
window.RESULTS = {
  human: 72.4,        // mean of 5 human readers (Table 15)
  avgModel: 43.9,     // 18-model average, full thread in context (Table 13/14)
  bestModel: 63.0,    // best single setting: Claude-Opus-4.7 + option elimination (Table 13, abstract)
  goldScope: 55.0,    // 18-model average when told where to look (Table 4)
  meanNodes: 662,     // mean messages per benchmark thread (Table 6)
  medianTokens: "73K",// median thread length (Table 6)
  searchRecall: [20, 31], // % of needed messages found by BM25/E5, k=20..50 (Table 18)
  // "You vs. AI" page. Every model score is with the whole thread given and no extra prompting.
  //   Per-skill scores: Table 3 (Baseline, C3/C4/C5). Overall: Table 13 ("Full" column).
  //   Average AI = mean of all 18 models. These are scores on the paper's benchmark (much
  //   longer threads) for the same skill each round tests, NOT answers to this game's questions.
  compareModels: [
    {name: "Claude Opus 4.7", C3: 49.1, C4: 67.0, C5: 54.1, overall: 56.0},
    {name: "GPT-5",           C3: 43.7, C4: 58.9, C5: 63.8, overall: 52.9},
    {name: "Gemini 2.5 Pro",  C3: 52.1, C4: 49.7, C5: 45.9, overall: 51.5},
    {name: "Average AI",      C3: 40.8, C4: 43.0, C5: 42.7, overall: 43.9, avg: true}
  ],
  // Search tools in the paper: mean share of needed messages retrieved (Table 18)
  compareSearch: [
    {name: "BM25 search (paper)", pct: 20.1},   // top 20 comments
    {name: "E5 search (paper)",   pct: 31.0}    // top 50 comments
  ],
  // Claude-Opus-4.7, 510-question subset (Table 21)
  oracle: [
    {name: "On its own",          acc: 63.1},
    {name: "+ told where to look", acc: 66.7},
    {name: "+ told how to judge",  acc: 81.4},
    {name: "+ both",               acc: 98.6}
  ]
};
