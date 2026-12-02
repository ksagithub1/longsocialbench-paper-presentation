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
  // Claude-Opus-4.7, 510-question subset (Table 21)
  oracle: [
    {name: "On its own",          acc: 63.1},
    {name: "+ told where to look", acc: 66.7},
    {name: "+ told how to judge",  acc: 81.4},
    {name: "+ both",               acc: 98.6}
  ]
};
