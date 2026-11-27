# OpenScholar Mesh — Technical Architecture & Security Model

**[English](architecture.md) | [简体中文](architecture.zh-CN.md)**

> **Specification Conformance**: [Minimum Viable Specification for a Worldwide Agentic Web (MVP Profile 0.3)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)

## 1. Problem Statement & System Overview

Empirical AI and machine learning manuscripts increasingly suffer from three subtle failure modes that evade casual peer review:
1. **Hallucinated or Drifted Citations**: Fabricated DOIs, mismatched publication years, or misattributed authors generated during drafting.
2. **Results Table Arithmetic & Boldface Errors**: Incorrect macro-averages across sub-benchmarks, overstated `Δ` improvements over baselines, bolded "best" numbers that are not optimal, and suspicious zero-variance (`±0.00`) claims under stochastic decoding.
3. **Under-Tuned or Unfair Baselines**: Comparing a newly proposed method against a baseline reported several percentage points below its canonical published recipe, or omitting compute/VRAM constraints.

**OpenScholar Mesh** addresses these three failure modes as a **federated pair of independent, static Open Agentic Websites** hosted on separate origins, accompanied by **`<agent-web-beacon>`**, a zero-dependency Web Component built for the broader Open Agentic Web developer community.

```mermaid
flowchart TB
    subgraph Browser["Visitor's Web Browser (Zero Application Backend)"]
        Router["Visitor-Selected LLM Router (BYOK)\nMozilla Otari (alibaba/qwen3.8-flash) · OpenRouter · OpenAI · Gemini"]

        subgraph OriginA["Origin A — CiteAudit Scholarly Verifier"]
            UI_A["Deterministic Workbench (No Key Needed)\nBibTeX/DOI Verifier · Table Arithmetic & Boldface Engine · SHA-256 Attestation"]
            FrontA["Front Agent: citeaudit_assistant\nOwns website_* tools, CRUSE charts/tables, peer handoff"]
            SpecA["Internal Specialist: methodology_reviewer\nStatistical rigor, seed counts, variance & leakage rubric"]
            VaultA["Origin-Scoped Private Context (sly_data)\nmanuscriptPrivateDraft · confidentialReviewerNote"]
            BridgeA["CiteAudit Action Bridge\nShares get_audit_state & check_results_table (read)"]
            FrontA -->|"Plain request delegation"| SpecA
            FrontA <-->|"Shared App.page"| UI_A
        end

        subgraph OriginB["Origin B — ReproHub Baseline Registry"]
            UI_B["Deterministic Workbench (No Key Needed)\n6 Canonical Benchmark Recipes · GPU VRAM & Cost Estimator"]
            FrontB["Front Agent: reprohub_assistant\nOwns website_* tools, CRUSE views, peer handoff"]
            BridgeB["ReproHub Action Bridge\nShares 3 public reads (*) + open_discrepancy_ticket (windowed write)"]
            WinB["Origin-Isolated Confirmation Window (ticket-window.js)\nVisitor types contact details on ReproHub; returns ticket code only"]
            FrontB <-->|"Shared App.page"| UI_B
            BridgeB --> WinB
        end

        Beacon["<agent-web-beacon> Community Web Component\nLive Manifest/HOCON Topology · Action Safety · CORS Audit · Link Snippets"]
    end

    FrontA ==>|"1. Visitor Consent Card (<140 chars)\n2. Sandboxed iframe read / ReproHub window write"| BridgeB
    FrontB ==>|"Visitor Consent Card -> Sandboxed iframe read"| BridgeA
    FrontA -.->|"Bearer key ONLY to chosen router"| Router
    FrontB -.->|"Inherits caller router & model"| Router
    UI_A -->|"Optional live DOI lookup"| PublicAPI["CrossRef & OpenAlex Public REST APIs"]
    Beacon -.->|"Mounted in header of both sites"| OriginA
    Beacon -.->|"Mounted in header of both sites"| OriginB
```

---

## 2. Mapping to the Three Core Tenets (MVP Profile 0.3)

### Tenet One — Common Multi-Agent Representation
- **Declarative, Data-Only Graphs**: Both `citeaudit_network.hocon` and `reprohub_network.hocon` compile via `build_network.mjs` into resolved, self-contained JSON network artifacts (`citeaudit_network.network.json` and `reprohub_network.network.json`) with zero server-side includes or environment substitutions.
- **Two-Agent Internal Delegation (`MVP Spec §6`)**: `CiteAudit` publishes a two-agent network:
  - `citeaudit_assistant` (`front_man`): Orchestrates grounded `website_*` actions, CRUSE interactive tables/charts, and cross-origin calls.
  - `methodology_reviewer`: Internal specialist dedicated to statistical methodology criteria (random seed adequacy, stochastic variance reporting, error bars, and train-test split hygiene), invoked via single-string `request` delegation (avoiding AAOSA double-turn overhead) while keeping per-call prompt + tool schemas strictly below the `16,000`-character budget.

### Tenet Two — Browser Execution & Cross-Origin Composition
- **Unmodified Reference Runtime**: Both sites ship byte-for-byte copies of the official `agentify-website` browser runtime (`runtime/`), verified automatically in `tests/federation/federation.test.mjs` (`F1 / L8`).
- **Single Source of Business Rules (`App.page`)**: Native HTML buttons/forms and `site-actions.js` call the exact same `App.page` methods. Validation failures return `{ ok: false, reason, field }` rather than throwing exceptions, preserving clean distinction between deterministic refusals and `unknown` transport outcomes.
- **Effect Classification & Optimistic Concurrency (`version`)**:
  - `read` actions inspect state, verify citations, check table arithmetic, search baselines, and estimate GPU compute without side effects.
  - `write` actions stage findings or reproduction configs in visible workspaces, incrementing a monotonic `version` counter (`only when the visitor asks`).
  - `irreversible` actions (`issue_audit_attestation`, `submit_repro_receipt`) enforce `expectedVersion`, run a read-only pre-check inside `AssistantMount.reviewDetails` before opening any modal, and bind execution to explicit visitor confirmation.
- **Bidirectional Cross-Origin Bridge (Reads + Windowed Write)**:
  - **Shared Reads**: `CiteAudit` and `ReproHub` expose stateless, DOMParser/Trusted-Types-safe read actions via `bridge/bridge-actions.js` inside sandboxed hidden iframes (`allow-scripts allow-same-origin`).
  - **Shared Cross-Origin Write (`open_discrepancy_ticket`)**: When `CiteAudit` detects an under-reported baseline against `ReproHub`, `ReproHub`'s `bridge/ticket-window.js` (`confirmsInWindow: true`, `callerOrigins` restricted strictly to `CiteAudit`'s exact origin — never `"*"`) opens `ReproHub`'s own top-level confirmation window. The visitor enters their name and email directly on `ReproHub`; `CiteAudit` and the LLM receive back only `{ ok: true, ticketCode, benchmarkId, canonicalScore, claimedScore, gap }`.

### Tenet Three — Pluggable Inference & Zero-Key Utility
- **Zero-Key First**: Every deterministic verifier (BibTeX/DOI checking, table mean/delta/boldface auditing, SHA-256 Web Crypto attestation, benchmark comparison, GPU VRAM/cost estimation, and `<agent-web-beacon>` inspection) works immediately on page load with **no LLM API key**.
- **BYOK Freedom**: Visitors can connect **Mozilla Otari** (`https://api.otari.ai/api/v1`, default model `alibaba/qwen3.8-flash`, including OAuth PKCE *Connect with Otari* and automatic EU gateway routing), **OpenRouter** (OAuth PKCE), **OpenAI**, or **Google Gemini**.
- **Router Inheritance**: When `CiteAudit` loads `ReproHub`'s network (or vice versa), the peer network runs locally in the caller's browser using the caller's active router, model override, and step limit. The visitor's API key is never transmitted to any peer origin.

---

## 3. Security, Privacy & Trust Boundaries

| Boundary | Enforcement Mechanism | Verification |
| --- | --- | --- |
| **Origin Whitelisting** | `peer_policy.mode = "closed"` on both sites; unlisted origins fail closed before network fetch | `federation.test.mjs` (`F6`) |
| **Consent Before Contact** | Interactive consent card displays partner label, host, and first 140 chars of request; declining sends zero HTTP requests to peer | `federation.test.mjs` (`F3`, `F4`) |
| **Private Context (`sly_data`)** | Unpublished `manuscriptPrivateDraft` & `confidentialReviewerNote` stay in local vault; `sly_data` is empty across origins and excluded from `get_audit_state` & `bridge-actions.js` | `citeaudit/tests/agentified.test.mjs` & `federation.test.mjs` (`F3`) |
| **Cross-Site PII Isolation** | `open_discrepancy_ticket` collects reporter contact details inside `ReproHub`'s own window (`confirmsInWindow: true`) and never echoes PII in tool results | `reprohub/tests/agentified.test.mjs` |
| **Trusted Types & Worker CSP** | Zero unsafe `innerHTML` in `<agent-web-beacon>`; `DOMParser` wrapped with `trustedHtml`; `/runtime/sandbox-worker.js` served with `default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` | `_headers` + `beacon.test.mjs` |
| **Callback Loop Prevention** | Runtime suppresses reverse handoff tool when target origin is already in active call chain | `federation.test.mjs` (`F3`) |

---

## 4. Reusable Community Contribution: `<agent-web-beacon>`

Located in [`packages/agent-web-beacon/`](../packages/agent-web-beacon/), `<agent-web-beacon>` is a standalone, zero-dependency Web Component that any Open Agentic Web publisher can add to their site with two lines of HTML:

```html
<script type="module" src="./vendor/agent-web-beacon.js"></script>
<agent-web-beacon manifest="./agent-manifest.json"></agent-web-beacon>
```

It provides visitors, judges, and peer developers with an instant, keyless slide-over inspector auditing the site's `agent-manifest.json`, resolved `.network.json` graph, local vs. bridge capabilities, live CORS/discovery headers, `sly_data` boundary declarations, and ready-to-paste `.hocon` + `allowed_peers` linking snippets.
