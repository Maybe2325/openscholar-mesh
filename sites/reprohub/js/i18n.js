// Bilingual (English default "en" + Simplified Chinese "zh-CN") UI dictionary and
// DOM translation controller for ReproHub Baseline Registry.
//
// Guarded safely for both real browsers and Node 22 unit tests using StubDocument.

export const STORAGE_KEY = "openscholar_lang";
export const SUPPORTED_LANGUAGES = Object.freeze(["en", "zh-CN"]);

/**
 * Complete English ("en") and Simplified Chinese ("zh-CN") UI copy dictionary.
 */
export const DICTIONARY = Object.freeze({
  en: Object.freeze({
    "meta.indexTitle":
      "ReproHub Baseline Registry — Canonical ML Benchmarks & Compute Workbench",
    "meta.guidelinesTitle":
      "Reproducibility & Baseline Protocol — ReproHub Baseline Registry",

    "nav.brandSubtitle": "Baseline & Compute Registry",
    "nav.primaryAria": "Primary",
    "nav.baselines": "Baselines",
    "nav.estimator": "Compute Estimator",
    "nav.workspace": "Reproduction Plan",
    "nav.guidelines": "Guidelines",
    "nav.assistant": "Assistant",
    "nav.partner": "CiteAudit Scholarly Verifier ↗",
    "nav.langToggleLabel": "EN | 简体中文",
    "nav.langToggleAria": "Switch language to Simplified Chinese (切换为简体中文)",

    "hero.heading": "Canonical ML Benchmark Baselines & Compute Registry",
    "hero.lead":
      "Empirical machine learning claims depend on reference-grade baselines. ReproHub maintains curated evaluation harnesses, multi-seed variance bands, hardware VRAM floors, and cloud GPU cost models so authors and reviewers can spot under-tuned schedules, prompt-formatting bugs, and aggregation pitfalls immediately—with no API key required.",
    "hero.metricsAria": "Registry coverage summary",
    "hero.metric1Val": "6 Recipes",
    "hero.metric1Label": "Vision, LLM, Agentic Web, NLP, SWE, Time Series",
    "hero.metric2Val": "8 – 48 GB",
    "hero.metric2Label": "Minimum Single-Node GPU VRAM Floors",
    "hero.metric3Val": "3 GPU Tiers",
    "hero.metric3Label": "A100 80 GB · H100 80 GB · RTX 4090 24 GB",
    "hero.metric4Val": "1 – 20 Seeds",
    "hero.metric4Label": "Deterministic Multi-Seed Cost Sizing",
    "hero.guidelinesSummary":
      "All baselines enforce canonical evaluation harnesses, fixed random-seed variance reporting, and hardware VRAM parity. Claims below legacy or prompt-broken thresholds are flagged for review.",
    "hero.submissionPolicy":
      "Verification receipts record contributor name, affiliation, and staged benchmark configurations in this browser session. ReproHub does not execute remote training jobs or rent cloud GPUs; for bibliography and results-table audits, visit CiteAudit Scholarly Verifier.",

    "catalog.heading": "Canonical Baseline Explorer & Claimed Score Auditor",
    "catalog.subtitle":
      "Filter recipes by domain or available GPU VRAM, or enter a manuscript's claimed baseline score to compute the exact gap and pitfall diagnostic.",
    "catalog.resultsCount": "Showing {shown} of {total} canonical baseline recipes",
    "catalog.labelDomain": "Benchmark Domain",
    "catalog.labelMaxVram": "Max GPU VRAM (GB)",
    "catalog.placeholderMaxVram": "e.g. 24",
    "catalog.labelBenchmark": "Specific Recipe (for Score Audit)",
    "catalog.labelClaimedScore": "Claimed Paper Score",
    "catalog.placeholderClaimedScore": "e.g. 75.2",
    "catalog.applyBtn": "Filter & Audit Score",
    "catalog.resetBtn": "Reset Catalog View",
    "catalog.tipPrefix": "Tip: Try auditing ",
    "catalog.tipMid1": " on ImageNet-1K, ",
    "catalog.tipMid2": " on MMLU, or ",
    "catalog.tipSuffix": " on GAIA.",
    "catalog.tableAria": "Canonical ML benchmark baseline matrix",
    "catalog.thBenchmark": "Benchmark & Recipe ID",
    "catalog.thDomain": "Domain",
    "catalog.thScore": "Canonical Score",
    "catalog.thProtocol": "Reference Harness & Pitfall Threshold",
    "catalog.thHardware": "Hardware & Compute",
    "catalog.thPlan": "Plan",
    "catalog.allDomains": "All Domains (6)",
    "catalog.allBenchmarks": "All Canonical Benchmarks",
    "catalog.stageCanonicalBtn": "Stage Canonical",
    "catalog.minVramSpec": "{vram} GB min VRAM",
    "catalog.hoursSpecOne": "{hours} A100 hrs/seed · 1 seed",
    "catalog.hoursSpecMany": "{hours} A100 hrs/seed · {seeds} seeds",
    "catalog.claimedBadge": "Claimed {claimed} ({delta} {unit})",
    "catalog.auditFlagged": "Pitfall / Baseline Gap Flagged",
    "catalog.auditOk": "Within Canonical Range",

    "estimator.heading": "Deterministic Multi-Seed Compute & Cost Estimator",
    "estimator.subtitle":
      "Size wall-clock GPU-hours, verify single-GPU VRAM fit against OOM limits, and stage multi-seed runs into your Reproduction Plan.",
    "estimator.labelBenchmark": "Canonical Benchmark Recipe",
    "estimator.labelSeeds": "Random Seeds (1–20)",
    "estimator.labelGpuTier": "Cloud GPU Hardware Tier",
    "estimator.calculateBtn": "Calculate Compute Quote",
    "estimator.stageBtn": "Stage Configuration in Plan",
    "estimator.optionRecipe": "{title} ({vram} GB min VRAM · {hours} A100 hrs/seed)",
    "estimator.oomTitle": "VRAM Insufficiency (OOM Refused)",
    "estimator.invalidTitle": "Invalid Compute Request",
    "estimator.quoteTitleOne": "{title} · 1 seed",
    "estimator.quoteTitleMany": "{title} · {seeds} seeds",
    "estimator.fitsVramBadge": "Fits VRAM ({minVram} GB req ≤ {tierVram} GB {gpuLabel})",
    "estimator.dtTier": "GPU Hardware Tier",
    "estimator.dtWallHours": "Wall-Clock / Tier GPU-Hours",
    "estimator.ddWallHours": "{hours} hrs",
    "estimator.dtA100Hours": "A100-Equivalent Compute",
    "estimator.ddA100Hours": "{hours} A100 GPU-hrs",
    "estimator.dtCost": "Estimated Cloud Cost",

    "workspace.heading": "Reproduction Plan Workspace & Verification Receipt",
    "workspace.subtitle":
      "Assemble multi-seed benchmark runs, track versioned compute totals, and record an immutable session verification receipt.",
    "workspace.activePlanHeading": "Active Reproduction Plan",
    "workspace.planVersion": "Plan v{version}",
    "workspace.itemCountOne": "1 configuration",
    "workspace.itemCountMany": "{count} configurations",
    "workspace.totalHours": "{hours} GPU-hrs",
    "workspace.emptyNote":
      "No benchmark configurations staged yet. Use “Stage Canonical” in the table above or “Stage Configuration in Plan” in the Compute Estimator.",
    "workspace.planTableAria": "Staged reproduction plan",
    "workspace.thBenchmark": "Benchmark",
    "workspace.thSeeds": "Seeds",
    "workspace.thTier": "GPU Tier",
    "workspace.thHours": "GPU-Hours",
    "workspace.thCost": "Est. Cost",
    "workspace.thAction": "Action",
    "workspace.removeBtn": "Remove",
    "workspace.rowHours": "{hours} hrs",
    "workspace.receiptFormHeading": "Record Verification Receipt",
    "workspace.labelContributor": "Contributor Full Name",
    "workspace.placeholderContributor": "e.g. Dr. Elena Rostova",
    "workspace.labelAffiliation": "Lab or Institution Affiliation",
    "workspace.placeholderAffiliation": "e.g. Open Reproducibility Lab",
    "workspace.labelObservedScore": "Primary Observed Score (optional)",
    "workspace.placeholderObservedScore": "e.g. 80.84",
    "workspace.labelNotes": "Environment & Seed Notes (optional)",
    "workspace.placeholderNotes": "PyTorch 2.4 / CUDA 12.4 commit or container digest",
    "workspace.submitBtn": "Record Verification Receipt",
    "workspace.receiptsHeading": "Your Recorded Verification Receipts (Current Session)",
    "workspace.receiptsEmpty":
      "No verification receipts recorded in this browser session yet.",
    "workspace.receiptBannerTitle": "Recorded {code} ({date})",
    "workspace.receiptBannerBodyOne":
      "{name} ({affiliation}) — 1 benchmark configuration, {hours} GPU-hrs, {cost}.",
    "workspace.receiptBannerBodyMany":
      "{name} ({affiliation}) — {count} benchmark configurations, {hours} GPU-hrs, {cost}.",
    "workspace.receiptCardHeading": "{code} — Plan v{version}",
    "workspace.receiptMetaContributor": "Contributor: {name} ({affiliation})",
    "workspace.receiptMetaRecorded": "Recorded: {date}",
    "workspace.receiptMetaCompute": "Total Compute: {hours} GPU-hrs ({cost})",
    "workspace.receiptMetaObserved": "Observed Score: {score}",
    "workspace.receiptMetaNotes": "Notes: {notes}",

    "assistant.heading": "Ask ReproHub Baseline Registry",
    "assistant.intro":
      "Inspect canonical benchmark recipes, compare claimed baseline scores, estimate multi-seed GPU compute costs, stage your Reproduction Plan, record a verification receipt, or consult CiteAudit Scholarly Verifier on reported citation and table checks.",
    "assistant.privacyNote":
      "Your messages and the page data the assistant reads go to the LLM provider you choose in the settings below. You confirm anything that cannot be undone before it happens.",
    "assistant.statusConnecting":
      "Connecting the assistant… If this message stays, the assistant could not load. You can still use the baseline workbench directly.",
    "assistant.statusNeedsKey":
      "Assistant needs your AI provider key. Add it in AI model settings below.",
    "assistant.statusConnected": "Assistant connected to this page.",
    "assistant.statusError":
      "The assistant could not load. You can still use the baseline workbench directly.",
    "assistant.greeting":
      "I can look up canonical ML benchmark baselines, audit claimed paper scores for methodology pitfalls, estimate multi-seed GPU compute costs, manage your Reproduction Plan, record a verification receipt, or ask CiteAudit Scholarly Verifier about manuscript citation and table checks.",
    "assistant.dialogTitle": "Record this reproduction verification receipt?",
    "assistant.dialogSentence":
      "We will record an immutable session verification receipt for the staged Reproduction Plan below and clear the active staging table.",
    "assistant.dialogConfirm": "Record verification receipt",
    "assistant.dialogDecline": "Keep plan unsubmitted",
    "assistant.dialogTechnical": "Technical details",
    "assistant.detailContributor": "Contributor",
    "assistant.detailAffiliation": "Affiliation",
    "assistant.detailPlanVersion": "Plan Version",
    "assistant.detailStaged": "Staged Benchmarks",
    "assistant.detailCompute": "Total Compute",
    "assistant.detailCost": "Estimated Cloud Cost",
    "assistant.detailObserved": "Observed Score",
    "assistant.detailNotes": "Notes",

    "footer.brandLine":
      "ReproHub Baseline Registry · OpenScholar Mesh (Worldwide Agentic Web MVP Profile 0.3)",
    "footer.linkedPeerPrefix": "Linked Peer: ",
    "footer.partnerLink": "CiteAudit Scholarly Verifier",
    "footer.guidelinesLink": "Reproducibility Guidelines",
    "footer.returnWorkbench": "← Return to ReproHub Baseline Workbench",
    "footer.openAssistant": "Open ReproHub Assistant",

    "guidelines.heading": "Reproducibility & Canonical Baseline Reporting Protocol",
    "guidelines.leadPrefix":
      "ReproHub standardizes how machine learning baselines are cited, reproduced, and audited across Vision, Large Language Models, Agentic Web harnesses, NLP, Software Engineering, and Time-Series forecasting. Use our ",
    "guidelines.leadWorkbenchLink": "interactive workbench",
    "guidelines.leadMid": " or ",
    "guidelines.leadAssistantLink": "embedded assistant",
    "guidelines.leadSuffix": " to audit claims before submission.",
    "guidelines.c1Heading": "1. Training Schedule & Prompt Parity",
    "guidelines.c1Intro":
      "Comparing a modern regularization schedule against a legacy baseline inflates apparent algorithmic gains. ReproHub flags known under-tuned baselines automatically:",
    "guidelines.c1Item1Label": "ImageNet-1K ResNet-50 (",
    "guidelines.c1Item1Mid1": "): Canonical 600-epoch TorchVision v2 reaches ",
    "guidelines.c1Item1Mid2": ". Papers citing ",
    "guidelines.c1Item1Mid3": " fall below even the legacy 90-epoch v1 schedule (",
    "guidelines.c1Item1End": ").",
    "guidelines.c1Item2Label": "MMLU 5-Shot Llama-3-8B (",
    "guidelines.c1Item2Mid1": "): Canonical ",
    "guidelines.c1Item2Mid2": " scores ",
    "guidelines.c1Item2Mid3": " with deterministic greedy log-likelihood. Scores ",
    "guidelines.c1Item2End":
      " indicate chat-template wrapping on base weights or trailing-whitespace tokenization bugs.",
    "guidelines.c2Heading": "2. Aggregation & Context-Window Integrity",
    "guidelines.c2Intro":
      "Evaluation scripts must preserve official task weighting and input lookback horizons:",
    "guidelines.c2Item1Label": "GAIA Validation (",
    "guidelines.c2Item1Mid1":
      "): Official scoring computes a task-weighted micro-average across all 165 tasks (",
    "guidelines.c2Item1Mid2": " overall across ",
    "guidelines.c2Item1Mid3": " L1, ",
    "guidelines.c2Item1Mid4": " L2, ",
    "guidelines.c2Item1Mid5":
      " L3). Reporting the unweighted mean of the three level percentages yields ",
    "guidelines.c2Item1Mid6": "—a ",
    "guidelines.c2Item1End": "-point reporting error.",
    "guidelines.c2Item2Label": "ETTh1 PatchTST Horizon-96 (",
    "guidelines.c2Item2Mid1": "): Lower MSE is better (",
    "guidelines.c2Item2Mid2": " at canonical ",
    "guidelines.c2Item2Mid3": "). Restricting PatchTST to ",
    "guidelines.c2Item2Mid4": " degrades MSE to ",
    "guidelines.c2Item2End": " and is flagged as an unfair comparison.",
    "guidelines.c3Heading": "3. Multi-Seed Variance & GPU VRAM Sizing",
    "guidelines.c3IntroPrefix":
      "Every recipe specifies a minimum single-GPU VRAM floor (",
    "guidelines.c3IntroSuffix": ") and A100-equivalent GPU-hours per seed:",
    "guidelines.c3Item1Prefix": "Configurations where hardware VRAM is below ",
    "guidelines.c3Item1Mid1": " (such as running 40 GB ",
    "guidelines.c3Item1Mid2": " or 48 GB ",
    "guidelines.c3Item1End":
      " on a 24 GB RTX 4090) are refused deterministically as out-of-memory (OOM).",
    "guidelines.c3Item2Prefix": "Cloud cost estimates use transparent reference rates: ",
    "guidelines.c3Item2Mid1": " (A100 80 GB, 1.0×), ",
    "guidelines.c3Item2Mid2": " (H100 80 GB, 2.0× speedup), and ",
    "guidelines.c3Item2End": " (RTX 4090 24 GB, 0.8× throughput).",
    "guidelines.c4Heading": "4. Cross-Origin Peer Verification & Privacy",
    "guidelines.c4IntroPrefix": "ReproHub interoperates with ",
    "guidelines.c4IntroPartner": "CiteAudit Scholarly Verifier",
    "guidelines.c4IntroSuffix": " under the Worldwide Agentic Web MVP Profile 0.3:",
    "guidelines.c4Item1Lead": "Consent-First Federation:",
    "guidelines.c4Item1Body":
      " Partner requests require explicit visitor approval on a consent card, run on the visitor's own BYOK model/key, and never transmit chat history or personal identifiers.",
    "guidelines.c4Item2Lead": "Windowed Discrepancy Filing:",
    "guidelines.c4Item2Prefix": " When CiteAudit invokes ",
    "guidelines.c4Item2Suffix":
      ", ReproHub opens its own origin window so reporter names and emails stay on ReproHub and never return to the calling site.",
    "guidelines.c4Item3Lead": "Scope Limits:",
    "guidelines.c4Item3Body":
      " ReproHub does not rent live GPUs, execute remote containers, or store third-party contributor PII in public tool outputs.",

    "ticket.siteName": "ReproHub Baseline Registry",
    "ticket.windowTitle": "ReproHub Baseline Registry — Discrepancy Ticket",
    "ticket.headerTag": "Verified Baseline Discrepancy Filing",
    "ticket.introHeading": "File a Canonical Baseline Discrepancy Ticket",
    "ticket.introBody":
      "The assistant on {caller} requested this baseline discrepancy report. Enter your contact details directly on ReproHub below. When you submit, {caller} receives only the ticket reference code and score comparison—never your name or email.",
    "ticket.summaryAria": "Discrepancy details under review",
    "ticket.lineBenchmark": "Benchmark: {title} ({id})",
    "ticket.lineCanonical": "Canonical Baseline: {canonical} ({harness})",
    "ticket.lineClaimed": "Claimed Manuscript Score: {claimed} (Delta: {delta} {unit})",
    "ticket.lineDiagnostic": "Registry Diagnostic: {diagnostic}",
    "ticket.lineIssue": "Reported Issue: {issue}",
    "ticket.legend": "Reporter verification contact (stays on ReproHub)",
    "ticket.labelName": "Your Full Name",
    "ticket.placeholderName": "e.g. Dr. Maya Lin",
    "ticket.labelEmail": "Institutional or Contact Email",
    "ticket.placeholderEmail": "e.g. mlin@university.edu",
    "ticket.confirmBtn": "Submit discrepancy ticket",
    "ticket.cancelBtn": "Close without filing",
    "ticket.confirmedHeading": "Discrepancy Ticket Recorded ({code})",
    "ticket.confirmedLine1":
      "Logged for {id}: claimed {claimed} vs canonical {canonical} (gap {gap}).",
    "ticket.confirmedLine2":
      "This window can now close. The chat on {caller} receives only {code} and the benchmark comparison.",
    "ticket.cancelledHeading": "Closed Without Filing",
    "ticket.cancelledBody": "No discrepancy ticket was filed. Returning to {caller}.",
  }),

  "zh-CN": Object.freeze({
    "meta.indexTitle":
      "ReproHub 基准超参与算力注册库 — 权威机器学习基准与复现算力工作台",
    "meta.guidelinesTitle":
      "复现规范与权威基准报告协议 — ReproHub 基准超参与算力注册库",

    "nav.brandSubtitle": "基准超参与算力注册库",
    "nav.primaryAria": "主导航",
    "nav.baselines": "权威基准",
    "nav.estimator": "算力估算",
    "nav.workspace": "复现工作台",
    "nav.guidelines": "复现规范",
    "nav.assistant": "智能体助手",
    "nav.partner": "CiteAudit 论文核查台 ↗",
    "nav.langToggleLabel": "EN | 简体中文",
    "nav.langToggleAria": "切换为英文 (Switch language to English)",

    "hero.heading": "权威机器学习基准超参与算力注册库",
    "hero.lead":
      "可靠的机器学习实证结论离不开参考级权威基准。ReproHub 维护经过核验的评测框架、多随机种子方差区间、单卡最低显存门槛与云端 GPU 成本模型，帮助作者与审稿人无需任何 API 密钥即可快速识别欠调优训练周期、提示词格式缺陷与指标聚合陷阱。",
    "hero.metricsAria": "注册库覆盖范围概览",
    "hero.metric1Val": "6 组权威配方",
    "hero.metric1Label": "视觉、大模型、智能体网页、NLP、软件工程、时序预测",
    "hero.metric2Val": "8 - 48 GB 最低单卡显存",
    "hero.metric2Label": "单节点最低 GPU 显存配置门槛",
    "hero.metric3Val": "3 档 GPU 算力规格",
    "hero.metric3Label": "A100 80 GB · H100 80 GB · RTX 4090 24 GB",
    "hero.metric4Val": "1 - 20 随机种子成本核算",
    "hero.metric4Label": "确定性多随机种子算力与云成本测算",
    "hero.guidelinesSummary":
      "所有基准均强制执行权威评测框架、固定随机种子方差报告与硬件显存对齐标准；凡低于旧版训练周期或错误提示词阈值的论文声称得分均会被自动标记复核。",
    "hero.submissionPolicy":
      "复现验证回执仅在当前浏览器会话中记录贡献者姓名、所属机构与已暂存的基准配置。ReproHub 不执行远程训练任务或出租云端 GPU；如需参考文献与实验结果表核查，请访问 CiteAudit 论文核查台。",

    "catalog.heading": "权威基准检索与论文声称得分核查台",
    "catalog.subtitle":
      "按基准领域或可用 GPU 显存筛选配方，或输入论文声称的基线得分以精确计算分差并输出方法学陷阱诊断。",
    "catalog.resultsCount": "当前显示 {shown} / {total} 组权威基准配方",
    "catalog.labelDomain": "基准领域",
    "catalog.labelMaxVram": "最大可用显存 (GB)",
    "catalog.placeholderMaxVram": "例如 24",
    "catalog.labelBenchmark": "指定基准配方",
    "catalog.labelClaimedScore": "论文声称得分",
    "catalog.placeholderClaimedScore": "例如 75.2",
    "catalog.applyBtn": "筛选并核查得分",
    "catalog.resetBtn": "重置视图",
    "catalog.tipPrefix": "提示：可尝试核查 ImageNet-1K 的 ",
    "catalog.tipMid1": "、MMLU 的 ",
    "catalog.tipMid2": " 或 GAIA 的 ",
    "catalog.tipSuffix": "。",
    "catalog.tableAria": "权威机器学习基准对比矩阵",
    "catalog.thBenchmark": "基准名称与配方 ID",
    "catalog.thDomain": "基准领域",
    "catalog.thScore": "权威基准得分",
    "catalog.thProtocol": "参考评测框架与陷阱阈值",
    "catalog.thHardware": "硬件显存与算力",
    "catalog.thPlan": "复现计划",
    "catalog.allDomains": "全部基准领域 (6)",
    "catalog.allBenchmarks": "全部权威基准配方",
    "catalog.stageCanonicalBtn": "加入复现计划",
    "catalog.minVramSpec": "最低 {vram} GB 显存",
    "catalog.hoursSpecOne": "{hours} A100 卡时/种子 · 默认 1 种子",
    "catalog.hoursSpecMany": "{hours} A100 卡时/种子 · 默认 {seeds} 种子",
    "catalog.claimedBadge": "声称 {claimed} ({delta} {unit})",
    "catalog.auditFlagged": "已标记方法学陷阱 / 基线分差",
    "catalog.auditOk": "符合权威基准区间",

    "estimator.heading": "多随机种子 GPU 算力与云成本估算器",
    "estimator.subtitle":
      "测算实际运行 GPU 卡时，校验单卡显存容量是否满足 OOM 限制，并将多随机种子方案加入复现工作台。",
    "estimator.labelBenchmark": "基准配方",
    "estimator.labelSeeds": "随机种子数",
    "estimator.labelGpuTier": "云端 GPU 规格",
    "estimator.calculateBtn": "估算算力与云成本",
    "estimator.stageBtn": "加入复现工作台",
    "estimator.optionRecipe": "{title}（最低 {vram} GB 显存 · {hours} A100 卡时/种子）",
    "estimator.oomTitle": "显存不足（已拒绝 OOM 配置）",
    "estimator.invalidTitle": "算力估算参数无效",
    "estimator.quoteTitleOne": "{title} · 1 个随机种子",
    "estimator.quoteTitleMany": "{title} · {seeds} 个随机种子",
    "estimator.fitsVramBadge": "显存满足要求（需 {minVram} GB ≤ {tierVram} GB {gpuLabel}）",
    "estimator.dtTier": "云端 GPU 规格",
    "estimator.dtWallHours": "预计运行总卡时",
    "estimator.ddWallHours": "{hours} 小时",
    "estimator.dtA100Hours": "折合 A100 等效算力",
    "estimator.ddA100Hours": "{hours} A100 卡时",
    "estimator.dtCost": "预计云端总成本",

    "workspace.heading": "复现工作台与复现验证回执",
    "workspace.subtitle":
      "编排多随机种子基准实验、追踪带版本号的算力与云成本汇总，并登记不可篡改的会话级复现验证回执。",
    "workspace.activePlanHeading": "当前复现计划",
    "workspace.planVersion": "计划 v{version}",
    "workspace.itemCountOne": "1 项配置",
    "workspace.itemCountMany": "{count} 项配置",
    "workspace.totalHours": "{hours} GPU 卡时",
    "workspace.emptyNote":
      "当前尚未暂存任何基准配置。请点击上方基准表中的“加入复现计划”或算力估算器中的“加入复现工作台”。",
    "workspace.planTableAria": "已暂存的复现计划",
    "workspace.thBenchmark": "基准配方",
    "workspace.thSeeds": "随机种子数",
    "workspace.thTier": "GPU 规格",
    "workspace.thHours": "GPU 卡时",
    "workspace.thCost": "预计成本",
    "workspace.thAction": "操作",
    "workspace.removeBtn": "移除",
    "workspace.rowHours": "{hours} 小时",
    "workspace.receiptFormHeading": "登记复现验证回执",
    "workspace.labelContributor": "贡献者姓名",
    "workspace.placeholderContributor": "例如：张伟 博士 / Dr. Elena Rostova",
    "workspace.labelAffiliation": "所属机构/实验室",
    "workspace.placeholderAffiliation": "例如：开放可复现性实验室",
    "workspace.labelObservedScore": "实测主指标得分（选填）",
    "workspace.placeholderObservedScore": "例如 80.84",
    "workspace.labelNotes": "复现验证备注",
    "workspace.placeholderNotes": "PyTorch 2.4 / CUDA 12.4 提交哈希或容器镜像摘要",
    "workspace.submitBtn": "登记复现验证回执",
    "workspace.receiptsHeading": "已登记的复现验证回执（当前会话）",
    "workspace.receiptsEmpty": "当前浏览器会话尚未登记任何复现验证回执。",
    "workspace.receiptBannerTitle": "已登记回执 {code}（{date}）",
    "workspace.receiptBannerBodyOne":
      "{name}（{affiliation}）— 1 项基准配置，共 {hours} GPU 卡时，预计成本 {cost}。",
    "workspace.receiptBannerBodyMany":
      "{name}（{affiliation}）— {count} 项基准配置，共 {hours} GPU 卡时，预计成本 {cost}。",
    "workspace.receiptCardHeading": "{code} — 计划 v{version}",
    "workspace.receiptMetaContributor": "贡献者：{name}（{affiliation}）",
    "workspace.receiptMetaRecorded": "登记日期：{date}",
    "workspace.receiptMetaCompute": "总算力：{hours} GPU 卡时（{cost}）",
    "workspace.receiptMetaObserved": "实测得分：{score}",
    "workspace.receiptMetaNotes": "验证备注：{notes}",

    "assistant.heading": "向 ReproHub 助手提问",
    "assistant.intro":
      "查询权威基准配方、核查论文声称基线得分、估算多随机种子 GPU 算力与云成本、编排复现工作台计划、登记复现验证回执，或调用 CiteAudit 论文核查台协同核验引文与实验结果表。",
    "assistant.privacyNote":
      "您的对话消息及助手读取的页面数据将发送至您在下方设置中所选的 LLM 模型服务商。任何不可撤销的操作在执行前均须经您本人确认。",
    "assistant.statusConnecting":
      "正在连接智能体助手……若此提示持续显示，说明助手未能加载，您仍可直接使用上方基准工作台。",
    "assistant.statusNeedsKey":
      "智能体助手需要配置您的 AI 服务商密钥，请在下方 AI 模型设置中添加。",
    "assistant.statusConnected": "智能体助手已连接至本页面。",
    "assistant.statusError":
      "智能体助手未能加载，您仍可直接使用上方基准工作台。",
    "assistant.greeting":
      "我可以帮您查询权威机器学习基准配方、核查论文声称基线得分是否存在方法学陷阱、估算多随机种子 GPU 算力与云端成本、管理您的复现计划、登记复现验证回执，或向 CiteAudit 论文核查台协同查询引文与实验结果表核验情况。",
    "assistant.dialogTitle": "确认登记此复现验证回执？",
    "assistant.dialogSentence":
      "系统将为下方已暂存的复现计划生成不可篡改的当前会话复现验证回执，并清空当前暂存列表。",
    "assistant.dialogConfirm": "登记复现验证回执",
    "assistant.dialogDecline": "暂不提交计划",
    "assistant.dialogTechnical": "技术调用详情",
    "assistant.detailContributor": "贡献者姓名",
    "assistant.detailAffiliation": "所属机构/实验室",
    "assistant.detailPlanVersion": "计划版本",
    "assistant.detailStaged": "已暂存基准配置",
    "assistant.detailCompute": "预计总算力",
    "assistant.detailCost": "预计云端总成本",
    "assistant.detailObserved": "实测得分",
    "assistant.detailNotes": "复现验证备注",

    "footer.brandLine":
      "ReproHub 基准超参与算力注册库 · OpenScholar Mesh（全球智能体网络 MVP Profile 0.3）",
    "footer.linkedPeerPrefix": "互联伙伴站点：",
    "footer.partnerLink": "CiteAudit 论文核查台",
    "footer.guidelinesLink": "复现规范指南",
    "footer.returnWorkbench": "← 返回 ReproHub 基准复现工作台",
    "footer.openAssistant": "打开 ReproHub 智能体助手",

    "guidelines.heading": "可复现性与权威基准报告规范协议",
    "guidelines.leadPrefix":
      "ReproHub 统一规范了计算机视觉、大语言模型、智能体网页评测、自然语言处理、软件工程与时序预测领域的基准引用、复现与核查标准。欢迎在论文投稿或同行评审前使用我们的",
    "guidelines.leadWorkbenchLink": "交互式复现工作台",
    "guidelines.leadMid": "或",
    "guidelines.leadAssistantLink": "内置智能体助手",
    "guidelines.leadSuffix": "核查论文声称指标。",
    "guidelines.c1Heading": "1. 训练周期与提示词对齐规范",
    "guidelines.c1Intro":
      "将现代正则化训练周期与早期旧版基线直接对比会虚增算法收益。ReproHub 会自动标记已知的欠调优基线：",
    "guidelines.c1Item1Label": "ImageNet-1K ResNet-50（",
    "guidelines.c1Item1Mid1": "）：权威 600 轮 TorchVision v2 配方可达 ",
    "guidelines.c1Item1Mid2": "。若论文引用低于 ",
    "guidelines.c1Item1Mid3": " 的得分，则甚至低于旧版 90 轮 v1 基线（",
    "guidelines.c1Item1End": "）。",
    "guidelines.c1Item2Label": "MMLU 5-Shot Llama-3-8B（",
    "guidelines.c1Item2Mid1": "）：权威 ",
    "guidelines.c1Item2Mid2": " 采用确定性贪心对数似然评测得分为 ",
    "guidelines.c1Item2Mid3": "。若得分 ",
    "guidelines.c1Item2End":
      "，通常表明在基座模型上误加了对话模板封装或存在末尾空格分词缺陷。",
    "guidelines.c2Heading": "2. 指标聚合与上下文窗口完整性",
    "guidelines.c2Intro":
      "评测脚本必须严格保留官方任务权重与输入回看窗口长度：",
    "guidelines.c2Item1Label": "GAIA 验证集（",
    "guidelines.c2Item1Mid1": "）：官方计分对全部 165 个任务计算按任务加权的微平均（总体 ",
    "guidelines.c2Item1Mid2": "，其中 L1 ",
    "guidelines.c2Item1Mid3": "、L2 ",
    "guidelines.c2Item1Mid4": "、L3 ",
    "guidelines.c2Item1Mid5": "）。若直接对三个难度等级百分比取无权重算术平均，会得出 ",
    "guidelines.c2Item1Mid6": "——造成 ",
    "guidelines.c2Item1End": " 个百分点的统计偏差。",
    "guidelines.c2Item2Label": "ETTh1 PatchTST 预测步长 96（",
    "guidelines.c2Item2Mid1": "）：MSE 越低越好（权威 ",
    "guidelines.c2Item2Mid2": "，对应 ",
    "guidelines.c2Item2Mid3": "）。若将 PatchTST 回看窗口截断至 ",
    "guidelines.c2Item2Mid4": "，其 MSE 会恶化至 ",
    "guidelines.c2Item2End": "，系统将标记为不公平基线对比。",
    "guidelines.c3Heading": "3. 多随机种子方差与 GPU 显存核算规则",
    "guidelines.c3IntroPrefix": "每组配方均明确规定单卡最低显存门槛（",
    "guidelines.c3IntroSuffix": "）及每随机种子折合 A100 卡时：",
    "guidelines.c3Item1Prefix": "凡硬件可用显存低于 ",
    "guidelines.c3Item1Mid1": " 的配置（例如在 24 GB RTX 4090 上运行需 40 GB 的 ",
    "guidelines.c3Item1Mid2": " 或需 48 GB 的 ",
    "guidelines.c3Item1End": "），系统均会以显存溢出（OOM）确定性拒绝。",
    "guidelines.c3Item2Prefix": "云端算力成本采用透明参考费率：",
    "guidelines.c3Item2Mid1": "（A100 80 GB，1.0× 基准速率）、",
    "guidelines.c3Item2Mid2": "（H100 80 GB，2.0× 加速比）与 ",
    "guidelines.c3Item2End": "（RTX 4090 24 GB，0.8× 吞吐倍率）。",
    "guidelines.c4Heading": "4. 跨源伙伴协同核验与隐私保护",
    "guidelines.c4IntroPrefix": "ReproHub 遵循全球智能体网络 MVP Profile 0.3 与 ",
    "guidelines.c4IntroPartner": "CiteAudit 论文核查台",
    "guidelines.c4IntroSuffix": " 跨源协同互操作：",
    "guidelines.c4Item1Lead": "知情同意优先联邦机制：",
    "guidelines.c4Item1Body":
      "跨站伙伴调用须经访客在授权卡片上明确批准，在访客本地 BYOK 模型与密钥下运行，绝不传输聊天历史或个人身份信息。",
    "guidelines.c4Item2Lead": "独立源窗口偏差工单申报：",
    "guidelines.c4Item2Prefix": "当 CiteAudit 调用 ",
    "guidelines.c4Item2Suffix":
      " 时，ReproHub 会在自身源站独立窗口中收集申报人姓名与邮箱，个人信息仅留存在 ReproHub，绝不回传给调用方站点。",
    "guidelines.c4Item3Lead": "能力边界说明：",
    "guidelines.c4Item3Body":
      "ReproHub 不提供实时云 GPU 租赁、不执行远程容器代码，亦不在任何公开工具输出中暴露第三方贡献者隐私数据。",

    "ticket.siteName": "ReproHub 基准超参与算力注册库",
    "ticket.windowTitle": "ReproHub 基准超参与算力注册库 — 基线偏差工单",
    "ticket.headerTag": "权威基线偏差核验工单申报",
    "ticket.introHeading": "申报权威基准偏差核验工单",
    "ticket.introBody":
      "来自 {caller} 的智能体助手发起了本次基线偏差工单请求。请在下方 ReproHub 自有窗口中直接填写您的联系信息；提交后，{caller} 仅会收到工单编号与基线分差摘要，绝不会获取您的姓名或邮箱。",
    "ticket.summaryAria": "待核验基线偏差详情",
    "ticket.lineBenchmark": "基准配方：{title} ({id})",
    "ticket.lineCanonical": "权威基准得分：{canonical} ({harness})",
    "ticket.lineClaimed": "论文声称得分：{claimed}（分差：{delta} {unit}）",
    "ticket.lineDiagnostic": "注册库诊断：{diagnostic}",
    "ticket.lineIssue": "申报问题说明：{issue}",
    "ticket.legend": "申报人核验联系方式（仅保存在 ReproHub 本站）",
    "ticket.labelName": "您的姓名",
    "ticket.placeholderName": "例如：林美雅 博士 / Dr. Maya Lin",
    "ticket.labelEmail": "机构或联系邮箱",
    "ticket.placeholderEmail": "例如：mlin@university.edu",
    "ticket.confirmBtn": "提交基线偏差工单",
    "ticket.cancelBtn": "取消并关闭窗口",
    "ticket.confirmedHeading": "基线偏差工单已登记（{code}）",
    "ticket.confirmedLine1":
      "已记录 {id}：声称得分 {claimed} 对比权威基准 {canonical}（分差 {gap}）。",
    "ticket.confirmedLine2":
      "您现在可以关闭此窗口。{caller} 上的对话仅会收到工单编号 {code} 与基准对比结果。",
    "ticket.cancelledHeading": "已关闭且未提交工单",
    "ticket.cancelledBody": "未提交任何基线偏差工单，正在返回 {caller}。",
  }),
});

/**
 * Localized domain display labels for "zh-CN". Canonical domain values remain English.
 */
export const DOMAIN_LABELS_ZH = Object.freeze({
  Vision: "计算机视觉 (Vision)",
  LLM: "大语言模型 (LLM)",
  "Agentic Web": "智能体网页 (Agentic Web)",
  NLP: "自然语言处理 (NLP)",
  "Software Eng": "软件工程 (SWE)",
  "Time Series": "时序预测 (Time Series)",
});

/**
 * Localized recipe presentation text for "zh-CN" table rows and dropdowns.
 */
export const BENCHMARK_ZH = Object.freeze({
  "imagenet1k-resnet50-torch2": Object.freeze({
    title: "ImageNet-1K Top-1 准确率 (ResNet-50)",
    legacyLabel: "旧版 90 轮 TorchVision v1 基线 (76.13%)",
    recipeSummary:
      "600 轮训练，余弦学习率 0.5，Mixup 0.2 + CutMix 1.0 + RandAugment，标签平滑 0.1，EMA，批大小 1024",
    pitfallSummary:
      "自动标记 < 76.0% 的欠调优基线报告（甚至低于旧版 90 轮 v1 的 76.13%，权威 v2 为 80.86%）。",
  }),
  "mmlu-llama3-8b-5shot": Object.freeze({
    title: "MMLU 5-Shot 宏平均准确率 (Llama-3-8B)",
    legacyLabel: "错误对话模板或末尾空格提示词 (< 66.50%)",
    recipeSummary:
      "确定性贪心解码 (temperature=0)，全词表对数似然 A/B/C/D 选项计分，覆盖 57 个学科宏平均",
    pitfallSummary:
      "自动标记 < 66.5% 的异常得分（常见于基座模型误套对话模板或提示词末尾空格分词错误）。",
  }),
  "gaia-val-tool-agent": Object.freeze({
    title: "GAIA 验证集基准 (受控 ReAct+浏览器)",
    legacyLabel: "L1/L2/L3 无权重算术平均陷阱 (35.38%)",
    recipeSummary:
      "受控 ReAct + 只读无头浏览器，3 随机种子，max_steps=15，165 个验证集任务微平均（L1 54.72%、L2 36.05%、L3 15.38%）",
    pitfallSummary:
      "提示无权重算术平均陷阱（L1/L2/L3 简单均值 35.38% vs 官方按任务加权微平均 38.18%），并标记 < 35.0% 的低配结果。",
  }),
  "glue-deberta-v3-large": Object.freeze({
    title: "MNLI-m / GLUE 开发集准确率 (DeBERTa-v3-Large)",
    legacyLabel: "缺失预热或高学习率失稳微调 (< 90.80%)",
    recipeSummary:
      "5 随机种子，AdamW lr=1.5e-5，10% 线性预热，批大小 32，序列长度 256，3 轮训练配梯度裁剪 1.0",
    pitfallSummary:
      "自动标记 < 90.8% 的 MNLI-m 得分（常见于缺失 10% 线性预热或解耦注意力层学习率过高 > 3e-5）。",
  }),
  "swebench-verified-minimal": Object.freeze({
    title: "SWE-bench Verified 解决率 Pass@1 (精简 Bash+Edit)",
    legacyLabel: "交互轮数或容器超时截断 (< 39.00%)",
    recipeSummary:
      "3 随机种子，精简 bash + str_replace_editor 脚手架，max_turns=30，独立 Docker 容器超时 1800 秒，覆盖 500 个核验问题",
    pitfallSummary:
      "自动标记 < 39.0% 的结果（常见于基线脚手架将 max_turns 截断至 30 以下或容器测试超时低于 1800 秒）。",
  }),
  "etth1-patchtst-96": Object.freeze({
    title: "ETTh1 步长 96 时序预测均方误差 MSE (PatchTST)",
    legacyLabel: "短回看窗口 lookback=96 不公平对比 (~0.413 MSE)",
    recipeSummary:
      "5 随机种子，MSE 越低越好，回看窗口 336，分块长度 16，步幅 8，实例归一化 (RevIN)，余弦退火",
    pitfallSummary:
      "自动标记 >= 0.395 MSE 的异常基线（常见于将 PatchTST 回看窗口强行缩短为 96 导致恶化至 ~0.413 MSE，而非权威 lookback=336）。",
  }),
});

/**
 * Element ID -> dictionary key map so StubDocument (which indexes elements by ID only)
 * and real browsers translate identical targets cleanly.
 */
export const ID_TO_KEY = Object.freeze({
  "brand-subtitle": "nav.brandSubtitle",
  "nav-baselines": "nav.baselines",
  "nav-estimator": "nav.estimator",
  "nav-workspace": "nav.workspace",
  "guidelines-link": "nav.guidelines",
  "nav-assistant": "nav.assistant",
  "citeaudit-partner-link": "nav.partner",
  "page-main-heading": "hero.heading",
  "hero-lead": "hero.lead",
  "metric-recipes-val": "hero.metric1Val",
  "metric-recipes-label": "hero.metric1Label",
  "metric-vram-val": "hero.metric2Val",
  "metric-vram-label": "hero.metric2Label",
  "metric-tiers-val": "hero.metric3Val",
  "metric-tiers-label": "hero.metric3Label",
  "metric-seeds-val": "hero.metric4Val",
  "metric-seeds-label": "hero.metric4Label",
  "guidelines-summary": "hero.guidelinesSummary",
  "submission-policy": "hero.submissionPolicy",

  "catalog-heading": "catalog.heading",
  "catalog-subtitle": "catalog.subtitle",
  "label-filter-domain": "catalog.labelDomain",
  "label-filter-max-vram": "catalog.labelMaxVram",
  "label-filter-benchmark": "catalog.labelBenchmark",
  "label-filter-claimed-score": "catalog.labelClaimedScore",
  "filter-apply-btn": "catalog.applyBtn",
  "filter-reset-btn": "catalog.resetBtn",
  "th-cat-benchmark": "catalog.thBenchmark",
  "th-cat-domain": "catalog.thDomain",
  "th-cat-score": "catalog.thScore",
  "th-cat-protocol": "catalog.thProtocol",
  "th-cat-hardware": "catalog.thHardware",
  "th-cat-plan": "catalog.thPlan",

  "estimator-heading": "estimator.heading",
  "estimator-subtitle": "estimator.subtitle",
  "label-est-benchmark": "estimator.labelBenchmark",
  "label-est-seeds": "estimator.labelSeeds",
  "label-est-gpu-tier": "estimator.labelGpuTier",
  "est-calculate-btn": "estimator.calculateBtn",
  "est-stage-btn": "estimator.stageBtn",

  "workspace-heading": "workspace.heading",
  "workspace-subtitle": "workspace.subtitle",
  "active-plan-heading": "workspace.activePlanHeading",
  "plan-empty-note": "workspace.emptyNote",
  "th-plan-benchmark": "workspace.thBenchmark",
  "th-plan-seeds": "workspace.thSeeds",
  "th-plan-tier": "workspace.thTier",
  "th-plan-hours": "workspace.thHours",
  "th-plan-cost": "workspace.thCost",
  "th-plan-action": "workspace.thAction",
  "receipt-form-heading": "workspace.receiptFormHeading",
  "label-receipt-contributor": "workspace.labelContributor",
  "label-receipt-affiliation": "workspace.labelAffiliation",
  "label-receipt-observed-score": "workspace.labelObservedScore",
  "label-receipt-notes": "workspace.labelNotes",
  "receipt-submit-btn": "workspace.submitBtn",
  "visitor-receipts-heading": "workspace.receiptsHeading",
  "visitor-receipts-empty": "workspace.receiptsEmpty",

  "assistant-heading": "assistant.heading",
  "assistant-intro": "assistant.intro",
  "assistant-privacy-note": "assistant.privacyNote",

  "footer-brand-line": "footer.brandLine",
  "footer-peer-prefix": "footer.linkedPeerPrefix",
  "footer-partner-link": "footer.partnerLink",
  "footer-guidelines-link": "footer.guidelinesLink",
  "footer-return-workbench": "footer.returnWorkbench",
  "footer-open-assistant": "footer.openAssistant",

  "guidelines-main-heading": "guidelines.heading",
  "guidelines-c1-heading": "guidelines.c1Heading",
  "guidelines-c1-intro": "guidelines.c1Intro",
  "guidelines-c2-heading": "guidelines.c2Heading",
  "guidelines-c2-intro": "guidelines.c2Intro",
  "guidelines-c3-heading": "guidelines.c3Heading",
  "guidelines-c4-heading": "guidelines.c4Heading",
});

export const ID_TO_PLACEHOLDER_KEY = Object.freeze({
  "filter-max-vram": "catalog.placeholderMaxVram",
  "filter-claimed-score": "catalog.placeholderClaimedScore",
  "receipt-contributor": "workspace.placeholderContributor",
  "receipt-affiliation": "workspace.placeholderAffiliation",
  "receipt-observed-score": "workspace.placeholderObservedScore",
  "receipt-notes": "workspace.placeholderNotes",
});

export const ID_TO_ARIA_KEY = Object.freeze({
  "primary-nav": "nav.primaryAria",
  "metrics-strip": "hero.metricsAria",
  "catalog-table": "catalog.tableAria",
  "plan-table": "workspace.planTableAria",
});

let currentLanguage = "en";
const listeners = new Set();
const boundButtons = new WeakSet();

/**
 * Normalize any raw language tag or query param to "en" or "zh-CN".
 *
 * :param raw: Raw language string (e.g. "zh", "zh-CN", "en").
 * :return: "zh-CN" or "en".
 */
export function normalizeLanguage(raw) {
  if (!raw || typeof raw !== "string") {
    return "en";
  }
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned === "zh" ||
    cleaned === "zh-cn" ||
    cleaned === "zh_cn" ||
    cleaned === "zh-hans" ||
    cleaned === "cn"
  ) {
    return "zh-CN";
  }
  return "en";
}

/**
 * Detect initial language from ?lang= query parameter or localStorage("openscholar_lang").
 * Defaults strictly to "en" when unset or when running under Node without browser window.
 *
 * :param options: Optional { search, storage } overrides for deterministic testing.
 * :return: "en" or "zh-CN".
 */
export function detectInitialLanguage(options = {}) {
  const hasExplicitOptions =
    options && (options.search !== undefined || options.storage !== undefined);
  if (!hasExplicitOptions && typeof window === "undefined") {
    return "en";
  }

  try {
    const rawSearch =
      options.search !== undefined
        ? String(options.search)
        : typeof window !== "undefined" && window.location
          ? String(window.location.search || "")
          : "";
    if (rawSearch) {
      const params = new URLSearchParams(rawSearch);
      const paramLang = params.get("lang");
      if (paramLang) {
        return normalizeLanguage(paramLang);
      }
    }
  } catch {
    // Ignore malformed URL search strings.
  }

  try {
    const storage =
      options.storage !== undefined
        ? options.storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    const saved = storage?.getItem?.(STORAGE_KEY);
    if (saved) {
      return normalizeLanguage(saved);
    }
  } catch {
    // Ignore sandboxed storage access errors.
  }

  return "en";
}

/**
 * Return the active UI language ("en" or "zh-CN").
 */
export function getLanguage() {
  return currentLanguage;
}

/**
 * Look up a localized string by key and interpolate {placeholder} tokens.
 *
 * :param key: Dictionary key.
 * :param vars: Optional interpolation map.
 * :param lang: Optional language override.
 * :return: Localized string.
 */
export function t(key, vars = {}, lang = currentLanguage) {
  const normalized = normalizeLanguage(lang);
  const table = DICTIONARY[normalized] || DICTIONARY.en;
  const template = table[key] ?? DICTIONARY.en[key] ?? key;
  return String(template).replace(/\{([A-Za-z0-9_]+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : match,
  );
}

/**
 * Localize a benchmark domain name for UI display while keeping canonical filter values intact.
 */
export function localizeDomain(domain, lang = currentLanguage) {
  if (normalizeLanguage(lang) === "zh-CN") {
    return DOMAIN_LABELS_ZH[domain] || domain;
  }
  return domain;
}

/**
 * Return localized presentation fields for a benchmark recipe.
 */
export function localizeRecipe(recipe, lang = currentLanguage) {
  if (!recipe || normalizeLanguage(lang) !== "zh-CN") {
    return recipe;
  }
  const zh = BENCHMARK_ZH[recipe.id];
  if (!zh) {
    return recipe;
  }
  return {
    ...recipe,
    title: zh.title || recipe.title,
    legacyLabel: zh.legacyLabel ?? recipe.legacyLabel,
    recipeSummary: zh.recipeSummary || recipe.recipeSummary,
    pitfallSummary: zh.pitfallSummary || recipe.pitfallSummary,
  };
}

/**
 * Localize a claimed-score comparison diagnostic for UI display.
 */
export function localizeDiagnostic(comparison, lang = currentLanguage) {
  if (!comparison || normalizeLanguage(lang) !== "zh-CN") {
    return comparison?.diagnostic || "";
  }
  const {
    benchmarkId,
    claimedFormatted,
    canonicalFormatted,
    signedDelta,
    absoluteGap,
    status,
  } = comparison;
  const deltaStr = `${signedDelta > 0 ? "+" : ""}${
    comparison.unit === "%" ? signedDelta.toFixed(2) : signedDelta.toFixed(3)
  }`;

  if (status === "within_canonical_band") {
    return `声称得分 ${claimedFormatted} 与 ${benchmarkId} 权威基准（${canonicalFormatted}）一致。`;
  }
  if (benchmarkId === "imagenet1k-resnet50-torch2") {
    if (status === "flagged_undertuned_baseline") {
      return `检测到欠调优基线：声称得分 ${claimedFormatted} 低于 76.00%（甚至低于旧版 90 轮 TorchVision v1 的 76.13%，较权威 600 轮 v2 基线 80.86% 低 ${absoluteGap.toFixed(2)} 个百分点）。`;
    }
    if (status === "flagged_legacy_schedule") {
      return `检测到旧版 v1 训练周期：声称得分 ${claimedFormatted} 对应 90 轮 v1 配方（76.13%），而非权威 600 轮 TorchVision v2（80.86%，分差 ${signedDelta.toFixed(2)}%）。`;
    }
    return `得分较权威 TorchVision v2（80.86% ± 0.12%）偏差 ${deltaStr}%，请核查裁剪尺寸（224 vs 176→224）与 EMA 配置。`;
  }
  if (benchmarkId === "mmlu-llama3-8b-5shot") {
    if (status === "flagged_prompt_formatting_bug") {
      return `检测到提示词格式缺陷：声称得分 ${claimedFormatted}（< 66.50%）符合基座模型误套对话模板或末尾空格分词错误特征，权威 lm-evaluation-harness v0.4.3 为 68.40%（分差 ${signedDelta.toFixed(2)}%）。`;
    }
    return `得分较确定性贪心 lm-evaluation-harness v0.4.3（68.40%）偏差 ${deltaStr}%，请核查 57 学科宏平均与微平均口径。`;
  }
  if (benchmarkId === "gaia-val-tool-agent") {
    if (status === "flagged_unweighted_mean_pitfall") {
      return `检测到无权重均值聚合陷阱：声称得分 ${claimedFormatted} 恰好等于 L1/L2/L3 简单算术平均（35.38%），而非全部 165 个验证任务的官方加权微平均（38.18%；L1 54.72%、L2 36.05%、L3 15.38%）。`;
    }
    if (status === "flagged_undertuned_baseline") {
      return `检测到智能体评测配置不足：声称得分 ${claimedFormatted} 较权威 ReAct+Browser 基线（38.18%）低 ${absoluteGap.toFixed(2)} 个百分点，请核查 max_steps=15 与官方答案归一化规则。`;
    }
    return `得分较权威受控 ReAct+Browser 基线（38.18% ± 0.85%）偏差 ${deltaStr}%。`;
  }
  if (benchmarkId === "glue-deberta-v3-large") {
    if (status === "flagged_undertuned_baseline") {
      return `检测到微调超参欠调优：声称得分 ${claimedFormatted}（< 90.80%）表明缺失 10% 线性预热或学习率失稳，权威 AdamW lr=1.5e-5 配方为 91.80%。`;
    }
    return `得分较权威 MNLI-m 开发集准确率（91.80% ± 0.15%）偏差 ${deltaStr}%。`;
  }
  if (benchmarkId === "swebench-verified-minimal") {
    if (status === "flagged_truncated_scaffold") {
      return `检测到评测脚手架截断：声称得分 ${claimedFormatted}（< 39.00%）反映 max_turns < 30 或容器超时 < 1800 秒过早终止，权威精简脚手架为 42.60%。`;
    }
    return `得分较权威 SWE-bench Verified Pass@1（42.60% ± 0.80%）偏差 ${deltaStr}%。`;
  }
  if (benchmarkId === "etth1-patchtst-96") {
    if (status === "flagged_lookback_pitfall") {
      return `检测到 lookback=96 回看窗口陷阱：声称 ${claimedFormatted}（>= 0.395 MSE，劣于权威 0.370 MSE）符合将 PatchTST 回看窗口限制为 96（~0.413 MSE）而非权威 lookback=336 的特征。`;
    }
    return `MSE 较权威 lookback=336 PatchTST（0.370 ± 0.003 MSE，越低越好）偏差 ${deltaStr}。`;
  }
  return comparison.diagnostic;
}

/**
 * Localize an OOM or invalid estimator refusal reason for UI display.
 */
export function localizeEstimatorReason(quote, lang = currentLanguage) {
  if (!quote || quote.ok || normalizeLanguage(lang) !== "zh-CN") {
    return quote?.reason || "";
  }
  if (quote.oom) {
    return `显存溢出 (OOM)：${quote.gpuLabel} 仅提供 ${quote.tierVramGb} GB 显存，而 ${quote.benchmarkId} 至少需要 ${quote.minVramGb} GB 单卡显存。请改选 80 GB 规格（a100_80gb 或 h100_80gb）。`;
  }
  if (quote.field === "seeds") {
    return "随机种子数必须为 1 至 20 之间的整数。";
  }
  return quote.reason;
}

/**
 * Subscribe to language changes. Returns an unsubscribe function.
 */
export function onLanguageChange(listener) {
  if (typeof listener !== "function") {
    return () => {};
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Safely look up an element by ID without throwing on StubDocument when an ID belongs
 * to a different HTML page.
 */
export function safeById(doc, id) {
  if (!doc || typeof doc.getElementById !== "function") {
    return null;
  }
  if (doc.knownIds instanceof Set && !doc.knownIds.has(id)) {
    return null;
  }
  try {
    return doc.getElementById(id);
  } catch {
    return null;
  }
}

/**
 * Update the #lang-toggle-btn state and accessible attributes.
 */
export function syncToggleButton(btn, lang = currentLanguage) {
  if (!btn) {
    return;
  }
  const normalized = normalizeLanguage(lang);
  btn.textContent = "EN | 简体中文";
  if (typeof btn.setAttribute === "function") {
    btn.setAttribute("data-active-lang", normalized);
    btn.setAttribute("aria-pressed", normalized === "zh-CN" ? "true" : "false");
    btn.setAttribute("aria-label", t("nav.langToggleAria", {}, normalized));
  }
}

/**
 * Apply static translations to a Document or StubDocument for the given language.
 */
export function applyTranslations(doc, lang = currentLanguage) {
  if (!doc) {
    return;
  }
  const normalized = normalizeLanguage(lang);
  const htmlLang = normalized === "zh-CN" ? "zh-CN" : "en";

  if (doc.documentElement) {
    doc.documentElement.lang = htmlLang;
  }

  // Update <title> if present on guidelines or main workbench page.
  if (safeById(doc, "guidelines-main-heading")) {
    doc.title = t("meta.guidelinesTitle", {}, normalized);
  } else if (safeById(doc, "page-main-heading")) {
    doc.title = t("meta.indexTitle", {}, normalized);
  }

  // Sync <agent-web-beacon> lang attribute when querySelectorAll is supported.
  try {
    const beacons = doc.querySelectorAll("agent-web-beacon");
    for (const beacon of beacons) {
      beacon?.setAttribute?.("lang", htmlLang);
    }
  } catch {
    // StubDocument does not support tag selectors unless provided.
  }

  // Translate [data-i18n], [data-i18n-placeholder], and [data-i18n-aria-label] in browsers.
  try {
    for (const node of doc.querySelectorAll("[data-i18n]")) {
      const key = node.getAttribute("data-i18n");
      if (key) {
        node.textContent = t(key, {}, normalized);
      }
    }
    for (const node of doc.querySelectorAll("[data-i18n-placeholder]")) {
      const key = node.getAttribute("data-i18n-placeholder");
      if (key) {
        node.placeholder = t(key, {}, normalized);
        node.setAttribute?.("placeholder", t(key, {}, normalized));
      }
    }
    for (const node of doc.querySelectorAll("[data-i18n-aria-label]")) {
      const key = node.getAttribute("data-i18n-aria-label");
      if (key) {
        node.setAttribute("aria-label", t(key, {}, normalized));
      }
    }
  } catch {
    // StubDocument throws on attribute selectors; ID maps below cover StubDocument.
  }

  // Also apply ID-based mappings so Node StubDocument tests verify round-trip translations.
  for (const [id, key] of Object.entries(ID_TO_KEY)) {
    const el = safeById(doc, id);
    if (el) {
      el.textContent = t(key, {}, normalized);
    }
  }
  for (const [id, key] of Object.entries(ID_TO_PLACEHOLDER_KEY)) {
    const el = safeById(doc, id);
    if (el) {
      const text = t(key, {}, normalized);
      el.placeholder = text;
      el.setAttribute?.("placeholder", text);
    }
  }
  for (const [id, key] of Object.entries(ID_TO_ARIA_KEY)) {
    const el = safeById(doc, id);
    if (el) {
      el.setAttribute?.("aria-label", t(key, {}, normalized));
    }
  }

  syncToggleButton(safeById(doc, "lang-toggle-btn"), normalized);
}

/**
 * Switch active UI language, persist in localStorage, update DOM + <agent-web-beacon>,
 * notify registered listeners, and dispatch window "openscholar:langchange".
 *
 * :param nextLang: Target language ("en", "zh-CN", or "zh").
 * :param docOverride: Optional Document / StubDocument target.
 * :param options: Optional { storage, win } overrides for testing.
 * :return: Normalized active language ("en" or "zh-CN").
 */
export function setLanguage(nextLang, docOverride = undefined, options = {}) {
  const normalized = normalizeLanguage(nextLang);
  currentLanguage = normalized;

  const targetDoc =
    docOverride !== undefined
      ? docOverride
      : typeof document !== "undefined"
        ? document
        : null;

  try {
    const storage =
      options.storage !== undefined
        ? options.storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    storage?.setItem?.(STORAGE_KEY, normalized);
  } catch {
    // Ignore blocked storage in sandboxed contexts.
  }

  if (targetDoc) {
    applyTranslations(targetDoc, normalized);
  }

  for (const listener of listeners) {
    try {
      listener(normalized, targetDoc);
    } catch {
      // Prevent one listener error from blocking others.
    }
  }

  try {
    const targetWin =
      options.win !== undefined
        ? options.win
        : typeof window !== "undefined"
          ? window
          : null;
    if (
      targetWin &&
      typeof targetWin.dispatchEvent === "function" &&
      typeof CustomEvent === "function"
    ) {
      targetWin.dispatchEvent(
        new CustomEvent("openscholar:langchange", {
          detail: { lang: normalized },
        }),
      );
    }
  } catch {
    // Ignore missing CustomEvent/window support in restricted environments.
  }

  return normalized;
}

/**
 * Toggle between English ("en") and Simplified Chinese ("zh-CN").
 */
export function toggleLanguage(docOverride = undefined) {
  return setLanguage(currentLanguage === "zh-CN" ? "en" : "zh-CN", docOverride);
}

/**
 * Attach click listener to #lang-toggle-btn once without mutating default English page copy.
 */
export function bindLanguageToggle(doc) {
  const btn = safeById(doc, "lang-toggle-btn");
  if (!btn) {
    return null;
  }
  syncToggleButton(btn, currentLanguage);
  if (!boundButtons.has(btn)) {
    boundButtons.add(btn);
    btn.addEventListener("click", () => {
      toggleLanguage(doc);
    });
  }
  return btn;
}

/**
 * Initialize language switcher on page load. Preserves exact static English DOM when initial
 * language is "en", and translates immediately when ?lang=zh or localStorage selects "zh-CN".
 */
export function initI18n(docOverride = undefined, options = {}) {
  const targetDoc =
    docOverride !== undefined
      ? docOverride
      : typeof document !== "undefined"
        ? document
        : null;

  const detected = detectInitialLanguage(options);
  bindLanguageToggle(targetDoc);

  if (detected === "zh-CN") {
    return setLanguage("zh-CN", targetDoc, options);
  }

  currentLanguage = "en";
  if (targetDoc?.documentElement) {
    targetDoc.documentElement.lang = "en";
  }
  try {
    const beacons = targetDoc ? targetDoc.querySelectorAll("agent-web-beacon") : [];
    for (const beacon of beacons) {
      beacon?.setAttribute?.("lang", "en");
    }
  } catch {
    // Ignore on StubDocument.
  }
  syncToggleButton(safeById(targetDoc, "lang-toggle-btn"), "en");
  return "en";
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  initI18n(document);
}
