# ReproHub Baseline Registry (`sites/reprohub`)

**ReproHub** is an open agentic website (Worldwide Agentic Web **MVP Profile 0.3**) that pairs a standalone zero-key ML reproducibility workbench with a grounded in-browser Neuro SAN assistant (`reprohub_network`) and a cross-origin action bridge linked to **CiteAudit Scholarly Verifier**. Both the web UI (`EN | 简体中文` header toggle) and the embedded assistant support **English** and **Simplified Chinese (`zh-CN`)** seamlessly.

## Running Locally

From the `openscholar-mesh` repository root (`Node.js >= 22`):

```shell
# Serve ReproHub on localhost:8081 (sends required CORS and worker CSP headers)
node tools/agentify-website/scripts/serve_site.mjs sites/reprohub --port 8081 --open-as localhost
```

When running both linked sites on one machine, serve **CiteAudit** on `127.0.0.1:8080` and **ReproHub** on `localhost:8081` so browser cookies (including local BYOK setup cookies) stay isolated by hostname:

```shell
node tools/agentify-website/scripts/serve_site.mjs sites/citeaudit --port 8080 --open-as 127.0.0.1
node tools/agentify-website/scripts/serve_site.mjs sites/reprohub --port 8081 --open-as localhost
```

## Privacy & BYOK Model Calls

- The standalone Baseline Explorer, Claimed Score Auditor, Multi-Seed Compute Estimator, and Reproduction Plan Workspace run locally in your browser with **zero API key required**.
- When you use the embedded **Ask ReproHub** assistant, your chat messages and the page data read by `website_*` tools are sent directly from your browser to the LLM provider you configure in **⚙ AI model settings**.
- On `localhost` and `127.0.0.1`, the browser runtime also stores saved BYOK setups in a local cookie for convenience across ports. Use a low-limit key for local testing; afterwards, open **⚙ AI model settings → Advanced settings → Delete setup** and close the browser tab.

## Network, Actions & Cross-Origin Bridge

- **Network URL:** `http://localhost:8081/reprohub_network` (front agent: `reprohub_assistant`)
- **Page-local actions (`site-actions.js`, `availability: "local-only"`):**
  - `get_reprohub_state` (`read`) — Returns all 6 canonical benchmark recipes, GPU tier rates, the visitor's active Reproduction Plan + `version`, this visitor's session receipts (never third-party contributor PII), and `pageFacts`.
  - `search_baselines` (`read`) — Filters benchmarks by `domain`, `maxVramGb`, or `benchmarkId`, and computes exact score deltas and methodology pitfall flags when `claimedScore` is supplied.
  - `estimate_repro_compute` (`read`) — Deterministically computes GPU-hours, VRAM fit vs OOM refusal, wall-clock duration, and cloud USD estimates across `a100_80gb`, `h100_80gb`, and `rtx4090_24gb`.
  - `stage_repro_config` (`write`) — Adds/updates `{ benchmarkId, seeds, gpuTier }` in the visible Reproduction Plan (refusing OOM tiers where `tierVram < minVramGb`) and increments `version`.
  - `remove_staged_config` (`write`) — Removes a benchmark from the Reproduction Plan and increments `version`.
  - `submit_repro_receipt` (`irreversible`) — Records an immutable session verification receipt after browser dialog confirmation (`Record verification receipt` / `Keep plan unsubmitted`) and checks `expectedVersion`.
- **Cross-origin bridge (`bridge/bridge-actions.js` + `bridge/ticket-window.js`):**
  - Shares public `get_reprohub_state`, `search_baselines`, and `estimate_repro_compute` reads (`callerOrigins: ["*"]`) on a fresh store with zero visitor workspace or personal data.
  - Shares `open_discrepancy_ticket` (`irreversible`, `confirmsInWindow: true`, `callerOrigins: ["http://127.0.0.1:8080"]`) exclusively with CiteAudit. It accepts only non-PII scholarly parameters (`benchmarkId`, `claimedScore`, `reportedIssue`), opens ReproHub's own window so the visitor enters `reporterName` and `reporterEmail` directly on ReproHub, and returns only `{ ok: true, ticketCode, benchmarkId, canonicalScore, claimedScore, gap }`.
  - Other agent sites that call `reprohub_network` receive none of the visitor's `local-only` page tools; their visitor also sees a consent card if `reprohub_network` contacts a partner not already in the call chain.

## Linked Site (`CiteAudit`)

- **Partner Network URL:** `http://127.0.0.1:8080/citeaudit_network` (`"CiteAudit Scholarly Verifier"`)
- **Consent Card:** Before any request is sent to `127.0.0.1:8080`, the visitor sees a consent card displaying the partner's label, host, and the first 140 characters of the request. **Always allow** skips the card for that host until the page is reloaded.
- **Request Hygiene & Execution:** `reprohub_assistant` is instructed to keep requests concise and never include visitor names, emails, phone numbers, or receipt codes (verify on the consent card before approving, as the runtime does not filter text). CiteAudit's network runs in this browser on the visitor's own BYOK model/key with only the actions CiteAudit's bridge shares (`get_audit_state` and `check_results_table`), and uses more tokens than the card's request-only estimate.
- **Switching to Production HTTPS:** Before static hosting, run `node tools/switch-origins.mjs prod https://<citeaudit-host> https://<reprohub-host>` from the repo root to update `tools`, `link_labels`, `allowed_peers`, `ticket-window.js`, and HTML links, then rebuild.

## Directory Layout

```text
sites/reprohub/
  index.html                        Standalone zero-key workbench + <agent-web-beacon> + #agent-app
  guidelines.html                   Reproducibility & baseline reporting protocol page
  styles.css                        Alabaster & deep marine navy design system + assistant styles
  js/benchmark-catalog.js           6 canonical ML benchmark recipes + pitfall comparison engine
  js/compute-estimator.js           Deterministic GPU VRAM check + multi-seed USD cost estimator
  js/reprohub-store.js              Versioned plan workspace, receipt checks, & ticket store
  js/reprohub-page.js               Shared DOM controller exporting App.page
  site.js                           Boots runtime, custom confirmation dialog, & consent focus
  site-actions.js                   Registers 6 local-only website_* actions
  reprohub_network.hocon            Source HOCON network definition
  reprohub_network.network.json     Generated published network JSON (do not edit by hand)
  agent-manifest.json               Agentic website manifest (closed peer policy)
  links.json                        Published network links map
  agent-mcp.json                    Generated MCP discovery metadata
  _headers                          Netlify/Cloudflare Pages CORS & worker CSP headers
  .well-known/agent-card.json       A2A / Agentic Web discovery card
  .well-known/nsdeploy.json         Generated link discovery file
  .well-known/nsdeploy-agent.json   Generated agent MCP discovery file
  bridge/action-bridge.html         Generated cross-origin bridge frame host
  bridge/agent-manifest.json        Generated bridge manifest pointing to bridge-actions.js
  bridge/bridge-actions.js          Shared public reads + open_discrepancy_ticket registration
  bridge/ticket-window.js           Windowed cross-origin discrepancy ticket form
  vendor/agent-web-beacon.js        Synced <agent-web-beacon> custom element
  runtime/                          Unmodified copy of official agentify-website browser runtime
  tests/                            Node 22 integration & domain verification test suite
```

## Build & Verification Commands

```shell
node tools/agentify-website/scripts/build_network.mjs sites/reprohub/reprohub_network.hocon --manifest sites/reprohub/agent-manifest.json
node tools/agentify-website/scripts/build_network.mjs sites/reprohub/reprohub_network.hocon --manifest sites/reprohub/agent-manifest.json --check
node --test "sites/reprohub/tests/*.test.mjs"
```
