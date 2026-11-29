// Numbers transcribed from Liu et al. (EMNLP 2026), "LongSocialBench: Do
// Long-Context LLMs Understand Online Discussion Threads?". Table/figure
// references are given next to each block so they can be checked.
window.RESULTS = {
  human: 72.4,          // mean of 5 readers, stratified 150-item sample (Table 15)
  random: 25.0,

  // Table 3: per-model capability accuracy (%), C1..C6, Baseline and CoT.
  capabilities: ["C1", "C2", "C3", "C4", "C5", "C6"],
  capabilityNames: {
    C1: "Local social meaning",
    C2: "Reply-pair interaction",
    C3: "Collective structure",
    C4: "Temporal dynamics",
    C5: "Participant profile",
    C6: "Cross-subdiscussion variation"
  },
  models: [
    {name: "Mean (18 models)", tier: "All",              base: [59.8, 50.7, 40.8, 43.0, 42.7, 38.6], cot: [61.7, 57.4, 40.1, 42.8, 46.9, 41.1]},
    {name: "Claude-Opus-4.7",   tier: "Closed frontier", base: [74.5, 65.2, 49.1, 67.0, 54.1, 50.0], cot: [79.4, 71.9, 53.1, 70.8, 65.6, 59.3]},
    {name: "Gemini-2.5-Pro",    tier: "Closed frontier", base: [65.5, 58.4, 52.1, 49.7, 45.9, 36.4], cot: [71.5, 69.7, 55.9, 56.8, 56.9, 56.8]},
    {name: "GPT-5",             tier: "Closed frontier", base: [61.8, 68.5, 43.7, 58.9, 63.8, 53.4], cot: [67.9, 80.9, 44.3, 49.7, 63.3, 58.5]},
    {name: "Claude-Sonnet-4.5", tier: "Closed frontier", base: [73.3, 59.6, 46.6, 49.7, 50.5, 46.6], cot: [71.5, 67.4, 46.1, 53.0, 56.0, 48.3]},
    {name: "Claude-4",          tier: "Closed frontier", base: [72.7, 71.9, 45.0, 54.6, 50.5, 47.5], cot: [72.1, 71.9, 46.9, 51.9, 50.5, 48.3]},
    {name: "Claude-Sonnet-4.6", tier: "Closed frontier", base: [56.4, 49.4, 41.5, 43.2, 47.2, 36.4], cot: [65.5, 58.4, 47.6, 51.4, 53.7, 47.5]},
    {name: "GLM-5",             tier: "Strong open",     base: [54.5, 36.0, 41.0, 35.1, 41.3, 39.8], cot: [72.1, 64.0, 47.0, 52.4, 59.2, 45.8]},
    {name: "DeepSeek-R1",       tier: "Strong open",     base: [64.8, 60.7, 42.5, 51.4, 45.0, 39.0], cot: [65.5, 61.8, 42.4, 46.5, 46.8, 39.8]},
    {name: "Qwen3-Next-80B",    tier: "Strong open",     base: [56.4, 49.4, 40.2, 44.9, 38.5, 38.1], cot: [64.2, 52.8, 37.4, 42.7, 42.7, 37.3]},
    {name: "Mistral-Large-3",   tier: "Strong open",     base: [55.8, 43.8, 40.2, 42.7, 36.7, 40.7], cot: [64.8, 55.1, 37.8, 34.6, 45.9, 38.1]},
    {name: "Llama-4-Mav-17B",   tier: "Mid open",        base: [55.8, 42.7, 40.9, 37.8, 37.6, 33.9], cot: [58.8, 62.9, 41.0, 38.9, 44.5, 30.5]},
    {name: "Llama-4-Scout-17B", tier: "Mid open",        base: [55.2, 47.2, 38.7, 33.5, 39.9, 33.1], cot: [53.9, 49.4, 39.7, 30.3, 39.0, 32.2]},
    {name: "Llama-3.1-70B",     tier: "Mid open",        base: [53.9, 41.6, 36.1, 35.1, 33.9, 36.4], cot: [54.5, 52.8, 33.9, 36.2, 39.9, 40.7]},
    {name: "Qwen3-32B",         tier: "Mid open",        base: [60.6, 51.7, 38.9, 37.8, 41.7, 32.2], cot: [51.5, 39.3, 26.8, 31.9, 28.4, 29.7]},
    {name: "GPT-OSS-120B",      tier: "Small",           base: [58.8, 48.3, 36.2, 34.1, 36.7, 38.1], cot: [54.5, 49.4, 33.2, 33.0, 37.2, 32.2]},
    {name: "GPT-OSS-20B",       tier: "Small",           base: [49.7, 46.1, 31.6, 36.8, 38.1, 33.1], cot: [49.1, 48.3, 31.7, 34.1, 37.6, 33.1]},
    {name: "Llama-3.2-90B",     tier: "Small",           base: [50.3, 32.6, 35.8, 28.6, 33.9, 30.5], cot: [46.7, 32.6, 31.3, 25.4, 42.2, 31.4]},
    {name: "Gemma-3-27B",       tier: "Small",           base: [57.0, 40.4, 33.9, 33.5, 33.9, 29.7], cot: [47.3, 44.9, 25.9, 31.4, 35.3, 31.4]}
  ],

  // Table 14: accuracy band by setting group (mean over cells, 95% CI).
  families: [
    {name: "Gold-Scope (diagnostic)",   mean: 55.0, lo: 51.8, hi: 58.4, diagnostic: true},
    {name: "Infer-Scope (diagnostic)",  mean: 44.9, lo: 40.8, hi: 49.2, diagnostic: true},
    {name: "Chain-of-thought",          mean: 44.7, lo: 43.0, hi: 46.5},
    {name: "Full-context Baseline",     mean: 43.9, lo: 41.3, hi: 46.9, baseline: true},
    {name: "RAG + anchor notes, k=50",  mean: 42.7, lo: 42.1, hi: 43.2},
    {name: "RAG + anchor notes, k=20",  mean: 42.3, lo: 41.8, hi: 42.8},
    {name: "LLM-as-retriever",          mean: 42.1, lo: 39.1, hi: 45.4},
    {name: "Structure-aware (subtree)", mean: 41.1, lo: 39.6, hi: 42.6},
    {name: "Flat retrieval, k=50",      mean: 39.0, lo: 38.4, hi: 39.7},
    {name: "Flat retrieval, k=20",      mean: 37.2, lo: 36.6, hi: 37.9}
  ],

  // Table 17: mean lift (pp) over Baseline across the five reasoning prompts.
  reasoningLift: [
    ["GLM-5", 7.6], ["Gemini-2.5-Pro", 6.4], ["Claude-Opus-4.7", 6.0],
    ["Claude-Sonnet-4.6", 5.9], ["Llama-4-Mav-17B", 1.8], ["GPT-5", 1.7],
    ["Claude-Sonnet-4.5", 1.2], ["Mistral-Large-3", 0.5], ["GPT-OSS-120B", 0.2],
    ["Claude-4", 0.1], ["Qwen3-Next-80B", 0.0], ["Llama-3.1-70B", -0.2],
    ["GPT-OSS-20B", -0.3], ["DeepSeek-R1", -1.2], ["Llama-3.2-90B", -2.2],
    ["Llama-4-Scout-17B", -2.4], ["Gemma-3-27B", -2.9], ["Qwen3-32B", -8.7]
  ],

  // Table 18: mean evidence-node recall of comment-level retrievers.
  retrievalRecall: [
    {name: "BM25, k=20", recall: 0.201},
    {name: "E5, k=20",   recall: 0.203},
    {name: "BM25, k=50", recall: 0.308},
    {name: "E5, k=50",   recall: 0.310}
  ],

  // Table 4: Gold scope lift by model tier.
  goldScopeTiers: [
    {tier: "Closed frontier (6)", full: 51.4, gold: 62.3},
    {tier: "Strong open (4)",     full: 43.4, gold: 53.9},
    {tier: "Mid open (4)",        full: 40.3, gold: 51.2},
    {tier: "Small (4)",           full: 37.0, gold: 48.9},
    {tier: "All 18",              full: 43.9, gold: 55.0}
  ],

  // Table 21: component oracle, Claude-Opus-4.7, 510-item / 30-episode subset.
  oracle: [
    {name: "On its own (CoT)",          acc: 63.1},
    {name: "+ where to look",           acc: 66.7},   // gold scope
    {name: "+ how to judge",            acc: 81.4},   // gold per-comment labels
    {name: "+ both",                    acc: 98.6}
  ],

  // Table 22: manual audit of 50 Claude-Opus-4.7 errors under Gold-Scope.
  errorAudit: [
    {name: "Criterion use", share: 60},
    {name: "Thread structure", share: 16},
    {name: "Counting rule", share: 14},
    {name: "Surface cue", share: 10}
  ]
};
