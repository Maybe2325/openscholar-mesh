# CiteAudit — Scholarly Citation, Table Arithmetic & Reproducibility Verifier

**CiteAudit** (`CiteAudit Scholarly Verifier`) is an open agentic website (`MVP Profile 0.3`) in the OpenScholar Mesh. It combines a **zero-key browser verification workbench** for AI/ML manuscripts with an embedded **two-agent Neuro SAN / CRUSE assistant** (`citeaudit_network`) and cross-origin linking to **ReproHub Baseline Registry**.

## Local Serving & Two-Site Mesh Setup

Run all commands from the `openscholar-mesh` repository root:

```shell
# Serve CiteAudit (Site A) on 127.0.0.1:8080
node tools/agentify-website/scripts/serve_site.mjs sites/citeaudit --port 8080 --open-as 127.0.0.1

# Serve ReproHub (Site B) in another terminal on localhost:8081
node tools/agentify-website/scripts/serve_site.mjs sites/reprohub --port 8081 --open-as localhost
```

Open `http://127.0.0.1:8080/` in your browser. Serving Site A on `127.0.0.1` and Site B on `localhost` gives each site a distinct browser hostname so the runtime's local convenience setup cookie is never sent across origins during bridge requests.

### Using Your Own LLM Key (BYOK) & Cleanup

1. Every manual check on the page (BibTeX verification, Live CrossRef/OpenAlex lookup, pipe/JSON table auditing, dossier management, and SHA-256 attestation sealing) works **with zero API key**.
2. To chat with **Ask CiteAudit**, open **⚙ AI model settings**, select your provider or paste a low-spend-limit API key, and click **Save and start**.
3. Your chat messages and the public/dossier page state read by `website_*` tools are sent directly from your browser to the LLM provider you configure.
4. When finished on `127.0.0.1` or `localhost`, open **⚙ AI model settings → Advanced settings (optional)**, select **Delete setup**, and **close the browser tab** (an open tab retains its in-memory key until closed).

### Bilingual (`EN / 简体中文`) UI & Chat Support

- Both `index.html` and `policies.html` default to English (`en`) and include an **`EN | 简体中文`** toggle (`#lang-toggle-btn`) in the top navigation bar.
- Initial language can also be selected via `?lang=zh` (or persisted across pages via `localStorage` key `openscholar_lang`), updating `<html lang>`, `<agent-web-beacon lang>`, and dispatching `openscholar:langchange`.
- `citeaudit_assistant` replies in the language the visitor writes in (such as English or Simplified Chinese) while grounding every citation, table, dossier, and attestation fact in `website_*` tool receipts.

## Architecture, Agents & Actions

### Embedded Agent Network (`citeaudit_network`)

- **Network URL (local):** `http://127.0.0.1:8080/citeaudit_network`
- **`citeaudit_assistant` (front agent):** Grounds answers in `website_*` tool receipts, delegates statistical methodology questions to `methodology_reviewer`, consults `http://localhost:8081/reprohub_network` after visitor consent, manages the visible Audit Dossier, and initiates SHA-256 attestations.
- **`methodology_reviewer` (internal specialist):** Audits random-seed counts, error bars, stochastic zero-variance (`±0.00` under `temp > 0`), unweighted-vs-weighted benchmark split aggregation, and baseline fairness using read-only `website_get_audit_state` and `website_check_results_table`.

### Site Actions (`site-actions.js` & `bridge/bridge-actions.js`)

| Action | Effect | Availability | Wrapped Function & Behavior |
| --- | --- | --- | --- |
| `get_audit_state` | `read` | `local-only` + `bridge` (`"*"`) | `App.page.getState()` on page; `BridgeActions.readPublicState()` on bridge (public cases, rubric, and DOM links only — zero dossier, attestations, or `sly_data`). |
| `verify_bibliography` | `read` | `local-only` | `App.page.verifyBibliography(args)` — pure read checking BibTeX completeness, DOI syntax, unregistered DOIs, and year/author/venue drift. |
| `check_results_table` | `read` | `local-only` + `bridge` (`"*"`) | `App.page.checkResultsTable(args)` / `BridgeActions.checkPublishedResultsTable(args)` — pure read checking unweighted/weighted means, baseline `Δ` deltas, bolded extrema, and `±0.00` variance. |
| `add_finding_to_dossier` | `write` | `local-only` | `App.page.addFindingToDossier(args)` — appends a structured finding to the visible dossier and increments `version` (only when the visitor asks). |
| `remove_dossier_item` | `write` | `local-only` | `App.page.removeDossierItem(args)` — removes a finding by `itemId` and increments `version` (only when the visitor asks). |
| `issue_audit_attestation` | `irreversible` | `local-only` | `App.page.checkAttestation(args)` + `App.page.issueAttestation(args)` — opens custom confirmation dialog (`Seal and sign attestation` / `Keep dossier unsealed`) and seals a Web Crypto SHA-256 certificate bound to `expectedVersion`. |

### Privacy & `sly_data` Local Vault Boundary

- `<agent-web-beacon manifest="./agent-manifest.json" sly-fields="manuscriptPrivateDraft,confidentialReviewerNote">` declares CiteAudit's private local fields.
- Raw text entered in `manuscriptPrivateDraft` and `confidentialReviewerNote` stays in browser memory (`App.page.slyVault`). `website_get_audit_state` reports only boolean presence and character counts (`rawTextExposedToTools: false`), and `bridge/bridge-actions.js` omits visitor state altogether.

## Calling CiteAudit From Other Agent Websites

Other agent websites can call `http://127.0.0.1:8080/citeaudit_network`. Their visitors run `citeaudit_network` in their own browser on their own key. Calling sites receive no local page tools, and instead get the two public read actions shared by `bridge/bridge-actions.js` (`get_audit_state` and `check_results_table`), plus a consent card if `citeaudit_network` needs to consult a partner not already in the call chain.

## Linked Site: ReproHub Baseline Registry

- **Partner Network URL:** `http://localhost:8081/reprohub_network` (`allowed_peers`: `["http://localhost:8081"]`)
- **Consent Card:** Before any file is fetched from `localhost:8081`, the chat displays a consent card showing `"ReproHub Baseline Registry"`, the host `localhost:8081`, and the first 140 characters of the request. Choosing **Always allow** covers every partner on `localhost:8081` until the page is reloaded.
- **Request Content:** Requests ask for official benchmark baseline scores, canonical hyperparameters, GPU reproduction compute estimates, or opening a benchmark discrepancy ticket. Instructions forbid putting visitor names, emails, phone numbers, booking codes, or private manuscript drafts into partner requests, though the runtime does not filter text automatically — review the card before allowing.
- **Execution & Cost:** ReproHub's network runs in this browser on your LLM key, model, and step limit, using only the actions ReproHub's `bridge/bridge-actions.js` shares with CiteAudit (`get_reprohub_state`, `search_baselines`, `estimate_repro_compute`, and windowed `open_discrepancy_ticket`). Actual token usage is higher than the consent card's request-only estimate.
- **Cross-Origin Shared Write Window:** When you agree to file a discrepancy ticket (`open_discrepancy_ticket`), the chat shows an **Open** button that opens ReproHub's own window so you type your reporter details directly on ReproHub; CiteAudit's chat receives only the resulting ticket code and summary.
- **Before Production Hosting:** Replace `http://localhost:8081/reprohub_network` in `citeaudit_network.hocon` (`tools` and `link_labels`) and `http://localhost:8081` in `agent-manifest.json` (`allowed_peers`) with the partner's `https://` URLs, update the tool name in `"How to work"` if the URL path changes, and re-run `build_network.mjs`.

## File Layout

```text
sites/citeaudit/
  index.html                      Main scholarly verification workbench + <agent-web-beacon> + #assistant mount
  policies.html                   Verification rubric, BYOK data flow, and sly_data egress policy
  styles.css                      Editorial archival palette + embedded CRUSE assistant styles
  js/audit-data.js                3 pre-built AI paper cases, curated verified DOI catalog, and rubric constants
  js/bib-verifier.js              Deterministic BibTeX/DOI verifier + optional browser CrossRef/OpenAlex live check
  js/table-auditor.js             Pipe/JSON table parser + arithmetic, delta, weighted-mean, boldface & variance engine
  js/sha256.js                    Deterministic synchronous + Web Crypto SHA-256 hex digest helpers
  js/i18n.js                      Bilingual (en / zh-CN) dictionary, URL/localStorage switcher, and DOM sync
  js/citeaudit-page.js            Shared CiteAuditPage controller exported as App.page
  site.js                         AssistantMount boot, custom attestation confirmation dialog, and consent focus
  site-actions.js                 Registers the 6 local-only website_* actions
  citeaudit_network.hocon         2-agent HOCON network source (citeaudit_assistant + methodology_reviewer)
  citeaudit_network.network.json  Generated compiled network JSON (do not edit by hand)
  agent-manifest.json             Site manifest, closed peer_policy, and action tool declarations
  links.json                      Static network link map
  agent-mcp.json                  Generated MCP discovery descriptor
  _headers                        CORS headers for public discovery/manifest files + strict worker CSP
  .well-known/nsdeploy.json       Generated linking discovery metadata
  .well-known/nsdeploy-agent.json Generated agent MCP discovery metadata
  .well-known/agent-card.json     A2A Agent Card descriptor
  bridge/action-bridge.html       Generated cross-origin action bridge frame
  bridge/agent-manifest.json      Generated bridge manifest pointing to bridge-actions.js
  bridge/bridge-actions.js        Shares public get_audit_state and check_results_table reads
  vendor/agent-web-beacon.js      Web component beacon (synced from packages/agent-web-beacon)
  runtime/                        Unmodified copy of tools/agentify-website/runtime/
  tests/                          Node 22 integration and domain test suite + DOM/LLM stubs
```

## Build & Verification Commands

```shell
# Rebuild network JSON, discovery files, and bridge manifest
node tools/agentify-website/scripts/build_network.mjs sites/citeaudit/citeaudit_network.hocon --manifest sites/citeaudit/agent-manifest.json

# Verify generated files and validator rules (0 errors, 0 warnings)
node tools/agentify-website/scripts/build_network.mjs sites/citeaudit/citeaudit_network.hocon --manifest sites/citeaudit/agent-manifest.json --check

# Run full Node 22 test suite
node --test "sites/citeaudit/tests/*.test.mjs"
```
