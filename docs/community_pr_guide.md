# Community Contribution Guide — Listing on `cognizant-ai-labs/agentic-web`

One of the official Stage 2 judging criteria (**Potential Impact — 25%**) explicitly asks:

> *"Does the project include any tools or services the Entrant built and shared with the community while creating the Project?"*

Once both **CiteAudit** and **ReproHub** are deployed to their public HTTPS Cloudflare Pages origins (e.g. `https://citeaudit-mesh.pages.dev/` and `https://reprohub-mesh.pages.dev/`) and verified with `check_partner.mjs`:

## 1. Open a Pull Request to `docs/agentic_websites.md`

1. Fork `https://github.com/cognizant-ai-labs/agentic-web`.
2. Append the following two rows to `docs/agentic_websites.md` (replacing the `.pages.dev` hosts with your exact deployed Cloudflare Pages URLs and `<YOUR_DEVPOST_HANDLE>` with your Devpost username):

```markdown
|https://citeaudit-mesh.pages.dev/|CiteAudit (OpenScholar Mesh)| Audits AI/ML paper citations, results-table arithmetic, delta claims and boldface errors in the browser with no AI key needed; a 2-agent Neuro SAN network (`citeaudit_assistant` + `methodology_reviewer`) keeps draft notes in local `sly_data`, seals SHA-256 attestations after confirmation, and cross-checks baselines with ReproHub after a consent card. Also ships the 2-line `<agent-web-beacon>` inspector Web Component; callable by peers via its action bridge.| `<YOUR_DEVPOST_HANDLE>` | [Link](https://citeaudit-mesh.pages.dev/citeaudit_network.network.json) |
|https://reprohub-mesh.pages.dev/|ReproHub (OpenScholar Mesh)| Canonical ML benchmark hyperparameter recipes and deterministic GPU VRAM/cost estimator. Composes both ways with CiteAudit after a consent card; callable by any peer via three shared read actions on its bridge, plus an origin-scoped cross-site discrepancy ticket window (`confirmsInWindow`).| `<YOUR_DEVPOST_HANDLE>` | [Link](https://reprohub-mesh.pages.dev/reprohub_network.network.json) |
```

3. Reference the Pull Request link in your Devpost submission text under **Community Contributions & Potential Impact**!

## 2. Optional Bonus: Share `<agent-web-beacon>` in Discussions

Post a short note in [`cognizant-ai-labs/agentic-web` Discussions → Ideas / Show & Tell](https://github.com/cognizant-ai-labs/agentic-web/discussions) sharing the open-source `<agent-web-beacon>` single-file Web Component (`packages/agent-web-beacon/agent-web-beacon.js`) so other participants can add a live MVP 0.3 manifest/CORS/linking drawer to their sites in two lines of HTML.
