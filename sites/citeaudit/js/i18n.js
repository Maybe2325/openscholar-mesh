// Bilingual UI dictionary and language switcher for CiteAudit (en / zh-CN).
// Default language is always English ("en"). Browser-only globals (window, localStorage,
// location, CustomEvent, real DOM querySelectorAll) are safely guarded so importing under
// Node 22 StubDocument never throws.

export const SUPPORTED_LANGUAGES = Object.freeze(["en", "zh-CN"]);
export const DEFAULT_LANGUAGE = "en";
export const LANG_STORAGE_KEY = "openscholar_lang";
export const LANG_CHANGE_EVENT = "openscholar:langchange";

export const TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    "index.pageTitle":
      "CiteAudit — Scholarly Citation, Table Arithmetic & Reproducibility Verifier",
    "policies.pageTitle":
      "Audit Rubric & Privacy Boundaries — CiteAudit Scholarly Verifier",

    "header.brandSubtitle": "Scholarly Citation & Empirical Table Verifier",
    "header.toggleAriaToZh": "Switch language to Simplified Chinese (切换为简体中文)",
    "header.toggleAriaToEn": "Switch language to English (切换为英文)",

    "nav.primaryAria": "Primary navigation",
    "nav.secondaryAria": "Secondary navigation",
    "nav.workbench": "Audit Workbench",
    "nav.vault": "Private Vault",
    "nav.dossier": "Dossier & Seal",
    "nav.assistant": "Ask CiteAudit",
    "nav.policies": "Rubric & Privacy",
    "nav.partner": "ReproHub Baseline Registry",

    "hero.heading": "Deterministic Pre-Publication Verification for AI Manuscripts",
    "hero.lead":
      "Inspect BibTeX bibliographies for DOI integrity and metadata drift, verify empirical table means, baseline deltas, and boldface claims, cross-check canonical baselines with ReproHub, and seal a SHA-256 audit attestation.",
    "hero.scopeAria": "Audit scope and data flow summary",
    "hero.scopeTitle": "Audit Scope & Data Flow",
    "hero.scopeBody":
      "Deterministic bibliography and table checks run in your browser with no API key. When you use the AI assistant, your chat messages and public/dossier page state go to your chosen LLM provider; private sly_data draft fields stay local and never cross tools or partner bridges.",

    "case.tabsAria": "Pre-built manuscript audit cases",
    "case.tabVision": "1. Vision Distillation (CVPR)",
    "case.tabLlm": "2. Speculative LLM Routing (ACL)",
    "case.tabAgent": "3. Web Agent Memory (ICLR)",
    "case.selectLabel": "Manuscript case",
    "case.loadBtn": "Load Case",
    "case.linkedBenchmark": "Linked ReproHub Benchmark:",
    "case.pillSeeds": "Reported seeds: {seeds}",
    "case.pillDecoding": "Decoding: {regime}",
    "case.pillErrorBars": "Error bars: {status}",
    "case.errorBarsReported": "Reported",
    "case.errorBarsOmitted": "Omitted",
    "case.pillBaseline": "Baseline note: {note}",

    "bib.heading": "Bibliography & DOI Verifier",
    "bib.sourceCurated": "Source: Curated Verified Index",
    "bib.sourceLive": "Source: Live CrossRef / OpenAlex",
    "bib.sourceQuerying": "Querying CrossRef & OpenAlex…",
    "bib.inputLabel": "BibTeX Entries (editable — paste custom entries to verify)",
    "bib.runDeterministicBtn": "Run Deterministic Citation Audit",
    "bib.runLiveBtn": "Query Live CrossRef & OpenAlex",
    "bib.bannerClean":
      "All {total} BibTeX entries verified ({verified}/{total} matched).",
    "bib.bannerWarning":
      "Audited {total} BibTeX entries: {verified} verified, {issues} discrepancy finding(s) flagged.",
    "bib.statusVerified": "Verified DOI & Metadata",
    "bib.statusInvalidDoi": "Unregistered / Invalid DOI",
    "bib.statusDrift": "Metadata Drift",
    "bib.statusUnindexed": "Unindexed Offline",
    "bib.statusIncomplete": "Incomplete Entry",
    "bib.untitled": "(Untitled)",
    "bib.noVenue": "no venue",
    "bib.missing": "missing",
    "bib.metaLine": "Authors: {author} · DOI: {doi} · Checked via {source}",
    "bib.addToDossierBtn": "Add citation finding to dossier",

    "table.heading": "Table Arithmetic & Boldface Engine",
    "table.subtitle": "Means · Δ Deltas · Extremum Boldface · ±0.00 Std",
    "table.methodHeader": "Method / Variant",
    "table.baselineSuffix": "{method} · Baseline",
    "table.inputLabel":
      "Editable Pipe Table or JSON Spec (wrap bolded cells in **...**)",
    "table.auditBtn": "Audit Table Arithmetic & Boldface",
    "table.updateBtn": "Update Rendered Table",
    "table.bannerClean":
      "All {rows} table rows passed arithmetic, delta, boldface, and variance checks.",
    "table.bannerWarning":
      "Detected {issues} quantitative table discrepancy finding(s) across {rows} rows.",
    "table.emptyClean":
      "No arithmetic, delta, boldface, or stochastic zero-variance discrepancies detected.",
    "table.addToDossierBtn": "Add table finding to dossier",

    "vault.headingPrefix": "Local Private Context Vault",
    "vault.headingSuffix": "Egress Boundary",
    "vault.draftLabel": "Unpublished Manuscript Draft Excerpt",
    "vault.noteLabel": "Confidential Area-Chair / Reviewer Note",
    "vault.charCounter":
      "Local vault: {draftLen} draft chars · {noteLen} reviewer-note chars (0 chars exposed to tools or peers)",
    "vault.boundaryStatus":
      "Egress Boundary Active — Protected sly-fields (manuscriptPrivateDraft, confidentialReviewerNote) are isolated from website_get_audit_state, bridge/bridge-actions.js, and cross-origin ReproHub requests.",

    "dossier.sectionAria": "Audit dossier and signed attestation",
    "dossier.heading": "Verified Audit Dossier",
    "dossier.versionLabel": "Version",
    "dossier.countSingle": "1 finding",
    "dossier.countPlural": "{count} findings",
    "dossier.emptyHint":
      "Dossier is currently empty. Add findings from the bibliography or table auditors above, use the form below, or ask the CiteAudit assistant.",
    "dossier.removeBtn": "Remove {itemId}",
    "dossier.formHeading": "Record a Verified Finding",
    "dossier.categoryLabel": "Category",
    "dossier.severityLabel": "Severity",
    "dossier.summaryLabel": "Finding Summary (3–240 chars)",
    "dossier.summaryPlaceholder":
      "e.g., ATPD-ResNet50 states Δ +4.80% instead of +4.20% over baseline",
    "dossier.evidenceLabel":
      "Supporting Quantitative or DOI Evidence (5–500 chars)",
    "dossier.evidencePlaceholder":
      "e.g., Reported 79.40% minus baseline 75.20% equals +4.20% (+0.60% discrepancy).",
    "dossier.addBtn": "Add Finding to Dossier",

    "category.citation": "citation",
    "category.arithmetic": "arithmetic",
    "category.boldface": "boldface",
    "category.methodology": "methodology",
    "category.baseline_mismatch": "baseline_mismatch",

    "severity.info": "info",
    "severity.warning": "warning",
    "severity.critical": "critical",

    "attestation.heading": "Signed Audit Attestation",
    "attestation.badge": "Web Crypto SHA-256 Seal",
    "attestation.auditorLabel": "Human Auditor Name or Handle",
    "attestation.auditorPlaceholder": "e.g., Dr. Elena Vance (AC Track 4)",
    "attestation.manuscriptIdLabel": "Manuscript Identifier",
    "attestation.verdictLabel": "Formal Audit Verdict",
    "attestation.boundVersionLabel": "Bound Dossier State Version",
    "attestation.sealBtn": "Seal and Sign Attestation",
    "attestation.certsHeading": "Session Sealed Certificates",
    "attestation.emptyHint": "No signed audit attestations sealed in this session yet.",
    "attestation.sealedMeta": "Sealed {date} · Dossier v{version}",
    "attestation.signedBy":
      "Signed by: {auditor} · {count} verified finding(s) bound",

    "verdict.pass": "Pass — Verified for Archival Release",
    "verdict.minor_revision":
      "Minor Revision — Correct Metadata or Table Formatting",
    "verdict.major_discrepancy":
      "Major Discrepancy — Unresolved Empirical or Citation Integrity Issue",

    "assistant.heading": "Ask CiteAudit",
    "assistant.intro":
      "I can audit any published case's BibTeX citations and results table, delegate statistical methodology checks to our specialist reviewer, ask ReproHub for official benchmark baselines, compute estimates, or open a discrepancy ticket window, manage your audit dossier, and prepare a SHA-256 attestation for your confirmation.",
    "assistant.notePart1":
      "Your messages and the public/dossier page data read by tools go to the LLM provider you choose in AI model settings below. Private",
    "assistant.notePart2":
      "vault text stays local. You confirm every irreversible action and every partner-site call before it happens.",
    "assistant.statusConnecting":
      "Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.",
    "assistant.statusNeedsKey":
      "Assistant needs your AI provider key. Add it in AI model settings below.",
    "assistant.statusConnected": "Assistant connected to this page.",
    "assistant.statusError":
      "The assistant could not load. You can still use the page directly.",

    "footer.prefix":
      "CiteAudit Scholarly Verifier · Open Agentic Web Mesh (`citeaudit_network`) · Linked Partner:",
    "footer.policies": "Audit Rubric & Privacy Boundaries",

    "policies.brandSubtitle": "Audit Rubric & Privacy Policy",
    "policies.navBack": "Back to Workbench",
    "policies.navAssistant": "Ask CiteAudit Assistant",
    "policies.h1": "CiteAudit Verification Rubric & Egress Policy",
    "policies.lead":
      "CiteAudit provides deterministic pre-publication quality checks for machine learning and AI systems manuscripts alongside an optional Bring-Your-Own-Key (BYOK) multi-agent assistant running entirely in your browser.",
    "policies.s1.h2": "1. Bibliography & DOI Verification Rules",
    "policies.s1.li1":
      "Every BibTeX entry must supply title, author, year, booktitle/journal, and a syntactically valid 10.xxxx/... DOI.",
    "policies.s1.li2":
      "Offline deterministic mode compares entries against CiteAudit's curated scholarly index (`source: \"curated-index\"`), flagging unregistered placeholder DOIs, publication year drift, author list substitutions, and preprint-vs-journal venue mismatches.",
    "policies.s1.li3":
      "Optional browser live verification queries public CrossRef and OpenAlex endpoints directly and tags results with source: \"live-crossref\" or \"live-openalex\".",
    "policies.s2.h2": "2. Empirical Results Table & Methodology Rubric",
    "policies.s2.li1.title": "Unweighted & Weighted Means:",
    "policies.s2.li1.body":
      "Stated macro-averages must match sub-column means within ±0.02 percentage points. Multi-level benchmarks with unequal episode counts (such as GAIA Levels 1/2/3 with n = 53, 86, 26) must distinguish unweighted level averages from episode-weighted overall accuracy.",
    "policies.s2.li2.title": "Baseline Deltas:",
    "policies.s2.li2.body":
      "Stated Δ columns must equal method - baseline within ±0.02 percentage points.",
    "policies.s2.li3.title": "Boldface Claims:",
    "policies.s2.li3.body":
      "Bolded cells must achieve the true column maximum for higher-is-better metrics (accuracy) or minimum for lower-is-better metrics (latency, API cost).",
    "policies.s2.li4.title": "Statistical Rigor:",
    "policies.s2.li4.body":
      "Reporting ±0.00 variance across stochastic decoding runs (temperature > 0) or evaluating stochastic training with fewer than 3 seeds triggers a methodology warning.",
    "policies.s3.h2": "3. Privacy, BYOK Model Calls & sly_data Boundary",
    "policies.s3.li1.title": "Zero-Key Workbench:",
    "policies.s3.li1.body":
      "Manual citation checks, table audits, dossier edits, and Web Crypto SHA-256 attestations execute locally in your browser without sending data anywhere.",
    "policies.s3.li2.title": "BYOK Assistant:",
    "policies.s3.li2.part1": "When you configure a provider key in",
    "policies.s3.li2.part2":
      ", your chat messages and the public/dossier state returned by website_* tools are sent directly from your browser to your chosen LLM router.",
    "policies.s3.li3.title": "Local Private Vault (sly_data):",
    "policies.s3.li3.body":
      "Fields declared in sly-fields (manuscriptPrivateDraft and confidentialReviewerNote) remain isolated in local memory. Neither website_get_audit_state, nor bridge/bridge-actions.js, nor partner requests to ReproHub ever include raw private vault text.",
    "policies.s3.li4.title": "Cross-Origin Partner Consent:",
    "policies.s3.li4.body":
      "Calls to ReproHub Baseline Registry (https://reprohub-mesh.pages.dev/reprohub_network) display a consent card showing the target host and the first 140 characters of the request before any contact occurs.",
    "policies.s4.h2": "4. What CiteAudit Cannot Do",
    "policies.s4.p":
      "CiteAudit cannot parse uploaded PDF binaries, execute GPU model training jobs, modify external publisher registries, render editorial accept/reject decisions, or submit tickets on external sites without your interactive confirmation.",
  }),

  "zh-CN": Object.freeze({
    "index.pageTitle":
      "CiteAudit — 学术引文、表格算术与可复现性核查台",
    "policies.pageTitle":
      "核查准则与隐私边界 — CiteAudit 学术核查台",

    "header.brandSubtitle": "学术引文与实证表格核查台",
    "header.toggleAriaToZh": "切换语言为简体中文 (Switch to Simplified Chinese)",
    "header.toggleAriaToEn": "切换语言为英文 (Switch to English)",

    "nav.primaryAria": "主导航栏",
    "nav.secondaryAria": "次级导航栏",
    "nav.workbench": "核查工作台",
    "nav.vault": "私密草稿仓",
    "nav.dossier": "审查卷宗与签章",
    "nav.assistant": "智能体助手",
    "nav.policies": "核查准则与隐私",
    "nav.partner": "ReproHub 基准注册库",

    "hero.heading": "面向人工智能学术稿件的发表前确定性核查",
    "hero.lead":
      "核验 BibTeX 参考文献的 DOI 完整性与元数据漂移，复核实证结果表格的算术均值、基线差值（Δ）与粗体极值声明，联动 ReproHub 交叉核对权威基准记录，并签发 SHA-256 审查核查签章。",
    "hero.scopeAria": "核查范围与数据流向摘要",
    "hero.scopeTitle": "核查范围与数据流边界",
    "hero.scopeBody":
      "确定性引文与表格核查完全在浏览器本地运行，无需 API 密钥。当您使用 AI 智能体助手时，对话消息与公开页面/卷宗状态将发送至您所选的大模型服务商；私密 sly_data 草稿字段始终保留在本地内存中，绝不跨越工具或合作站点桥接传输。",

    "case.tabsAria": "预置学术稿件核查案例",
    "case.tabVision": "1. 视觉蒸馏 (CVPR)",
    "case.tabLlm": "2. 大模型推测路由 (ACL)",
    "case.tabAgent": "3. 网页智能体记忆 (ICLR)",
    "case.selectLabel": "待审稿件案例",
    "case.loadBtn": "加载案例",
    "case.linkedBenchmark": "关联 ReproHub 基准：",
    "case.pillSeeds": "报告随机种子数：{seeds}",
    "case.pillDecoding": "解码策略：{regime}",
    "case.pillErrorBars": "误差棒：{status}",
    "case.errorBarsReported": "已报告",
    "case.errorBarsOmitted": "未报告",
    "case.pillBaseline": "基线说明：{note}",

    "bib.heading": "参考文献与 DOI 核查器",
    "bib.sourceCurated": "数据源：本地权威核验索引",
    "bib.sourceLive": "数据源：CrossRef / OpenAlex 实时检索",
    "bib.sourceQuerying": "正在实时查询 CrossRef 与 OpenAlex…",
    "bib.inputLabel": "BibTeX 参考文献条目（可编辑 — 可粘贴自定义条目进行核验）",
    "bib.runDeterministicBtn": "执行确定性引文核查",
    "bib.runLiveBtn": "实时查询 CrossRef 与 OpenAlex",
    "bib.bannerClean":
      "全部 {total} 条 BibTeX 参考文献均已通过核验（{verified}/{total} 匹配）。",
    "bib.bannerWarning":
      "已核查 {total} 条 BibTeX 参考文献：{verified} 条通过验证，检出 {issues} 项元数据或 DOI 异常。",
    "bib.statusVerified": "DOI 与元数据已核实",
    "bib.statusInvalidDoi": "未注册或无效 DOI",
    "bib.statusDrift": "元数据漂移",
    "bib.statusUnindexed": "离线索引未收录",
    "bib.statusIncomplete": "条目字段缺失",
    "bib.untitled": "（无标题）",
    "bib.noVenue": "未注明期刊/会议",
    "bib.missing": "缺失",
    "bib.metaLine": "作者：{author} · DOI：{doi} · 核验通道：{source}",
    "bib.addToDossierBtn": "将引文问题加入审查卷宗",

    "table.heading": "表格算术与粗体标注核查引擎",
    "table.subtitle": "均值 · Δ 基线差值 · 极值粗体标注 · ±0.00 方差",
    "table.methodHeader": "方法 / 模型变体",
    "table.baselineSuffix": "{method} · 基线",
    "table.inputLabel":
      "可编辑竖线表格或 JSON 规范（使用 **...** 包裹粗体标注单元格）",
    "table.auditBtn": "核查表格算术与粗体标注",
    "table.updateBtn": "更新渲染表格",
    "table.bannerClean":
      "全部 {rows} 行结果表格数据均已通过算术均值、基线差值、粗体极值与方差核查。",
    "table.bannerWarning":
      "在 {rows} 行结果表格中共检出 {issues} 项定量算术或标注异常。",
    "table.emptyClean":
      "未检出算术均值、基线差值、粗体极值或随机采样零方差异常。",
    "table.addToDossierBtn": "将表格问题加入审查卷宗",

    "vault.headingPrefix": "私密草稿仓",
    "vault.headingSuffix": "外发隔离边界",
    "vault.draftLabel": "未发表稿件私密草稿节选",
    "vault.noteLabel": "领域主席 / 审稿人机密备忘",
    "vault.charCounter":
      "本地私密仓：{draftLen} 草稿字符 · {noteLen} 审稿备忘字符（0 字符暴露给工具或合作站点）",
    "vault.boundaryStatus":
      "数据外发隔离边界已激活 — 受保护的 sly-fields（manuscriptPrivateDraft、confidentialReviewerNote）与 website_get_audit_state、bridge/bridge-actions.js 及跨源 ReproHub 请求完全隔离。",

    "dossier.sectionAria": "审查卷宗与签名核查签章",
    "dossier.heading": "已核实审查卷宗",
    "dossier.versionLabel": "版本",
    "dossier.countSingle": "1 项核查记录",
    "dossier.countPlural": "{count} 项核查记录",
    "dossier.emptyHint":
      "当前审查卷宗为空。可从上方引文或表格核查结果一键添加、使用下方表单录入，或请 CiteAudit 智能体助手协助整理。",
    "dossier.removeBtn": "移除 {itemId}",
    "dossier.formHeading": "录入已核实核查问题",
    "dossier.categoryLabel": "问题类别",
    "dossier.severityLabel": "严重程度",
    "dossier.summaryLabel": "问题摘要（3–240 字符）",
    "dossier.summaryPlaceholder":
      "例如：ATPD-ResNet50 声称较基线提升 Δ +4.80%，实际差值应为 +4.20%",
    "dossier.evidenceLabel": "定量算术或 DOI 支撑证据（5–500 字符）",
    "dossier.evidencePlaceholder":
      "例如：报告值 79.40% 减去基线 75.20% 等于 +4.20%（高估 +0.60%）。",
    "dossier.addBtn": "添加至审查卷宗",

    "category.citation": "citation（引文与 DOI）",
    "category.arithmetic": "arithmetic（算术与差值）",
    "category.boldface": "boldface（粗体标注）",
    "category.methodology": "methodology（统计方法学）",
    "category.baseline_mismatch": "baseline_mismatch（基线偏差）",

    "severity.info": "info（提示）",
    "severity.warning": "warning（警告）",
    "severity.critical": "critical（严重）",

    "attestation.heading": "审查卷宗与 SHA-256 核查签章",
    "attestation.badge": "Web Crypto SHA-256 数字签章",
    "attestation.auditorLabel": "审阅人署名",
    "attestation.auditorPlaceholder": "例如：张伟 教授（领域主席第 4 组）",
    "attestation.manuscriptIdLabel": "稿件编号",
    "attestation.verdictLabel": "核查结论",
    "attestation.boundVersionLabel": "绑定卷宗状态版本",
    "attestation.sealBtn": "签发 SHA-256 核查签章",
    "attestation.certsHeading": "当前会话已签发证书",
    "attestation.emptyHint": "当前会话尚未签发任何 SHA-256 核查签章。",
    "attestation.sealedMeta": "签发日期 {date} · 绑定卷宗 v{version}",
    "attestation.signedBy":
      "审阅人署名：{auditor} · 已绑定 {count} 项已核实记录",

    "verdict.pass": "通过（Pass）— 核验无误，准予归档发布",
    "verdict.minor_revision": "小修（Minor Revision）— 需修正元数据或表格标注",
    "verdict.major_discrepancy":
      "重大偏差（Major Discrepancy）— 存在未解决的实证或引文完整性问题",

    "assistant.heading": "向 CiteAudit 助手提问",
    "assistant.intro":
      "我可以核查任意公开稿件案例的 BibTeX 引文与结果表格，委派统计方法学专家代理审查随机种子与方差报告，向 ReproHub 查询权威基准分数、复现算力估算或打开偏差工单窗口，管理您的审查卷宗，并为您准备待确认的 SHA-256 核查签章。",
    "assistant.notePart1":
      "您的对话消息及工具读取的公开页面/卷宗状态将发送至您在下方 AI 模型设置中所选的服务商。私密",
    "assistant.notePart2":
      "草稿仓文本始终保留在本地。每一项不可逆操作与每一次合作站点调用在执行前均需由您本人确认。",
    "assistant.statusConnecting":
      "正在连接智能体助手……若此提示持续显示，说明助手未能加载，您仍可直接使用页面上的各项核查工具。",
    "assistant.statusNeedsKey":
      "智能体助手需要配置 AI 服务商密钥，请在下方 AI 模型设置中添加。",
    "assistant.statusConnected": "智能体助手已连接至当前页面。",
    "assistant.statusError":
      "智能体助手未能加载，您仍可直接使用页面上的各项核查工具。",

    "footer.prefix":
      "CiteAudit 学术核查台 · 开放智能体网络（`citeaudit_network`）· 关联合作站点：",
    "footer.policies": "核查准则与隐私边界",

    "policies.brandSubtitle": "核查准则与隐私政策",
    "policies.navBack": "返回核查工作台",
    "policies.navAssistant": "向 CiteAudit 助手提问",
    "policies.h1": "CiteAudit 核查准则与数据外发策略",
    "policies.lead":
      "CiteAudit 为机器学习与人工智能系统学术稿件提供发表前确定性质量核查，并配备可选的自带密钥（BYOK）纯浏览器端多智能体助手。",
    "policies.s1.h2": "1. 参考文献与 DOI 核验规则",
    "policies.s1.li1":
      "每条 BibTeX 参考文献均须提供 title、author、year、booktitle/journal 以及符合 10.xxxx/... 语法规范的 DOI。",
    "policies.s1.li2":
      "离线确定性模式将参考文献与 CiteAudit 权威学术索引（`source: \"curated-index\"`）逐项比对，自动标记未注册占位符 DOI、发表年份漂移、作者列表替换以及预印本与正式期刊/会议不匹配等问题。",
    "policies.s1.li3":
      "可选的浏览器实时核验直接查询公开的 CrossRef 与 OpenAlex 接口，并将核验来源标记为 source: \"live-crossref\" 或 \"live-openalex\"。",
    "policies.s2.h2": "2. 实证结果表格与统计方法学准则",
    "policies.s2.li1.title": "非加权与加权均值：",
    "policies.s2.li1.body":
      "表格声称的宏平均（Macro-Avg）须与子列算术均值保持在 ±0.02 个百分点误差以内。对于子集样本量不等的多层级基准（如 GAIA Level 1/2/3，n = 53, 86, 26），必须严格区分非加权层级均值与按样本量加权的总体准确率。",
    "policies.s2.li2.title": "基线差值（Δ）：",
    "policies.s2.li2.body":
      "表格声称的 Δ 提升列须与“方法值 − 基线值”在 ±0.02 个百分点以内严格一致。",
    "policies.s2.li3.title": "粗体极值声明：",
    "policies.s2.li3.body":
      "加粗标注的单元格必须在对应列取得真实最优极值——越高越优指标（如准确率）取最大值，越低越优指标（如延迟、单任务 API 成本）取最小值。",
    "policies.s2.li4.title": "统计严谨性：",
    "policies.s2.li4.body":
      "在非零温度随机采样解码（temperature > 0）下报告 ±0.00 零方差，或在少于 3 个随机种子下评估随机训练过程，均会触发方法学警告。",
    "policies.s3.h2": "3. 隐私保护、BYOK 模型调用与 sly_data 隔离边界",
    "policies.s3.li1.title": "零密钥本地工作台：",
    "policies.s3.li1.body":
      "手动引文核查、表格算术审计、审查卷宗编辑以及 Web Crypto SHA-256 核查签章均在浏览器本地执行，不向任何外部服务器发送数据。",
    "policies.s3.li2.title": "BYOK 智能体助手：",
    "policies.s3.li2.part1": "当您在",
    "policies.s3.li2.part2":
      "中配置大模型服务商密钥后，您的对话消息以及 website_* 工具读取的公开案例与审查卷宗状态将直接由浏览器发送至您所选的模型路由服务。",
    "policies.s3.li3.title": "本地私密草稿仓（sly_data）：",
    "policies.s3.li3.body":
      "在 sly-fields 中声明的私密字段（manuscriptPrivateDraft 与 confidentialReviewerNote）严格隔离于本地内存。无论 website_get_audit_state、bridge/bridge-actions.js 还是发往 ReproHub 的跨站请求，均绝不包含任何原始私密草稿文本。",
    "policies.s3.li4.title": "跨源合作站点授权确认：",
    "policies.s3.li4.body":
      "每次调用 ReproHub 基准注册库（https://reprohub-mesh.pages.dev/reprohub_network）前，聊天界面均会弹出授权确认卡片，展示目标主机地址与请求前 140 个字符，经您同意后方才发起通信。",
    "policies.s4.h2": "4. CiteAudit 的能力边界（不支持的操作）",
    "policies.s4.p":
      "CiteAudit 无法解析上传的 PDF 二进制文件、无法运行 GPU 模型训练任务、无法修改外部出版商数据库、无法作出录用或拒稿决定，也不会在未经您交互确认的情况下在外部站点提交工单。",
  }),
});

/**
 * Localized UI display copy for the three pre-built cases when viewing in zh-CN.
 * Canonical data in AuditData.CASES and App.page.getState() remains untouched.
 */
export const CASE_UI_LOCALIZATION = Object.freeze({
  "zh-CN": Object.freeze({
    "case-vision-distill": Object.freeze({
      title: "面向视觉骨干网络的自适应词元剪枝蒸馏",
      venueTarget: "CVPR 2026 投稿赛道",
      summary:
        "视觉骨干蒸馏稿件，报告在 ImageNet-1k 上的 Top-1 准确率及 A100 推理延迟（对比 ResNet-50 基线）。",
      tableCaption:
        "表 1：ImageNet-1k 验证集 Top-1 准确率、相对 ResNet-50 基线的声称增益及 A100 延迟。",
      decodingRegime: "确定性评估 (crop=224, fp16)",
      baselineNote:
        "稿件报告 ResNet-50 基线 Top-1 为 75.20%（低于 ReproHub 权威 TorchVision V1 76.13% / V2 80.86%）。",
    }),
    "case-llm-routing": Object.freeze({
      title: "面向指令大模型的熵引导推测路由机制",
      venueTarget: "ACL 2026 主会赛道",
      summary:
        "指令模型推测路由稿件，报告 MMLU 四大类准确率、宏平均分数及 temperature=0.7 下的 3 种子采样标准差。",
      tableCaption:
        "表 2：MMLU 5-shot 分类准确率（%）、声称宏平均（Macro-Avg）及 temp=0.7 解码下的 3 种子标准差。",
      decodingRegime: "随机采样解码 (temp=0.7, top_p=0.9, 3 种子)",
      baselineNote:
        "稿件报告 Llama-3-8B 5-shot MMLU 基线为 65.10%（ReproHub 权威 5-shot 基线为 68.40%）。",
    }),
    "case-agent-bench": Object.freeze({
      title: "面向多步网页智能体的自反思记忆剪枝方法",
      venueTarget: "ICLR 2026 智能体赛道",
      summary:
        "多步工具智能体稿件，报告在 GAIA 验证集 Level 1/2/3（n=53, 86, 26）上的解决率及单任务平均 API 成本。",
      tableCaption:
        "表 3：GAIA 验证集各难度层级解决率（L1 n=53, L2 n=86, L3 n=26）、声称总体得分及单任务 API 成本。",
      decodingRegime: "贪婪解码 (temp=0.0) 配合实时网页工具重试",
      baselineNote:
        "将 GAIA Level 1/2/3（54.7%, 36.1%, 15.4%）按非加权均值（35.40%）汇总，而非 165 样本加权总体准确率（38.81%）。",
    }),
  }),
});

/**
 * Element ID -> dictionary key mapping for both real browsers and Node StubDocument.
 * Every entry matches the corresponding data-i18n attribute in index.html / policies.html.
 */
export const ID_TEXT_MAP = Object.freeze({
  // index.html
  "brand-subtitle": "header.brandSubtitle",
  "nav-workbench-link": "nav.workbench",
  "nav-vault-link": "nav.vault",
  "nav-dossier-link": "nav.dossier",
  "nav-assistant-link": "nav.assistant",
  "policies-page-link": "nav.policies",
  "reprohub-partner-link": "nav.partner",

  "page-main-heading": "hero.heading",
  "hero-lead-copy": "hero.lead",
  "policy-callout-heading": "hero.scopeTitle",
  "audit-policy-summary": "hero.scopeBody",

  "case-tab-vision": "case.tabVision",
  "case-tab-llm": "case.tabLlm",
  "case-tab-agent": "case.tabAgent",
  "case-select-label": "case.selectLabel",
  "load-case-btn": "case.loadBtn",
  "linked-benchmark-label": "case.linkedBenchmark",

  "bib-panel-heading": "bib.heading",
  "bibtex-input-label": "bib.inputLabel",
  "run-bib-check-btn": "bib.runDeterministicBtn",
  "run-live-bib-btn": "bib.runLiveBtn",

  "table-panel-heading": "table.heading",
  "table-panel-subtitle": "table.subtitle",
  "table-input-label": "table.inputLabel",
  "run-table-check-btn": "table.auditBtn",
  "apply-table-btn": "table.updateBtn",

  "vault-heading-prefix": "vault.headingPrefix",
  "vault-heading-suffix": "vault.headingSuffix",
  "private-draft-label-text": "vault.draftLabel",
  "reviewer-note-label-text": "vault.noteLabel",

  "dossier-panel-heading": "dossier.heading",
  "dossier-version-label": "dossier.versionLabel",
  "dossier-form-heading": "dossier.formHeading",
  "finding-category-label": "dossier.categoryLabel",
  "finding-severity-label": "dossier.severityLabel",
  "finding-summary-label": "dossier.summaryLabel",
  "finding-evidence-label": "dossier.evidenceLabel",
  "add-finding-submit-btn": "dossier.addBtn",

  "attestation-panel-heading": "attestation.heading",
  "attestation-panel-badge": "attestation.badge",
  "auditor-name-label": "attestation.auditorLabel",
  "manuscript-id-label": "attestation.manuscriptIdLabel",
  "verdict-label": "attestation.verdictLabel",
  "bound-version-label": "attestation.boundVersionLabel",
  "seal-attestation-btn": "attestation.sealBtn",
  "sealed-certs-heading": "attestation.certsHeading",

  "assistant-heading": "assistant.heading",
  "assistant-intro": "assistant.intro",
  "assistant-note-part1": "assistant.notePart1",
  "assistant-note-part2": "assistant.notePart2",
  "assistant-status": "assistant.statusConnecting",

  "footer-prefix": "footer.prefix",
  "footer-partner-link": "nav.partner",
  "footer-policies-link": "footer.policies",

  // policies.html
  "policies-brand-subtitle": "policies.brandSubtitle",
  "policies-nav-back": "policies.navBack",
  "policies-nav-assistant": "policies.navAssistant",
  "policies-h1": "policies.h1",
  "policies-lead": "policies.lead",
  "policies-s1-h2": "policies.s1.h2",
  "policies-s1-li1": "policies.s1.li1",
  "policies-s1-li2": "policies.s1.li2",
  "policies-s1-li3": "policies.s1.li3",
  "policies-s2-h2": "policies.s2.h2",
  "policies-s2-li1-title": "policies.s2.li1.title",
  "policies-s2-li1-body": "policies.s2.li1.body",
  "policies-s2-li2-title": "policies.s2.li2.title",
  "policies-s2-li2-body": "policies.s2.li2.body",
  "policies-s2-li3-title": "policies.s2.li3.title",
  "policies-s2-li3-body": "policies.s2.li3.body",
  "policies-s2-li4-title": "policies.s2.li4.title",
  "policies-s2-li4-body": "policies.s2.li4.body",
  "policies-s3-h2": "policies.s3.h2",
  "policies-s3-li1-title": "policies.s3.li1.title",
  "policies-s3-li1-body": "policies.s3.li1.body",
  "policies-s3-li2-title": "policies.s3.li2.title",
  "policies-s3-li2-part1": "policies.s3.li2.part1",
  "policies-assistant-inline-link": "nav.assistant",
  "policies-s3-li2-part2": "policies.s3.li2.part2",
  "policies-s3-li3-title": "policies.s3.li3.title",
  "policies-s3-li3-body": "policies.s3.li3.body",
  "policies-s3-li4-title": "policies.s3.li4.title",
  "policies-s3-li4-body": "policies.s3.li4.body",
  "policies-s4-h2": "policies.s4.h2",
  "policies-s4-p": "policies.s4.p",
});

export const ID_PLACEHOLDER_MAP = Object.freeze({
  "finding-summary-input": "dossier.summaryPlaceholder",
  "finding-evidence-input": "dossier.evidencePlaceholder",
  "auditor-name-input": "attestation.auditorPlaceholder",
});

export const ID_ARIA_LABEL_MAP = Object.freeze({
  "primary-nav": "nav.primaryAria",
  "secondary-nav": "nav.secondaryAria",
  "policy-callout-card": "hero.scopeAria",
  "case-tabs-group": "case.tabsAria",
  "dossier": "dossier.sectionAria",
});

let currentLanguage = DEFAULT_LANGUAGE;
const subscribers = new Set();
const boundToggleButtons = new WeakSet();

/**
 * Normalize an arbitrary language tag ("en", "zh", "zh-CN", "zh-Hans", etc.)
 * into "en" or "zh-CN", or null when unrecognized.
 */
export function normalizeLanguage(raw) {
  if (typeof raw !== "string") {
    return null;
  }
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) {
    return null;
  }
  if (
    cleaned === "zh" ||
    cleaned === "zh-cn" ||
    cleaned === "zh_cn" ||
    cleaned.startsWith("zh-hans")
  ) {
    return "zh-CN";
  }
  if (cleaned === "en" || cleaned.startsWith("en-") || cleaned.startsWith("en_")) {
    return "en";
  }
  return null;
}

function safeGetStorage(storageOverride) {
  if (storageOverride !== undefined) {
    return storageOverride;
  }
  try {
    if (typeof localStorage !== "undefined" && localStorage !== null) {
      return localStorage;
    }
  } catch {
    // Ignore SecurityError in sandboxed contexts
  }
  return null;
}

function safeReadSearch(searchOverride) {
  if (typeof searchOverride === "string") {
    return searchOverride;
  }
  try {
    if (typeof location !== "undefined" && typeof location.search === "string") {
      return location.search;
    }
    if (
      typeof window !== "undefined" &&
      window.location &&
      typeof window.location.search === "string"
    ) {
      return window.location.search;
    }
  } catch {
    // Ignore missing location in non-browser environments
  }
  return "";
}

/**
 * Detect initial language from ?lang= URL param or localStorage("openscholar_lang").
 * Defaults strictly to "en".
 */
export function detectInitialLanguage(options = {}) {
  const search = safeReadSearch(options.search);
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const fromUrl = normalizeLanguage(params.get("lang"));
      if (fromUrl) {
        return fromUrl;
      }
    } catch {
      // Ignore malformed query string
    }
  }

  const storage = safeGetStorage(options.storage);
  if (storage && typeof storage.getItem === "function") {
    try {
      const fromStorage = normalizeLanguage(storage.getItem(LANG_STORAGE_KEY));
      if (fromStorage) {
        return fromStorage;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  return DEFAULT_LANGUAGE;
}

export function getLanguage() {
  return currentLanguage;
}

/**
 * Translate a dictionary key with optional {placeholder} interpolation.
 */
export function t(key, vars = {}, lang = currentLanguage) {
  const active = lang === "zh-CN" ? "zh-CN" : "en";
  const table = TRANSLATIONS[active] || TRANSLATIONS.en;
  const template = Object.hasOwn(table, key)
    ? table[key]
    : Object.hasOwn(TRANSLATIONS.en, key)
      ? TRANSLATIONS.en[key]
      : key;

  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : match
  );
}

/**
 * Return localized UI display fields for a pre-built audit case without altering canonical state.
 */
export function localizeCaseDisplay(caseObj, lang = currentLanguage) {
  if (!caseObj || lang !== "zh-CN") {
    return {
      title: caseObj?.title || "",
      venueTarget: caseObj?.venueTarget || "",
      summary: caseObj?.summary || "",
      tableCaption: caseObj?.table?.caption || "",
      decodingRegime: caseObj?.protocol?.decodingRegime || "",
      baselineNote: caseObj?.protocol?.baselineNote || "",
    };
  }
  const zh = CASE_UI_LOCALIZATION["zh-CN"][caseObj.id];
  if (!zh) {
    return {
      title: caseObj.title || "",
      venueTarget: caseObj.venueTarget || "",
      summary: caseObj.summary || "",
      tableCaption: caseObj.table?.caption || "",
      decodingRegime: caseObj.protocol?.decodingRegime || "",
      baselineNote: caseObj.protocol?.baselineNote || "",
    };
  }
  return {
    title: zh.title,
    venueTarget: zh.venueTarget,
    summary: zh.summary,
    tableCaption: zh.tableCaption,
    decodingRegime: zh.decodingRegime,
    baselineNote: zh.baselineNote,
  };
}

function safeById(doc, id) {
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

function isRealDomDocument(doc) {
  return Boolean(doc && doc.nodeType === 9 && typeof doc.querySelectorAll === "function");
}

function syncToggleButtonState(doc, lang) {
  const btn = safeById(doc, "lang-toggle-btn");
  if (!btn) {
    return;
  }
  const isZh = lang === "zh-CN";
  btn.textContent = "EN | 简体中文";
  btn.className = isZh ? "lang-toggle-btn is-zh" : "lang-toggle-btn";
  if (typeof btn.setAttribute === "function") {
    btn.setAttribute("data-lang", lang);
    btn.setAttribute("aria-pressed", isZh ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      t(isZh ? "header.toggleAriaToEn" : "header.toggleAriaToZh", {}, lang)
    );
  }
}

function syncDocumentMetadataAndBeacon(doc, lang) {
  if (!doc) {
    return;
  }
  const htmlLang = lang === "zh-CN" ? "zh-CN" : "en";
  if (doc.documentElement) {
    doc.documentElement.lang = htmlLang;
    if (typeof doc.documentElement.setAttribute === "function") {
      doc.documentElement.setAttribute("lang", htmlLang);
    }
  }

  if (safeById(doc, "policies-h1")) {
    doc.title = t("policies.pageTitle", {}, lang);
  } else if (safeById(doc, "page-main-heading")) {
    doc.title = t("index.pageTitle", {}, lang);
  }

  const beacon =
    safeById(doc, "agent-beacon") ||
    (isRealDomDocument(doc) ? doc.querySelector("agent-web-beacon") : null);
  if (beacon && typeof beacon.setAttribute === "function") {
    beacon.setAttribute("lang", htmlLang);
  }
}

/**
 * Apply static translations to a document (supports both real browser DOM and StubDocument).
 */
export function applyStaticTranslations(doc, lang = currentLanguage) {
  if (!doc) {
    return;
  }
  const active = lang === "zh-CN" ? "zh-CN" : "en";

  syncDocumentMetadataAndBeacon(doc, active);
  syncToggleButtonState(doc, active);

  for (const [id, key] of Object.entries(ID_TEXT_MAP)) {
    const el = safeById(doc, id);
    if (el) {
      el.textContent = t(key, {}, active);
    }
  }

  for (const [id, key] of Object.entries(ID_PLACEHOLDER_MAP)) {
    const el = safeById(doc, id);
    if (el) {
      const text = t(key, {}, active);
      el.placeholder = text;
      if (typeof el.setAttribute === "function") {
        el.setAttribute("placeholder", text);
      }
    }
  }

  for (const [id, key] of Object.entries(ID_ARIA_LABEL_MAP)) {
    const el = safeById(doc, id);
    if (el && typeof el.setAttribute === "function") {
      el.setAttribute("aria-label", t(key, {}, active));
    }
  }

  // Real browser DOM also supports arbitrary [data-i18n*] elements directly
  if (isRealDomDocument(doc)) {
    for (const el of doc.querySelectorAll("[data-i18n]")) {
      const key = el.getAttribute("data-i18n");
      if (key) {
        el.textContent = t(key, {}, active);
      }
    }
    for (const el of doc.querySelectorAll("[data-i18n-placeholder]")) {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) {
        const text = t(key, {}, active);
        el.placeholder = text;
        el.setAttribute("placeholder", text);
      }
    }
    for (const el of doc.querySelectorAll("[data-i18n-aria-label]")) {
      const key = el.getAttribute("data-i18n-aria-label");
      if (key) {
        el.setAttribute("aria-label", t(key, {}, active));
      }
    }
  }
}

/**
 * Subscribe a callback (lang, doc) => void invoked whenever setLanguage runs.
 */
export function onLanguageChange(listener) {
  if (typeof listener === "function") {
    subscribers.add(listener);
  }
  return () => subscribers.delete(listener);
}

/**
 * Switch active UI language ("en" or "zh-CN"), persist to localStorage, update DOM &
 * <agent-web-beacon>, notify subscribers, and dispatch "openscholar:langchange".
 */
export function setLanguage(
  lang,
  doc = typeof document !== "undefined" ? document : null,
  options = {}
) {
  const normalized = normalizeLanguage(lang) || DEFAULT_LANGUAGE;
  currentLanguage = normalized;

  if (options.persist !== false) {
    const storage = safeGetStorage(options.storage);
    if (storage && typeof storage.setItem === "function") {
      try {
        storage.setItem(LANG_STORAGE_KEY, normalized);
      } catch {
        // Ignore quota / sandbox errors
      }
    }
  }

  if (doc) {
    bindLanguageToggle(doc);
    applyStaticTranslations(doc, normalized);
  }

  for (const listener of subscribers) {
    listener(normalized, doc);
  }

  if (
    typeof window !== "undefined" &&
    window !== null &&
    typeof window.dispatchEvent === "function" &&
    typeof CustomEvent === "function"
  ) {
    window.dispatchEvent(
      new CustomEvent(LANG_CHANGE_EVENT, { detail: { lang: normalized } })
    );
  }

  return normalized;
}

/**
 * Toggle between English ("en") and Simplified Chinese ("zh-CN").
 */
export function toggleLanguage(doc = typeof document !== "undefined" ? document : null) {
  const next = currentLanguage === "en" ? "zh-CN" : "en";
  return setLanguage(next, doc);
}

/**
 * Attach click handler to #lang-toggle-btn idempotently.
 */
export function bindLanguageToggle(doc = typeof document !== "undefined" ? document : null) {
  const btn = safeById(doc, "lang-toggle-btn");
  if (!btn || boundToggleButtons.has(btn) || typeof btn.addEventListener !== "function") {
    return;
  }
  boundToggleButtons.add(btn);
  btn.addEventListener("click", () => {
    toggleLanguage(doc);
  });
}

/**
 * Initialize i18n on page load. Keeps default English DOM untouched when initial language is "en".
 */
export function initI18n(doc = typeof document !== "undefined" ? document : null) {
  if (!doc) {
    return currentLanguage;
  }
  bindLanguageToggle(doc);

  if (typeof window === "undefined") {
    return currentLanguage;
  }

  const search = safeReadSearch();
  let explicitUrlLang = null;
  if (search) {
    try {
      explicitUrlLang = normalizeLanguage(new URLSearchParams(search).get("lang"));
    } catch {
      explicitUrlLang = null;
    }
  }

  const initial = detectInitialLanguage();
  if (initial === "zh-CN" || explicitUrlLang !== null) {
    return setLanguage(initial, doc);
  }

  currentLanguage = DEFAULT_LANGUAGE;
  syncDocumentMetadataAndBeacon(doc, DEFAULT_LANGUAGE);
  syncToggleButtonState(doc, DEFAULT_LANGUAGE);
  return currentLanguage;
}

if (typeof document !== "undefined") {
  initI18n(document);
}
