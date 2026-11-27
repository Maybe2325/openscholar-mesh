# `<agent-web-beacon>`

Zero-dependency, embeddable **Trust, Topology & CORS Readiness Inspector** for any static site on the **Worldwide Agentic Web (MVP Profile 0.3)**.

`<agent-web-beacon>` renders a compact archival status badge inside an isolated Shadow DOM and opens an accessible slide-over Inspector Drawer (`role="dialog"`, `aria-modal="false"`) that audits your site's `agent-manifest.json`, published `<network>.network.json`, Action Bridge, CORS headers, and `sly_data` privacy boundary in real time.

---

## Quickstart (2 Lines of HTML)

Copy `agent-web-beacon.js` into your static site (for example `./vendor/agent-web-beacon.js`) and drop these two lines anywhere in your page header, toolbar, or footer:

```html
<script type="module" src="./vendor/agent-web-beacon.js"></script>
<agent-web-beacon manifest="./agent-manifest.json"></agent-web-beacon>
```

---

## Supported HTML Attributes

| Attribute | Default | Description |
| :--- | :--- | :--- |
| `manifest` | `"./agent-manifest.json"` | Relative path or URL to the site's `agent-manifest.json`. |
| `label` | `"Agentic Web · MVP 0.3"` | Prefix label displayed on the compact status badge and drawer header. |
| `sly-fields` | `""` | Optional comma-separated list of private `sly_data` field names held locally by the host page (e.g. `"manuscriptPrivateDraft,reviewerConfidentialNotes"`), surfaced in the Privacy & Trust Boundary panel as local-only state never transmitted to peers. |

### Example with Custom Attributes

```html
<agent-web-beacon
  manifest="./agent-manifest.json"
  label="OpenScholar · MVP 0.3"
  sly-fields="manuscriptPrivateDraft,reviewerConfidentialNotes"
></agent-web-beacon>
```

---

## What the Inspector Drawer Shows

Clicking the `<agent-web-beacon>` badge toggles a keyboard-accessible slide-over drawer (`Escape` or **Close** button returns focus to the trigger) organized into four sections:

1. **Network Topology** — Displays `brand`, network `name`, entry-point `front_man`, internal specialist agents vs. cross-origin remote partner URLs (parsed live from `<network>.network.json`), default LLM router & model, `max_steps`, and CRUSE support.
2. **Capabilities & Safety Gates** — Lists `actions.agentTools`, probes `./bridge/agent-manifest.json` to verify whether a Cross-Origin Action Bridge is active (and whether it shares a bridge module or runs instruction-only), and documents `read` / `write` / `irreversible` confirmation semantics.
3. **CORS & Discovery Self-Test** — Automatically checks on open (and via the **Run Live Origin & CORS Audit** button) `agent-manifest.json`, `<network>.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, and optional `.well-known/agent-card.json`, verifying HTTP status codes and `Access-Control-Allow-Origin` headers (with clear notes on same-origin and loopback header visibility).
4. **Link With This Site & Privacy Boundary** — Generates ready-to-copy `agent-manifest.json` (`allowed_peers` + `peer_policy`) and `<network>.hocon` (`link_labels` + `tools`) snippets so other Agentic Web builders can federate with your site in seconds, alongside `peer_policy.mode` and `sly_data` deny-by-default status.

---

## Programmatic ES Module API (Browser & Node.js >= 22)

`agent-web-beacon.js` guards Custom Element registration (`typeof customElements !== "undefined" && typeof HTMLElement !== "undefined"`), so it can be imported directly in Node.js test suites and CI scripts without a DOM shim:

```js
import {
  parseManifestSummary,
  evaluateMvpReadiness,
  buildPeerLinkSnippet,
  probeArtifactHeaders,
} from "./agent-web-beacon.js";

const summary = parseManifestSummary(manifestJson, networkJson, {
  slyFields: "manuscriptPrivateDraft,reviewerConfidentialNotes",
});

const readiness = evaluateMvpReadiness(summary);
// -> { ready: true, status: "ready", topology: "multi-agent", isPeerPolicyClosed: true, ... }

const snippet = buildPeerLinkSnippet(summary, {
  baseUrl: "https://citeaudit-mesh.pages.dev/",
});
// -> { origin, networkUrl, toolName, manifestSnippet, hoconSnippet, combinedSnippet }

const corsReport = await probeArtifactHeaders("https://citeaudit-mesh.pages.dev/agent-manifest.json");
// -> { ok: true, allCorsCompliant: true, artifacts: [...], summary: { ... } }
```

---

## Security & Privacy Guarantees

- **Zero Telemetry & Zero Third-Party Calls**: `<agent-web-beacon>` never contacts external analytics, CDNs, fonts, or routers. Every `fetch()` stays strictly on the manifest's own site directory (`.`, `./bridge/`, `./.well-known/`).
- **Reads Only Public Site Artifacts**: Inspects only public discovery files (`agent-manifest.json`, `<network>.network.json`, `links.json`, `agent-mcp.json`, `.well-known/*`, and `./bridge/agent-manifest.json`). Never reads cookies, `localStorage`, BYOK API keys, or form inputs.
- **Trusted-Types & XSS Safe**: Constructed exclusively with standard DOM creation APIs (`document.createElement` + `textContent`) — zero `innerHTML` assignments, making it compatible out of the box with strict `require-trusted-types-for 'script'` Content-Security-Policies.
- **Isolated Shadow DOM**: Encapsulated styles never leak into the host website or suffer overrides from host CSS frameworks.
