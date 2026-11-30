# OpenScholar Mesh

**[English](README.md) | [简体中文](README.zh-CN.md)**

**Cross-Origin Agentic Paper Verification, Reproducibility Registry & `<agent-web-beacon>` Community Component**  
*Built for [The Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) · Conforms to [Worldwide Agentic Web MVP Profile 0.3](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) · Bilingual UI (`English` / `简体中文`) · Licensed under Apache-2.0*

> **Live Deployments (HTTPS · Zero-Key Ready + BYOK Multi-Agent)**:
> - **Origin A — CiteAudit Scholarly Verifier**: [https://citeaudit-mesh.pages.dev/](https://citeaudit-mesh.pages.dev/) ([`.network.json`](https://citeaudit-mesh.pages.dev/citeaudit_network.network.json) · [`agent-manifest.json`](https://citeaudit-mesh.pages.dev/agent-manifest.json))
> - **Origin B — ReproHub Baseline Registry**: [https://reprohub-mesh.pages.dev/](https://reprohub-mesh.pages.dev/) ([`.network.json`](https://reprohub-mesh.pages.dev/reprohub_network.network.json) · [`agent-manifest.json`](https://reprohub-mesh.pages.dev/agent-manifest.json))

---

## Overview

Empirical AI and machine learning papers increasingly suffer from hallucinated citations, results-table arithmetic and boldface mistakes, and under-tuned baseline comparisons—while confidential review drafts cannot be uploaded to closed SaaS platforms and open scholarly registries cannot absorb per-visitor LLM API bills.

**OpenScholar Mesh** solves this as a **federated pair of independent, static Open Agentic Websites** hosted across two separate origins, accompanied by **`<agent-web-beacon>`**, a reusable zero-dependency Web Component built for the entire Open Agentic Web developer community:

1. **Origin A — CiteAudit Scholarly Verifier (`sites/citeaudit/`)**
   - **Zero-Key Deterministic Workbench**: Audits BibTeX citations and DOIs (curated reference index + optional live **CrossRef** & **OpenAlex** REST verification), checks results-table row means, baseline `Δ` deltas, column-direction boldface claims, and suspicious zero-variance (`±0.00`) stochastic metrics, manages a versioned **Audit Dossier**, and seals **Web Crypto SHA-256 Audit Attestations**—all immediately usable with **no LLM API key**.
   - **Two-Agent Neuro SAN Network (`citeaudit_network`)**: `citeaudit_assistant` (`front_man`, owns `website_*` actions, CRUSE charts/tables, and cross-origin calls) delegates statistical rigor checks (seed counts, error bars, split hygiene) to an internal specialist (`methodology_reviewer`) before consulting `ReproHub` after explicit visitor consent.
   - **Origin-Scoped `sly_data` Privacy Boundary**: Unpublished `manuscriptPrivateDraft` and `confidentialReviewerNote` stay strictly inside the local vault—never exposed to `get_audit_state`, `bridge-actions.js`, or cross-origin partner calls.

2. **Origin B — ReproHub Baseline Registry (`sites/reprohub/`)**
   - **Zero-Key Reproducibility Workbench**: Publishes 6 canonical ML/AI benchmark hyperparameter recipes across Vision (`ImageNet-1K ResNet-50 TorchVision v2`), LLM (`MMLU Llama-3-8B 5-shot`), Agentic Web (`GAIA Validation`), NLP (`GLUE DeBERTa-v3`), Software Engineering (`SWE-bench Verified`), and Time Series (`ETTh1 PatchTST`), paired with a deterministic **GPU VRAM & Multi-Seed Cloud Cost Estimator**.
   - **Bidirectional Action Bridge (Shared Reads + Windowed Cross-Site Write)**: Shares three stateless `read` actions (`get_reprohub_state`, `search_baselines`, `estimate_repro_compute`) with `"*"` inside a sandboxed iframe, plus an origin-scoped cross-site `irreversible` write (`open_discrepancy_ticket`, `confirmsInWindow: true`, restricted strictly to `CiteAudit`'s origin) that opens `ReproHub`'s own confirmation window so contributor PII never passes through `CiteAudit` or the LLM.

3. **Community Package — `<agent-web-beacon>` (`packages/agent-web-beacon/`)**
   - Drop-in, zero-dependency, Shadow-DOM Web Component that any Open Agentic Web builder can add to their site in **two lines of HTML**:
     ```html
     <script type="module" src="./vendor/agent-web-beacon.js"></script>
     <agent-web-beacon manifest="./agent-manifest.json"></agent-web-beacon>
     ```
   - Opens an accessible slide-over inspector auditing the host site's `agent-manifest.json`, resolved `.network.json` agent topology, `read`/`write`/`irreversible` action gates, live CORS & `.well-known/` headers, `sly_data` boundary declarations, and copyable `.hocon` + `allowed_peers` linking snippets.

---

## Architecture

```mermaid
flowchart LR
    subgraph OriginA["Origin A: CiteAudit (citeaudit_network)"]
        PageA["Deterministic Audit Workbench\n(BibTeX/DOI + Table Math + SHA-256 Seal)"]
        FrontA["citeaudit_assistant (front_man)"]
        SpecA["methodology_reviewer (specialist)"]
        SlyA["Local Vault (sly_data)\nPrivate Draft Never Exported"]
        BridgeA["Action Bridge (bridge/)\n2 Public Reads (*)"]
        FrontA -->|Plain request| SpecA
        FrontA <-->|Shared App.page| PageA
    end

    subgraph OriginB["Origin B: ReproHub (reprohub_network)"]
        PageB["Benchmark Recipes & GPU Cost Workbench"]
        FrontB["reprohub_assistant (front_man)"]
        BridgeB["Action Bridge + ticket-window.js\n3 Public Reads (*) + 1 Windowed Write"]
        FrontB <-->|Shared App.page| PageB
    end

    Beacon["<agent-web-beacon>\n2-Line Community Inspector"]

    FrontA ==>|"Visitor Consent Card (<140 chars)\nSandboxed Read / ReproHub Window Write"| BridgeB
    FrontB ==>|"Visitor Consent Card\nSandboxed Table Read"| BridgeA
    Beacon -.-> OriginA
    Beacon -.-> OriginB
```

See [`docs/architecture.md`](docs/architecture.md) for the complete security, privacy, and MVP Profile 0.3 conformance mapping.

---

## Screenshots

| CiteAudit Scholarly Workbench (Zero-Key) | Deterministic Citation & Table Math Findings |
| --- | --- |
| ![CiteAudit Workbench](docs/screenshots/01-citeaudit-workbench.png) | ![CiteAudit Findings](docs/screenshots/02-citeaudit-findings-and-vault.png) |

| `<agent-web-beacon>` Slide-Over Inspector | Cross-Origin Consent Card (`CiteAudit` → `ReproHub`) |
| --- | --- |
| ![Agent Web Beacon Inspector](docs/screenshots/03-agent-web-beacon-inspector.png) | ![Cross-Origin Consent Card](docs/screenshots/04-cross-origin-consent-and-live-turn.png) |

### ReproHub Baseline & Multi-Seed GPU Compute Registry (Origin B)
![ReproHub Workbench](docs/screenshots/05-reprohub-workbench.png)

---

## Repository Layout

```text
openscholar-mesh/
├── packages/
│   └── agent-web-beacon/        # Reusable <agent-web-beacon> Web Component + 15 Node tests
├── sites/
│   ├── citeaudit/               # Origin A: CiteAudit Scholarly Verifier (2-agent network + 21 tests)
│   └── reprohub/                # Origin B: ReproHub Baseline Registry (read/write bridge + 22 tests)
├── tests/
│   └── federation/              # Bidirectional cross-origin federation suite (10 tests, L1–L11 invariants)
├── tools/
│   ├── agentify-website/        # Official build_network.mjs, serve_site.mjs, check_partner.mjs & runtime
│   ├── sync-beacon.mjs          # Syncs <agent-web-beacon> into both standalone static site roots
│   └── switch-origins.mjs       # Switches peer URLs between local loopback and production HTTPS
└── docs/
    ├── screenshots/             # High-resolution browser screenshots for documentation & Devpost
    ├── architecture.md          # Detailed technical & trust-boundary architecture
    ├── devpost_submission.md    # Hackathon submission overview & AI transparency disclosure
    ├── video_script_storyboard.md # < 2 min browser demo narration & recording storyboard
    └── community_pr_guide.md    # Directory listing rows for cognizant-ai-labs/agentic-web
```

---

## Quickstart (Local Multi-Origin Federation)

Requires **Node.js 22+** (zero `npm install` dependencies needed—everything runs on standard Node.js 22 and browser ES modules).

### 1. Validate Published Networks & Run All Automated Tests

```bash
npm run check
npm test
```

- `npm run check` verifies byte-identical `<agent-web-beacon>` vendor bundles and runs `build_network.mjs --check` against both `CiteAudit` and `ReproHub` (**0 errors, 0 warnings**).
- `npm test` runs all 4 test suites: `<agent-web-beacon>`, `CiteAudit`, `ReproHub`, and bidirectional cross-origin `federation.test.mjs`.

### 2. Serve Both Sites Locally on Distinct Hostnames

To isolate browser BYOK cookies across origins during local testing (per `skills/agentify-website/references/linking.md`), serve **CiteAudit** on `127.0.0.1:8080` and **ReproHub** on `localhost:8081` in two terminals:

```bash
# Terminal 1 — Origin A (CiteAudit) -> http://127.0.0.1:8080/
npm run serve:citeaudit

# Terminal 2 — Origin B (ReproHub)  -> http://localhost:8081/
npm run serve:reprohub
```

### 3. Verify Live Cross-Origin Interoperability (`check_partner.mjs`)

With both local servers running, verify partner reachability, CORS headers, and bridge contracts in both directions:

```bash
node tools/agentify-website/scripts/check_partner.mjs http://localhost:8081/reprohub_network --origin http://127.0.0.1:8080
node tools/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8080/citeaudit_network --origin http://localhost:8081
```

### 4. Try With Your Own LLM Key (BYOK)

1. Open `http://127.0.0.1:8080/` (`CiteAudit`) or `http://localhost:8081/` (`ReproHub`).
2. Use the deterministic verifiers immediately with **no key**, or scroll to **Ask CiteAudit / Ask ReproHub** → expand **⚙ AI model settings**.
3. Paste a [Mozilla Otari](https://otari.ai) key (`alibaba/qwen3.8-flash` default), select **Connect with Otari** / **Connect with OpenRouter** (OAuth PKCE), or choose OpenAI / Google Gemini, then click **Save and start**.
4. *(Local loopback tip)*: Because loopback hosts mirror saved profiles into a host cookie across ports, use a low-limit key locally, then click **Delete setup** under **Advanced settings (optional)** and close the tab when finished. Hosted HTTPS origins isolate keys strictly in origin-scoped `localStorage`.

---

## Deploying to Production HTTPS (Cloudflare Pages)

1. Switch peer URLs from local loopback to your two HTTPS origins and rebuild all published artifacts:
   ```bash
   node tools/switch-origins.mjs prod https://citeaudit-mesh.pages.dev https://reprohub-mesh.pages.dev
   npm run check && npm test
   ```
2. Create **two free Cloudflare Pages static projects** connected to this repository:
   - **Project 1 (`CiteAudit`)**: Root directory = `sites/citeaudit`, Build command = *(none / blank)*, Output directory = `.`
   - **Project 2 (`ReproHub`)**: Root directory = `sites/reprohub`, Build command = *(none / blank)*, Output directory = `.`
   - Each site's `_headers` file automatically configures `Access-Control-Allow-Origin: *` on public agent/discovery artifacts and strict `Content-Security-Policy` on `/runtime/sandbox-worker.js` while keeping `/bridge/action-bridge.html` frameable.
3. Verify the live HTTPS deployments with `check_partner.mjs`:
   ```bash
   node tools/agentify-website/scripts/check_partner.mjs https://reprohub-mesh.pages.dev/reprohub_network --origin https://citeaudit-mesh.pages.dev
   node tools/agentify-website/scripts/check_partner.mjs https://citeaudit-mesh.pages.dev/citeaudit_network --origin https://reprohub-mesh.pages.dev
   ```

*(To switch back to local loopback testing at any time, run `node tools/switch-origins.mjs local`.)*

---

## Known Runtime & Static Architecture Boundaries

In accordance with the `agentify-website` transparency guidelines:
- Both sites are static bundles shipping unmodified copies of the `agentify-website` browser runtime (`Apache-2.0`).
- Local `write` actions execute immediately without a modal so workspace staging stays fluid (each `write` tool requires explicit visitor intent); all `irreversible` actions enforce browser confirmation dialogs (`CiteAudit` / `ReproHub`) or origin-isolated confirmation windows (`ticket-window.js`).
- Cross-origin partner networks execute in the caller's browser on the caller's active LLM router and model (max 4 partner calls per message, 1 per partner, 90 s turn budget) after explicit consent on a card displaying the first 140 characters of the request.
- Published `.network.json` definitions and instructions are public by design; visitor LLM keys remain in browser storage and are sent solely to the visitor's chosen LLM router.

---

## AI-Assisted Development & License

Developed by a solo entrant using an AI-assisted ("vibe coding") workflow powered by Google Gemini coding agents alongside the official `cognizant-ai-labs/agentic-web` `agentify-website` skill and validation scripts, with human direction, verification, deployment, and live narration. Released under the [Apache License 2.0](LICENSE).
