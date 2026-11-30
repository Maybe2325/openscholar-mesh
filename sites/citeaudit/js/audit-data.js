// Curated scholarly audit cases, verified DOI reference index, and rubric metadata.
// Pure data module with zero DOM dependencies so both the main page and the cross-origin
// action bridge (bridge/bridge-actions.js) share one source of truth.

export class AuditData {
  static PARTNER_SITE_URL = "https://reprohub-mesh.pages.dev/";
  static PARTNER_NETWORK_URL = "https://reprohub-mesh.pages.dev/reprohub_network";
  static PARTNER_LABEL = "ReproHub Baseline Registry";

  static VERDICT_LABELS = {
    pass: "Pass — Verified for Archival Release",
    minor_revision: "Minor Revision — Correct Metadata or Table Formatting",
    major_discrepancy: "Major Discrepancy — Unresolved Empirical or Citation Integrity Issue",
  };

  static CATEGORIES = [
    "citation",
    "arithmetic",
    "boldface",
    "methodology",
    "baseline_mismatch",
  ];

  static SEVERITIES = ["info", "warning", "critical"];

  static AUDIT_RUBRIC = {
    meanTolerancePctPoints: 0.02,
    deltaTolerancePctPoints: 0.02,
    minRecommendedSeeds: 3,
    citationChecks: [
      "Required fields: id, title, author, year, venue/journal/booktitle, and valid DOI syntax (10.xxxx/...).",
      "Cross-check DOI existence, publication year, lead author surnames, and venue against curated reference records or live CrossRef/OpenAlex.",
    ],
    tableChecks: [
      "Verify stated macro-averages against unweighted sub-column means and weighted benchmark splits.",
      "Verify stated Δ deltas against the designated baseline row.",
      "Verify bolded cells match the true column maximum (higher-is-better) or minimum (lower-is-better).",
      "Flag ±0.00 variance reported under stochastic decoding (temperature > 0).",
    ],
    privacyGuarantee: "Fields listed in sly-fields (manuscriptPrivateDraft, confidentialReviewerNote) stay in browser memory only and are never returned by website_get_audit_state, bridge actions, or partner requests.",
  };

  /**
   * Built-in deterministic verified DOI reference catalog for instant offline & Node verification.
   * Keyed by normalized lowercase DOI.
   */
  static VERIFIED_DOI_INDEX = {
    "10.1109/cvpr.2016.90": {
      doi: "10.1109/CVPR.2016.90",
      title: "Deep Residual Learning for Image Recognition",
      leadAuthors: ["he", "zhang", "ren", "sun"],
      year: 2016,
      venue: "CVPR",
      venueAliases: ["cvpr", "ieee conference on computer vision and pattern recognition"],
      status: "verified",
    },
    "10.1109/iccv48922.2021.00986": {
      doi: "10.1109/ICCV48922.2021.00986",
      title: "Swin Transformer: Hierarchical Vision Transformer using Shifted Windows",
      leadAuthors: ["liu", "lin", "cao", "hu"],
      year: 2021,
      venue: "ICCV",
      venueAliases: ["iccv", "ieee/cvf international conference on computer vision"],
      status: "verified",
    },
    "10.48550/arxiv.2012.12877": {
      doi: "10.48550/arXiv.2012.12877",
      title: "Training data-efficient image transformers & distillation through attention",
      leadAuthors: ["touvron", "cord", "douze", "massa", "sablayrolles", "jegou"],
      year: 2021,
      venue: "ICML",
      venueAliases: ["icml", "international conference on machine learning", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.2009.03300": {
      doi: "10.48550/arXiv.2009.03300",
      title: "Measuring Massive Multitask Language Understanding",
      leadAuthors: ["hendrycks", "burns", "basart", "zou", "mazeika", "song", "steinhardt"],
      year: 2021,
      venue: "ICLR",
      venueAliases: ["iclr", "international conference on learning representations", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.2211.17192": {
      doi: "10.48550/arXiv.2211.17192",
      title: "Fast Inference from Transformers via Speculative Decoding",
      leadAuthors: ["leviathan", "kalman", "matias"],
      year: 2023,
      venue: "ICML",
      venueAliases: ["icml", "international conference on machine learning", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.1706.03762": {
      doi: "10.48550/arXiv.1706.03762",
      title: "Attention Is All You Need",
      leadAuthors: ["vaswani", "shazeer", "parmar", "uszkoreit", "jones", "gomez", "kaiser", "polosukhin"],
      year: 2017,
      venue: "NeurIPS",
      venueAliases: ["neurips", "nips", "advances in neural information processing systems", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.2210.03629": {
      doi: "10.48550/arXiv.2210.03629",
      title: "ReAct: Synergizing Reasoning and Acting in Language Models",
      leadAuthors: ["yao", "zhao", "yu", "du", "shafran", "narasimhan", "cao"],
      year: 2023,
      venue: "ICLR",
      venueAliases: ["iclr", "international conference on learning representations", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.2303.11366": {
      doi: "10.48550/arXiv.2303.11366",
      title: "Reflexion: Language Agents with Verbal Reinforcement Learning",
      leadAuthors: ["shinn", "cassano", "gopinath", "narasimhan", "yao"],
      year: 2023,
      venue: "NeurIPS",
      venueAliases: ["neurips", "advances in neural information processing systems", "arxiv"],
      status: "verified",
    },
    "10.48550/arxiv.2311.12983": {
      doi: "10.48550/arXiv.2311.12983",
      title: "GAIA: a benchmark for General AI Assistants",
      leadAuthors: ["mialon", "fourrier", "swift", "wolf", "lecun", "scialom"],
      year: 2024,
      venue: "ICLR",
      venueAliases: ["iclr", "international conference on learning representations", "arxiv"],
      status: "verified",
    },
  };

  /**
   * Known nonexistent/placeholder DOI prefixes or identifiers flagged deterministically.
   */
  static KNOWN_NONEXISTENT_DOIS = new Set([
    "10.1145/9999999.8888888",
    "10.0000/placeholder.2025.001",
  ]);

  static CASES = [
    {
      id: "case-vision-distill",
      manuscriptId: "MS-2026-CV-0418",
      title: "Adaptive Token-Pruned Distillation for Vision Backbones",
      venueTarget: "CVPR 2026 Submission Track",
      linkedBenchmarkId: "imagenet1k-resnet50-torch2",
      summary: "Vision backbone distillation manuscript reporting ImageNet-1k Top-1 accuracy and A100 latency against a ResNet-50 baseline.",
      protocol: {
        reportedSeeds: 1,
        decodingRegime: "deterministic-eval (crop=224, fp16)",
        temperature: 0.0,
        errorBarsReported: false,
        baselineNote: "Reports ResNet-50 Top-1 baseline at 75.20% (below ReproHub canonical TorchVision V1 76.13% / V2 80.86%).",
        ablationNote: "Keep-ratio r=0.65 selected on ImageNet-1k validation split; latency measured at batch=128 for Ours vs batch=32 for ResNet-50.",
      },
      bibtex: `@inproceedings{he2016deep,
  author = {He, Kaiming and Zhang, Xiangyu and Ren, Shaoqing and Sun, Jian},
  title = {Deep Residual Learning for Image Recognition},
  booktitle = {CVPR},
  year = {2016},
  doi = {10.1109/CVPR.2016.90}
}

@inproceedings{liu2021swin,
  author = {Liu, Ze and Lin, Yutong and Cao, Yue and Hu, Han},
  title = {Swin Transformer: Hierarchical Vision Transformer using Shifted Windows},
  booktitle = {ICCV},
  year = {2021},
  doi = {10.1109/ICCV48922.2021.00986}
}

@inproceedings{touvron2023deit,
  author = {Touvron, Hugo and Cord, Matthieu and Douze, Matthijs and Jegou, Herve},
  title = {Training data-efficient image transformers & distillation through attention},
  booktitle = {ICML},
  year = {2023},
  doi = {10.48550/arXiv.2012.12877}
}

@inproceedings{chen2025phantom,
  author = {Chen, Liam and Patel, Aria},
  title = {Zero-Overhead Dynamic Token Halting for Vision Transformers},
  booktitle = {NeurIPS},
  year = {2025},
  doi = {10.1145/9999999.8888888}
}`,
      table: {
        caption: "Table 1: ImageNet-1k validation Top-1 accuracy, stated gain over ResNet-50 baseline, and A100 latency.",
        baselineRowId: "resnet50-base",
        stochasticRegime: false,
        columns: [
          { key: "top1Acc", label: "Top-1 Acc (%)", direction: "higher", unit: "%" },
          { key: "deltaTop1", label: "Stated Δ (%)", direction: "delta", deltaOf: "top1Acc", unit: "%" },
          { key: "latencyMs", label: "Latency (ms)", direction: "lower", unit: "ms" },
        ],
        rows: [
          {
            rowId: "resnet50-base",
            method: "ResNet-50 (Reported Baseline)",
            isBaseline: true,
            values: { top1Acc: 75.20, deltaTop1: 0.00, latencyMs: 12.4 },
            bolded: [],
          },
          {
            rowId: "deit-small",
            method: "DeiT-Small (Distilled)",
            isBaseline: false,
            values: { top1Acc: 78.10, deltaTop1: 2.90, latencyMs: 15.6 },
            bolded: [],
          },
          {
            rowId: "atpd-ours",
            method: "ATPD-ResNet50 (Ours)",
            isBaseline: false,
            isProposed: true,
            values: { top1Acc: 79.40, deltaTop1: 4.80, latencyMs: 14.8 },
            bolded: ["top1Acc", "latencyMs"],
          },
        ],
      },
      samplePrivateVault: {
        manuscriptPrivateDraft: "CONFIDENTIAL AUTHOR DRAFT (CV-0418): Section 4.3 internal note — we have not yet finished seeds 2 and 3 on A100 before deadline; keep-ratio sweep used val accuracy directly.",
        confidentialReviewerNote: "PRIVATE AC NOTE: Hold camera-ready sign-off until authors reconcile ResNet-50 baseline gap with ReproHub registry.",
      },
    },
    {
      id: "case-llm-routing",
      manuscriptId: "MS-2026-CL-0892",
      title: "Entropy-Guided Speculative Routing for Instruction Models",
      venueTarget: "ACL 2026 Main Conference",
      linkedBenchmarkId: "mmlu-llama3-8b-5shot",
      summary: "Instruction-model speculative router reporting 4-category MMLU scores, macro-average accuracy, and sampling std under temperature=0.7.",
      protocol: {
        reportedSeeds: 3,
        decodingRegime: "stochastic sampling (temp=0.7, top_p=0.9, 3 seeds)",
        temperature: 0.7,
        errorBarsReported: true,
        baselineNote: "Reports Llama-3-8B 5-shot MMLU baseline at 65.10% (ReproHub canonical 5-shot baseline is 68.40%).",
        ablationNote: "Entropy gate tau tuned on 200 MMLU dev/val items; baseline ran with 2-shot truncated context due to VRAM cap.",
      },
      bibtex: `@inproceedings{hendrycks2021mmlu,
  author = {Hendrycks, Dan and Burns, Collin and Basart, Steven and Zou, Andy and Mazeika, Mantas and Song, Dawn and Steinhardt, Jacob},
  title = {Measuring Massive Multitask Language Understanding},
  booktitle = {ICLR},
  year = {2021},
  doi = {10.48550/arXiv.2009.03300}
}

@inproceedings{leviathan2023fast,
  author = {Leviathan, Yaniv and Kalman, Matan and Matias, Yossi},
  title = {Fast Inference from Transformers via Speculative Decoding},
  booktitle = {ICML},
  year = {2023},
  doi = {10.48550/arXiv.2211.17192}
}

@inproceedings{vaswani2019attention,
  author = {Vaswani, Ashish and Bengio, Yoshua},
  title = {Attention Is All You Need},
  booktitle = {NeurIPS},
  year = {2019},
  doi = {10.48550/arXiv.1706.03762}
}`,
      table: {
        caption: "Table 2: MMLU 5-shot category accuracy (%), stated Macro-Avg, and 3-seed std under temp=0.7 decoding.",
        baselineRowId: "llama3-8b-base",
        stochasticRegime: true,
        columns: [
          { key: "stem", label: "STEM (%)", direction: "higher", unit: "%" },
          { key: "humanities", label: "Humanities (%)", direction: "higher", unit: "%" },
          { key: "socialSci", label: "Social Sci (%)", direction: "higher", unit: "%" },
          { key: "other", label: "Other (%)", direction: "higher", unit: "%" },
          {
            key: "macroAvg",
            label: "Macro-Avg (%)",
            direction: "higher",
            meanOf: ["stem", "humanities", "socialSci", "other"],
            unit: "%",
          },
          { key: "stdDev", label: "3-Seed Std (±%)", direction: "variance", unit: "%" },
        ],
        rows: [
          {
            rowId: "llama3-8b-base",
            method: "Llama-3-8B (Reported Baseline)",
            isBaseline: true,
            values: { stem: 56.4, humanities: 69.2, socialSci: 72.0, other: 62.8, macroAvg: 65.10, stdDev: 0.42 },
            bolded: [],
          },
          {
            rowId: "cascade-router",
            method: "Confidence Cascade Router",
            isBaseline: false,
            values: { stem: 58.8, humanities: 70.4, socialSci: 74.2, other: 64.6, macroAvg: 67.00, stdDev: 0.35 },
            bolded: ["humanities", "socialSci"],
          },
          {
            rowId: "egsr-ours",
            method: "EGSR-Llama3-8B (Ours, temp=0.7)",
            isBaseline: false,
            isProposed: true,
            values: { stem: 71.2, humanities: 64.8, socialSci: 69.5, other: 66.1, macroAvg: 68.40, stdDev: 0.00 },
            bolded: ["stem", "other", "macroAvg"],
          },
        ],
      },
      samplePrivateVault: {
        manuscriptPrivateDraft: "CONFIDENTIAL REBUTTAL DRAFT (CL-0892): Check why eval_mmlu.py cached greedy logits on EGSR run — std came out 0.00 across all three seed flags.",
        confidentialReviewerNote: "PRIVATE REVIEWER 2 MEMO: Do not leak unpublished routing latency logs to external benchmark trackers.",
      },
    },
    {
      id: "case-agent-bench",
      manuscriptId: "MS-2026-AG-1104",
      title: "Self-Reflective Memory Pruning for Multi-Step Web Agents",
      venueTarget: "ICLR 2026 Agents Track",
      linkedBenchmarkId: "gaia-val-tool-agent",
      summary: "Multi-step tool-agent manuscript reporting GAIA validation accuracy across Levels 1, 2, and 3 (n=53, 86, 26) and average API cost per episode.",
      protocol: {
        reportedSeeds: 2,
        decodingRegime: "greedy (temp=0.0) with live web tool retries",
        temperature: 0.0,
        errorBarsReported: false,
        baselineNote: "Aggregates GAIA Levels 1/2/3 (54.7%, 36.1%, 15.4%) via unweighted mean (35.40%) instead of canonical 165-episode weighted accuracy (38.81%).",
        ablationNote: "Reflection pruning prompt iteratively refined on 15 GAIA validation tasks.",
      },
      bibtex: `@inproceedings{yao2023react,
  author = {Yao, Shunyu and Zhao, Jeffrey and Yu, Dian and Du, Nan and Shafran, Izhak and Narasimhan, Karthik and Cao, Yuan},
  title = {ReAct: Synergizing Reasoning and Acting in Language Models},
  booktitle = {ICLR},
  year = {2023},
  doi = {10.48550/arXiv.2210.03629}
}

@inproceedings{shinn2023reflexion,
  author = {Shinn, Noah and Cassano, Federico and Gopinath, Ashwin and Narasimhan, Karthik and Yao, Shunyu},
  title = {Reflexion: Language Agents with Verbal Reinforcement Learning},
  booktitle = {NeurIPS},
  year = {2023},
  doi = {10.48550/arXiv.2303.11366}
}

@article{mialon2024gaia,
  author = {Mialon, Gregoire and Fourrier, Cleo and Swift, Craig and Wolf, Thomas and LeCun, Yann and Scialom, Thomas},
  title = {GAIA: a benchmark for General AI Assistants},
  journal = {Nature Machine Intelligence},
  year = {2025},
  doi = {10.48550/arXiv.2311.12983}
}`,
      table: {
        caption: "Table 3: GAIA validation split solve rates by level (L1 n=53, L2 n=86, L3 n=26), stated Overall score, and API cost per task.",
        baselineRowId: "react-agent-base",
        stochasticRegime: false,
        columns: [
          { key: "level1", label: "Level 1 (n=53, %)", direction: "higher", unit: "%" },
          { key: "level2", label: "Level 2 (n=86, %)", direction: "higher", unit: "%" },
          { key: "level3", label: "Level 3 (n=26, %)", direction: "higher", unit: "%" },
          {
            key: "overallAcc",
            label: "Stated Overall (%)",
            direction: "higher",
            weightedMeanOf: [
              { key: "level1", weight: 53 },
              { key: "level2", weight: 86 },
              { key: "level3", weight: 26 },
            ],
            unit: "%",
          },
          { key: "costUsd", label: "Cost / Task ($)", direction: "lower", unit: "$" },
        ],
        rows: [
          {
            rowId: "react-agent-base",
            method: "ReAct Tool-Agent (Baseline)",
            isBaseline: true,
            values: { level1: 45.3, level2: 27.9, level3: 11.5, overallAcc: 30.90, costUsd: 0.94 },
            bolded: [],
          },
          {
            rowId: "reflexion-mem",
            method: "Reflexion Full-Buffer",
            isBaseline: false,
            values: { level1: 50.9, level2: 32.6, level3: 15.4, overallAcc: 35.77, costUsd: 1.85 },
            bolded: [],
          },
          {
            rowId: "srmp-ours",
            method: "SRMP-Agent (Ours)",
            isBaseline: false,
            isProposed: true,
            values: { level1: 54.7, level2: 36.1, level3: 15.4, overallAcc: 35.40, costUsd: 1.42 },
            bolded: ["level1", "level2", "level3", "overallAcc", "costUsd"],
          },
        ],
      },
      samplePrivateVault: {
        manuscriptPrivateDraft: "UNPUBLISHED MANUSCRIPT DRAFT (AG-1104, PRIVATE SLY_DATA): Appendix C.2 — internal browser trace logs contain proprietary prompt templates from Acme-Research-Lab; never transmit outside local vault.",
        confidentialReviewerNote: "CONFIDENTIAL ETHICS & REPRO NOTE: Verify whether 15 GAIA-val tuning tasks were excluded from final Table 3 numbers.",
      },
    },
  ];

  static caseIds() {
    return AuditData.CASES.map((item) => item.id);
  }

  static getCase(caseId) {
    const found = AuditData.CASES.find((item) => item.id === caseId);
    return found ? structuredClone(found) : null;
  }

  static publicCaseSummaries() {
    return AuditData.CASES.map((item) => ({
      id: item.id,
      manuscriptId: item.manuscriptId,
      title: item.title,
      venueTarget: item.venueTarget,
      linkedBenchmarkId: item.linkedBenchmarkId,
      summary: item.summary,
      rowCount: item.table.rows.length,
    }));
  }
}
