// Canonical ML/AI benchmark baseline recipes and claimed-score pitfall diagnostics for ReproHub.
// Pure data and deterministic comparison rules with zero DOM access, shared by the page
// workbench, site-actions.js, bridge/bridge-actions.js, and bridge/ticket-window.js.

/**
 * Curated registry of canonical machine learning benchmark baseline recipes.
 */
export class BenchmarkCatalog {
  /**
   * Default page-level metadata used as a fallback when DOM text/links are unavailable
   * (for example under Node unit tests with StubDocument).
   */
  static DEFAULT_PAGE_FACTS = Object.freeze({
    registryName: "ReproHub Baseline Registry",
    guidelinesUrl: "./guidelines.html",
    guidelinesSummary:
      "All baselines enforce canonical evaluation harnesses, fixed random-seed variance reporting, and hardware VRAM parity. Claims below legacy or prompt-broken thresholds are flagged for review.",
    submissionPolicy:
      "Verification receipts record contributor name, affiliation, and staged benchmark configurations in this browser session. ReproHub does not execute remote training jobs or rent cloud GPUs.",
    partnerName: "CiteAudit Scholarly Verifier",
    partnerUrl: "https://citeaudit-mesh.pages.dev/",
    partnerScope:
      "For manuscript bibliography checks, retracted-citation screening, and reported results-table arithmetic audits, consult CiteAudit Scholarly Verifier.",
  });

  /**
   * The 6 canonical benchmark baseline recipes.
   */
  static RECIPES = Object.freeze([
    Object.freeze({
      id: "imagenet1k-resnet50-torch2",
      title: "ImageNet-1K Top-1 Accuracy (ResNet-50)",
      domain: "Vision",
      metricName: "Top-1 Accuracy",
      unit: "%",
      higherIsBetter: true,
      canonicalScore: 80.86,
      stdDev: 0.12,
      canonicalDisplay: "80.86% ± 0.12%",
      legacyScore: 76.13,
      legacyLabel: "Legacy 90-epoch TorchVision v1 (76.13%)",
      defaultSeeds: 5,
      minVramGb: 24,
      a100GpuHoursPerSeed: 19.0,
      harness: "torchvision==0.19.0 classification/train.py --weights-recipe v2",
      recipeSummary:
        "600 epochs, Cosine LR 0.5, Mixup 0.2 + CutMix 1.0 + RandAugment, Label Smoothing 0.1, EMA, batch size 1024",
      pitfallSummary:
        "Flags papers reporting < 76.0% as an under-tuned baseline (below even the legacy 90-epoch v1 recipe at 76.13%, vs 80.86% canonical v2).",
      verifiedCount: 18,
    }),
    Object.freeze({
      id: "mmlu-llama3-8b-5shot",
      title: "MMLU 5-Shot Macro-Average (Llama-3-8B)",
      domain: "LLM",
      metricName: "5-Shot Macro-Average",
      unit: "%",
      higherIsBetter: true,
      canonicalScore: 68.4,
      stdDev: 0.0,
      canonicalDisplay: "68.40% ± 0.00%",
      legacyScore: null,
      legacyLabel: "Broken chat-template / trailing-space prompt (< 66.50%)",
      defaultSeeds: 1,
      minVramGb: 18,
      a100GpuHoursPerSeed: 1.8,
      harness: "lm-evaluation-harness==0.4.3 --tasks mmlu --num_fewshot 5",
      recipeSummary:
        "Deterministic greedy decoding (temperature=0), full-vocab log-likelihood A/B/C/D token scoring across 57 subjects macro-averaged",
      pitfallSummary:
        "Flags papers reporting < 66.5% due to broken chat-template wrapping on base checkpoints or trailing-whitespace prompt tokenization bugs.",
      verifiedCount: 24,
    }),
    Object.freeze({
      id: "gaia-val-tool-agent",
      title: "GAIA Validation Benchmark (Grounded ReAct+Browser)",
      domain: "Agentic Web",
      metricName: "Weighted Overall Exact-Match",
      unit: "%",
      higherIsBetter: true,
      canonicalScore: 38.18,
      stdDev: 0.85,
      canonicalDisplay: "38.18% ± 0.85%",
      legacyScore: 35.38,
      legacyLabel: "Unweighted L1/L2/L3 macro-average pitfall (35.38%)",
      levelBreakdown: Object.freeze({
        level1: 54.72,
        level2: 36.05,
        level3: 15.38,
      }),
      defaultSeeds: 3,
      minVramGb: 40,
      a100GpuHoursPerSeed: 3.2,
      harness: "gaia-eval-harness==1.2.0 --split validation --max-steps 15",
      recipeSummary:
        "Grounded ReAct + read-only headless browser, 3 seeds, max_steps=15, micro-averaged across 165 tasks (54.72% L1, 36.05% L2, 15.38% L3)",
      pitfallSummary:
        "Notes unweighted mean pitfall (35.38% simple average of L1/L2/L3) vs official task-weighted micro-average (38.18%), and flags scores < 35.0%.",
      verifiedCount: 11,
    }),
    Object.freeze({
      id: "glue-deberta-v3-large",
      title: "MNLI-m / GLUE Dev Accuracy (DeBERTa-v3-Large)",
      domain: "NLP",
      metricName: "MNLI-m Dev Accuracy",
      unit: "%",
      higherIsBetter: true,
      canonicalScore: 91.8,
      stdDev: 0.15,
      canonicalDisplay: "91.80% ± 0.15%",
      legacyScore: null,
      legacyLabel: "No-warmup / high-LR fine-tuning (< 90.80%)",
      defaultSeeds: 5,
      minVramGb: 16,
      a100GpuHoursPerSeed: 4.5,
      harness: "transformers==4.44.2 run_glue.py --task_name mnli --fp16",
      recipeSummary:
        "5 seeds, AdamW lr=1.5e-5, linear warmup 10%, batch size 32, max_seq_length 256, 3 epochs with gradient clipping 1.0",
      pitfallSummary:
        "Flags papers reporting < 90.8% on MNLI-m due to missing 10% linear warmup or unstable learning rates (> 3e-5) on disentangled attention.",
      verifiedCount: 15,
    }),
    Object.freeze({
      id: "swebench-verified-minimal",
      title: "SWE-bench Verified Pass@1 (Minimal Bash+Edit)",
      domain: "Software Eng",
      metricName: "Resolved Pass@1",
      unit: "%",
      higherIsBetter: true,
      canonicalScore: 42.6,
      stdDev: 0.8,
      canonicalDisplay: "42.60% ± 0.80%",
      legacyScore: null,
      legacyLabel: "Truncated turn/timeout scaffold (< 39.00%)",
      defaultSeeds: 3,
      minVramGb: 48,
      a100GpuHoursPerSeed: 6.0,
      harness: "swebench==2.1.0 minimal-agent --max_turns 30 --timeout 1800",
      recipeSummary:
        "3 seeds, minimal bash + str_replace_editor scaffold, max_turns=30, isolated Docker container timeout 1800s across 500 verified issues",
      pitfallSummary:
        "Flags papers reporting < 39.0% when baseline scaffolds truncate max_turns below 30 or set Docker test timeouts below 1800s.",
      verifiedCount: 9,
    }),
    Object.freeze({
      id: "etth1-patchtst-96",
      title: "ETTh1 Horizon-96 Forecasting MSE (PatchTST)",
      domain: "Time Series",
      metricName: "Test MSE (lower is better)",
      unit: "MSE",
      higherIsBetter: false,
      canonicalScore: 0.37,
      stdDev: 0.003,
      canonicalDisplay: "0.370 ± 0.003 MSE",
      legacyScore: 0.413,
      legacyLabel: "Short lookback=96 unfair comparison (~0.413 MSE)",
      defaultSeeds: 5,
      minVramGb: 8,
      a100GpuHoursPerSeed: 0.4,
      harness: "patchtst-official==1.0 --data ETTh1 --seq_len 336 --pred_len 96",
      recipeSummary:
        "5 seeds, lower-is-better MSE, lookback 336, patch length 16, stride 8, instance normalization (RevIN), cosine annealing",
      pitfallSummary:
        "Flags papers reporting >= 0.395 MSE due to crippling PatchTST with lookback=96 (~0.413 MSE) instead of its canonical lookback=336 window.",
      verifiedCount: 14,
    }),
  ]);

  /**
   * List all canonical benchmark IDs in registry order.
   *
   * :return: Array of benchmark ID strings.
   */
  static ids() {
    return BenchmarkCatalog.RECIPES.map((recipe) => recipe.id);
  }

  /**
   * List all distinct benchmark domains in registry order.
   *
   * :return: Array of domain names.
   */
  static domains() {
    const seen = new Set();
    const list = [];
    for (const recipe of BenchmarkCatalog.RECIPES) {
      if (!seen.has(recipe.domain)) {
        seen.add(recipe.domain);
        list.push(recipe.domain);
      }
    }
    return list;
  }

  /**
   * Look up one benchmark recipe by ID.
   *
   * :param benchmarkId: The benchmark identifier.
   * :return: A plain copy of the benchmark recipe, or null if not found.
   */
  static byId(benchmarkId) {
    const found = BenchmarkCatalog.RECIPES.find((item) => item.id === benchmarkId);
    return found ? BenchmarkCatalog.cloneRecipe(found) : null;
  }

  /**
   * Return plain JSON copies of all 6 canonical benchmark recipes.
   *
   * :return: Array of plain benchmark objects.
   */
  static listAll() {
    return BenchmarkCatalog.RECIPES.map(BenchmarkCatalog.cloneRecipe);
  }

  /**
   * Deep-copy a recipe as plain JSON data.
   *
   * :param recipe: Frozen recipe entry.
   * :return: Mutable plain object copy.
   */
  static cloneRecipe(recipe) {
    const copy = { ...recipe };
    if (recipe.levelBreakdown) {
      copy.levelBreakdown = { ...recipe.levelBreakdown };
    }
    return copy;
  }

  /**
   * Format a numeric score with the benchmark's precision and unit.
   *
   * :param recipe: Benchmark recipe.
   * :param value: Numeric score.
   * :return: Formatted string such as "75.20%" or "0.413 MSE".
   */
  static formatScore(recipe, value) {
    if (recipe.unit === "%") {
      return `${Number(value).toFixed(2)}%`;
    }
    return `${Number(value).toFixed(3)} ${recipe.unit}`;
  }

  /**
   * Compare a paper's claimed baseline score against the canonical benchmark recipe and
   * detect known methodology or reporting pitfalls.
   *
   * :param recipe: Benchmark recipe object.
   * :param claimedScore: Numeric score reported by a paper.
   * :return: Plain comparison summary with exact gap, status, flagPitfall, and diagnostic.
   */
  static compareClaimedScore(recipe, claimedScore) {
    const numeric = Number(claimedScore);
    const precision = recipe.unit === "%" ? 100 : 1000;
    const signedDelta = Math.round((numeric - recipe.canonicalScore) * precision) / precision;
    const absoluteGap = Math.round(Math.abs(numeric - recipe.canonicalScore) * precision) / precision;
    const claimedFormatted = BenchmarkCatalog.formatScore(recipe, numeric);
    const canonicalFormatted = BenchmarkCatalog.formatScore(recipe, recipe.canonicalScore);

    let status = "within_canonical_band";
    let flagPitfall = false;
    let diagnostic = `Claimed ${claimedFormatted} is consistent with the canonical ${recipe.id} baseline (${canonicalFormatted}).`;

    if (recipe.id === "imagenet1k-resnet50-torch2") {
      if (numeric < 76.0) {
        status = "flagged_undertuned_baseline";
        flagPitfall = true;
        diagnostic = `Under-tuned baseline flagged: claimed ${claimedFormatted} is below 76.00% (even below legacy 90-epoch TorchVision v1 at 76.13%, and ${absoluteGap.toFixed(2)} points below canonical 600-epoch TorchVision v2 at 80.86%).`;
      } else if (numeric < 79.5) {
        status = "flagged_legacy_schedule";
        flagPitfall = true;
        diagnostic = `Legacy v1 schedule detected: claimed ${claimedFormatted} aligns with 90-epoch v1 training (76.13%) rather than canonical 600-epoch TorchVision v2 (80.86%, gap ${signedDelta.toFixed(2)}%).`;
      } else if (absoluteGap > 0.36) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 1.0;
        diagnostic = `Score deviates by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(2)}% from canonical TorchVision v2 (80.86% ± 0.12%). Verify crop size (224 vs 176->224) and EMA settings.`;
      }
    } else if (recipe.id === "mmlu-llama3-8b-5shot") {
      if (numeric < 66.5) {
        status = "flagged_prompt_formatting_bug";
        flagPitfall = true;
        diagnostic = `Broken prompt formatting flagged: claimed ${claimedFormatted} (< 66.50%) matches known chat-template wrapping on base models or trailing-whitespace tokenization bugs vs canonical lm-evaluation-harness v0.4.3 (68.40%, gap ${signedDelta.toFixed(2)}%).`;
      } else if (absoluteGap > 0.35) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 1.0;
        diagnostic = `Score differs by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(2)}% from deterministic greedy lm-evaluation-harness v0.4.3 (68.40%). Check 57-subject macro-averaging vs micro-averaging.`;
      }
    } else if (recipe.id === "gaia-val-tool-agent") {
      if (Math.abs(numeric - 35.38) <= 0.65) {
        status = "flagged_unweighted_mean_pitfall";
        flagPitfall = true;
        diagnostic = `Unweighted-mean aggregation pitfall flagged: claimed ${claimedFormatted} matches the unweighted mean of L1/L2/L3 (35.38%) instead of the official task-weighted micro-average across 165 validation tasks (38.18%; L1 54.72%, L2 36.05%, L3 15.38%).`;
      } else if (numeric < 35.0) {
        status = "flagged_undertuned_baseline";
        flagPitfall = true;
        diagnostic = `Under-configured agent harness flagged: claimed ${claimedFormatted} is ${absoluteGap.toFixed(2)} points below canonical ReAct+Browser (38.18%). Verify max_steps=15 and official GAIA string normalization.`;
      } else if (absoluteGap > 1.2) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 2.0;
        diagnostic = `Score differs by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(2)}% from canonical grounded ReAct+Browser (38.18% ± 0.85%).`;
      }
    } else if (recipe.id === "glue-deberta-v3-large") {
      if (numeric < 90.8) {
        status = "flagged_undertuned_baseline";
        flagPitfall = true;
        diagnostic = `Under-tuned fine-tuning flagged: claimed ${claimedFormatted} (< 90.80%) indicates missing 10% linear warmup or unstable learning rate vs canonical AdamW lr=1.5e-5 recipe (91.80%).`;
      } else if (absoluteGap > 0.4) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 0.8;
        diagnostic = `Score differs by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(2)}% from canonical MNLI-m dev accuracy (91.80% ± 0.15%).`;
      }
    } else if (recipe.id === "swebench-verified-minimal") {
      if (numeric < 39.0) {
        status = "flagged_truncated_scaffold";
        flagPitfall = true;
        diagnostic = `Truncated evaluation scaffold flagged: claimed ${claimedFormatted} (< 39.00%) reflects premature max_turns < 30 or container timeout < 1800s vs canonical minimal scaffold (42.60%).`;
      } else if (absoluteGap > 1.6) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 2.5;
        diagnostic = `Score differs by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(2)}% from canonical SWE-bench Verified Pass@1 (42.60% ± 0.80%).`;
      }
    } else if (recipe.id === "etth1-patchtst-96") {
      if (numeric >= 0.395) {
        status = "flagged_lookback_pitfall";
        flagPitfall = true;
        diagnostic = `Unfair lookback=96 pitfall flagged: claimed ${claimedFormatted} (>= 0.395 MSE, worse than canonical 0.370 MSE) matches PatchTST restricted to lookback=96 (~0.413 MSE) instead of canonical lookback=336.`;
      } else if (absoluteGap > 0.008) {
        status = "deviation_noted";
        flagPitfall = absoluteGap > 0.015;
        diagnostic = `MSE differs by ${signedDelta > 0 ? "+" : ""}${signedDelta.toFixed(3)} from canonical lookback=336 PatchTST (0.370 ± 0.003 MSE; lower is better).`;
      }
    }

    return {
      benchmarkId: recipe.id,
      claimedScore: numeric,
      claimedFormatted,
      canonicalScore: recipe.canonicalScore,
      canonicalFormatted,
      signedDelta,
      absoluteGap,
      unit: recipe.unit,
      higherIsBetter: recipe.higherIsBetter,
      status,
      flagPitfall,
      diagnostic,
    };
  }

  /**
   * Filter canonical baselines by optional domain, maxVramGb, benchmarkId, and optional
   * claimedScore comparison.
   *
   * :param filters: Optional filter criteria.
   * :return: Plain JSON result with ok: true and matched benchmarks, or ok: false refusal.
   */
  static searchBaselines(filters = {}) {
    const args = filters || {};
    const validDomains = BenchmarkCatalog.domains();
    const validIds = BenchmarkCatalog.ids();

    if (args.domain !== undefined && args.domain !== "") {
      if (!validDomains.includes(args.domain)) {
        return {
          ok: false,
          field: "domain",
          reason: `Unknown benchmark domain "${args.domain}". Choose one of: ${validDomains.join(", ")}.`,
        };
      }
    }

    if (args.benchmarkId !== undefined && args.benchmarkId !== "") {
      if (!validIds.includes(args.benchmarkId)) {
        return {
          ok: false,
          field: "benchmarkId",
          reason: `Unknown benchmark ID "${args.benchmarkId}". Choose one of: ${validIds.join(", ")}.`,
        };
      }
    }

    let maxVramGb = null;
    if (args.maxVramGb !== undefined && args.maxVramGb !== null && args.maxVramGb !== "") {
      const parsedVram = Number(args.maxVramGb);
      if (!Number.isFinite(parsedVram) || parsedVram < 1 || parsedVram > 1024) {
        return {
          ok: false,
          field: "maxVramGb",
          reason: "Maximum VRAM filter must be a number between 1 and 1024 GB.",
        };
      }
      maxVramGb = parsedVram;
    }

    let claimedScore = null;
    if (args.claimedScore !== undefined && args.claimedScore !== null && args.claimedScore !== "") {
      const parsedScore = Number(args.claimedScore);
      if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 1000) {
        return {
          ok: false,
          field: "claimedScore",
          reason: "Claimed baseline score must be a number between 0 and 1000.",
        };
      }
      claimedScore = parsedScore;
    }

    const matches = [];
    for (const raw of BenchmarkCatalog.RECIPES) {
      if (args.domain && raw.domain !== args.domain) {
        continue;
      }
      if (args.benchmarkId && raw.id !== args.benchmarkId) {
        continue;
      }
      if (maxVramGb !== null && raw.minVramGb > maxVramGb) {
        continue;
      }
      const item = BenchmarkCatalog.cloneRecipe(raw);
      if (claimedScore !== null) {
        item.comparison = BenchmarkCatalog.compareClaimedScore(raw, claimedScore);
      }
      matches.push(item);
    }

    return {
      ok: true,
      appliedFilters: {
        domain: args.domain || null,
        benchmarkId: args.benchmarkId || null,
        maxVramGb,
        claimedScore,
      },
      matchCount: matches.length,
      benchmarks: matches,
    };
  }
}
