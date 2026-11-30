# Devpost Submission Copy & AI Usage Transparency Disclosure

> Copy and paste the sections below into the **"Enter a Submission"** form at `https://cognizant-agenticweb.devpost.com/` after deploying both sites to Cloudflare Pages and uploading your `< 2 min` demonstration video to YouTube.

---

## Project Name
**OpenScholar Mesh — Cross-Origin Agentic Paper Audit, Reproducibility Registry & `<agent-web-beacon>`**

## Elevator Pitch (Tagline)
Two federated, browser-native Open Agentic Websites (`CiteAudit` & `ReproHub`) that verify scholarly citations, table arithmetic, and ML baseline claims across origins with zero backend LLM cost—plus `<agent-web-beacon>`, a 2-line community inspector component.

---

## Project Story / Full Description (Markdown for Devpost)

### Inspiration
Empirical AI and machine learning papers increasingly contain subtle errors that slip past manual review: hallucinated or drifted BibTeX DOIs, macro-average and delta (`Δ`) arithmetic mistakes in results tables, mis-bolded "best" metrics, and baselines reported several points below canonical recipes. At the same time, authors and reviewers cannot paste unpublished manuscript drafts into closed, centralized SaaS platforms—nor can volunteer academic registries afford to pay per-visitor LLM API bills.

The **Open Agentic Web** solves both problems structurally: declarative Neuro SAN agent networks execute locally in the visitor's browser on the visitor's own chosen LLM router (such as Mozilla Otari), keep confidential context inside origin-scoped `sly_data`, and compose across independent origins only after explicit user consent.

### What It Does
**OpenScholar Mesh** delivers three open-source building blocks conforming to **MVP Profile 0.3**:

1. **Origin A — CiteAudit Scholarly Verifier (`citeaudit_network`)**
   - **Zero-Key Deterministic Workbench**: Without entering any API key, visitors can load three curated AI paper audit cases—or paste custom BibTeX and results tables—to verify DOIs/metadata (with optional live CrossRef & OpenAlex lookups), catch row-mean and `Δ` baseline calculation errors, detect non-optimal bolded cells and zero-variance (`±0.00`) stochastic claims, stage findings in a versioned **Audit Dossier**, and seal a **Web Crypto SHA-256 Audit Attestation**.
   - **Two-Agent Grounded Network**: `citeaudit_assistant` (`front_man`) owns local `website_*` tools, renders CRUSE visual summaries, and delegates statistical rigor checks (seed counts, error bars, split hygiene) to an internal specialist agent (`methodology_reviewer`) before consulting `ReproHub` across origins.
   - **Local Private Context (`sly_data`) Vault**: Unpublished manuscript draft text and confidential reviewer notes remain strictly local and are excluded from state reads, bridge exports, and cross-origin partner requests.

2. **Origin B — ReproHub Baseline Registry (`reprohub_network`)**
   - **Zero-Key Reproducibility Workbench**: Publishes six canonical ML/AI benchmark recipes across Vision (`ImageNet-1K ResNet-50 TorchVision v2`), LLM (`MMLU Llama-3-8B 5-shot`), Agentic Web (`GAIA Validation`), NLP (`GLUE DeBERTa-v3`), Software Engineering (`SWE-bench Verified`), and Time Series (`ETTh1 PatchTST`), paired with a deterministic **GPU VRAM & Multi-Seed Cloud Cost Estimator**.
   - **Bidirectional Action Bridge (Shared Reads + Windowed Cross-Site Write)**: Exposes three stateless `read` actions (`get_reprohub_state`, `search_baselines`, `estimate_repro_compute`) to any peer via a sandboxed iframe, plus an origin-scoped cross-site `irreversible` action (`open_discrepancy_ticket`, `confirmsInWindow: true`) restricted exclusively to `CiteAudit`'s origin. When a baseline discrepancy is found, `ReproHub` opens its own confirmation window where the visitor enters contributor details directly on `ReproHub`, returning only a ticket reference (`RH-...`) to `CiteAudit`.

3. **Community Component — `<agent-web-beacon>`**
   - A standalone, zero-dependency, Shadow-DOM Web Component (`packages/agent-web-beacon/agent-web-beacon.js`) that any Open Agentic Web builder can embed on their site with two lines of HTML.
   - Provides a live slide-over inspector showing the site's parsed `agent-manifest.json` and `.network.json` topology, `read`/`write`/`irreversible` action safety gates, live CORS & `.well-known/` header checks, `sly_data` boundary declarations, and ready-to-copy `.hocon` + `allowed_peers` snippets for peer developers.

### How It Was Built
- **Standards-First Web Stack**: Pure HTML5, Vanilla CSS, ES Modules, JSON Schema, Web Crypto (`SHA-256`), `DOMParser` with Trusted Types (`agentify-website` policy), and unmodified copies of the official `agentify-website` browser runtime (`Apache-2.0`).
- **Declarative Multi-Agent Networks**: Authored in Neuro SAN HOCON (`citeaudit_network.hocon` and `reprohub_network.hocon`) and compiled/validated via `build_network.mjs` with zero errors and zero warnings (`CALL_BUDGET <= 16,000` characters).
- **Pluggable Inference**: Configured by default for **Mozilla Otari** (`https://api.otari.ai/api/v1` with `alibaba/qwen3.8-flash` and OAuth PKCE *Connect with Otari*), while supporting OpenRouter PKCE, OpenAI, and Google Gemini via browser BYOK.
- **Static Cross-Origin Hosting**: Deployed as two separate root-domain Cloudflare Pages static sites with strict `_headers` (`Access-Control-Allow-Origin: *` on public agent/discovery artifacts and `default-src 'none'; script-src blob:` CSP on `/runtime/sandbox-worker.js`), plus A2A Agent Cards at `/.well-known/agent-card.json`.

### Verification & Testing
- Verified with `build_network.mjs --check` (0 errors, 0 warnings on both sites) and `check_partner.mjs` across live HTTPS origins (`https://citeaudit-mesh.pages.dev` ↔ `https://reprohub-mesh.pages.dev`) in both directions.
- 73 automated Node.js 22 tests covering `<agent-web-beacon>`, `CiteAudit` actions/dialogs/refusals/`sly_data` non-leakage, `ReproHub` actions/compute OOM refusals/bridge exact-caller rules, bilingual (`English` / `简体中文`) i18n parity, bidirectional cross-origin federation (`L1`–`L11`), and headless Chrome end-to-end verification.

### AI-Assisted Development Disclosure
In the spirit of open engineering transparency: this project was conceived, directed, reviewed, deployed, and demonstrated by the solo entrant using an AI-assisted ("vibe coding") workflow powered by Google Gemini coding agents alongside the official `cognizant-ai-labs/agentic-web` `agentify-website` skill and validation scripts. All architectural choices, cross-origin security boundaries, test suites, live deployments, and demonstration narration were verified and approved by the entrant.

---

## Built With (Devpost Tags)
`javascript`, `html5`, `css3`, `web-components`, `neuro-san`, `hocon`, `otari`, `mcp`, `a2a`, `cloudflare-pages`, `open-agentic-web`

## Try It Out Links
- **CiteAudit Scholarly Verifier (Origin A)**: `https://citeaudit-mesh.pages.dev/`
- **ReproHub Baseline Registry (Origin B)**: `https://reprohub-mesh.pages.dev/`
- **GitHub Repository (Apache-2.0)**: `https://github.com/Maybe2325/openscholar-mesh`
