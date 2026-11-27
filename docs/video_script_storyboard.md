# OpenScholar Mesh — Demonstration Video Script & Recording Storyboard (`< 2 Minutes`)

> **Official Video Rules Checklist (`https://cognizant-agenticweb.devpost.com/rules`)**:
> - **Duration**: Strictly **under 2 minutes** (this script is timed to **1 min 45 sec / 105 seconds** at a natural speaking pace of ~135 words/min, leaving a safe 15-second buffer).
> - **Visuals**: Must show **real footage of the Project running in a web browser** (no slide-only pitch decks).
> - **Audio**: **Must include the Entrant explaining the Project** (record with your own voice in English; do **not** use AI text-to-speech, and do **not** add any background music or third-party logos/trademarks).
> - **Hosting**: Upload to **YouTube** with visibility set to **Public** (not Private).

---

## Pre-Recording Browser Tab Setup (2 Minutes Prep)

1. Open a clean Chrome window at `1920×1080` resolution (100% or 110% zoom so text is crisp on YouTube).
2. **Tab 1**: Live **CiteAudit** HTTPS URL (`https://<your-citeaudit>.pages.dev/`), with your Mozilla Otari (or OpenRouter) API key already saved in **⚙ AI model settings** so the status line reads `"Assistant connected to this page."`
3. **Tab 2**: Live **ReproHub** HTTPS URL (`https://<your-reprohub>.pages.dev/`), showing the 6 canonical ML benchmark cards and compute estimator.
4. Keep `Case 1: Adaptive Token-Pruned Distillation (Vision)` selected on Tab 1 so you can click seamlessly from zero-key checks into multi-agent cross-origin federation.

---

## Timestamped Storyboard & Word-for-Word English Narration (~235 Words · 105 Seconds)

### Scene 1 — Hook & Zero-Key Deterministic Paper Audit (`0:00 – 0:25`)
- **On Screen**:
  - Start on **Tab 1 (`CiteAudit`)**. Highlight the loaded AI manuscript case (*Adaptive Token-Pruned Distillation*), the local **Private Manuscript Vault (`sly_data`)**, and click **"Verify Citations"** and **"Audit Results Table"** right on the page.
  - Point cursor at the flagged fabricated DOI (`10.1145/9999999.8888888`), the overstated `+4.80%` delta (`79.40 - 75.20 = +4.20%`), and the mis-bolded latency cell.
- **Voiceover**:
  > *"Hi, I built OpenScholar Mesh for the Open Agentic Web Challenge. AI papers increasingly suffer from hallucinated citations, table math errors, and under-tuned baselines—while reviewers cannot upload confidential drafts to closed platforms.*  
  > *OpenScholar Mesh connects two static, browser-native agentic websites across separate origins. First, even without an API key, CiteAudit deterministically catches a fabricated DOI, an overstated four-point-eight percent gain, and a mis-bolded latency row directly in the browser, while keeping private manuscript notes isolated in local `sly_data`."*

### Scene 2 — Two-Agent Delegation & Community `<agent-web-beacon>` (`0:25 – 0:50`)
- **On Screen**:
  - Click the **`Agentic Web · MVP 0.3`** badge (`<agent-web-beacon>`) in the top header to slide open the Inspector Drawer. Show the 2-agent topology (`citeaudit_assistant` + `methodology_reviewer`), green CORS checks, and copyable peer-link snippet, then close the drawer.
  - Scroll to **Ask CiteAudit** (connected via BYOK / Mozilla Otari) and send:  
    `Review the statistical methodology of this case and check ReproHub for whether the 75.2% ResNet-50 baseline is fair.`
- **Voiceover**:
  > *"In the header, I also built and shared `<agent-web-beacon>`, a drop-in Web Component any developer can add in two lines of HTML to inspect their manifest, CORS headers, and linking snippets.*  
  > *Now, using my own BYOK key in the browser, I ask CiteAudit's two-agent network to audit the methodology and verify the baseline against our second site, ReproHub. CiteAudit first delegates internally to its `methodology_reviewer` specialist."*

### Scene 3 — Cross-Origin Consent Card & Sandboxed Bridge Read (`0:50 – 1:18`)
- **On Screen**:
  - Pause briefly as the **Consent Card** appears naming **`ReproHub Baseline Registry`**, its separate `.pages.dev` origin, and the `<140`-character request (showing zero private draft text and zero API keys).
  - Click **Allow**. Show `ReproHub`'s network loading in the browser, reading canonical ResNet-50 baselines (`76.13%` v1 / `80.86%` TorchVision v2) via `ReproHub`'s sandboxed action bridge, and returning the baseline gap to `CiteAudit`.
- **Voiceover**:
  > *"Before any cross-origin contact, the runtime pauses with a consent card showing ReproHub's domain and the exact short request—never my API key or private `sly_data` notes. Once I click Allow, ReproHub's agent network runs locally in my browser on my chosen model, reads ReproHub's benchmark catalog through its sandboxed action bridge, and reveals that canonical ResNet-50 reaches 76.13 to 80.86 percent—exposing an under-tuned 75.2 percent baseline."*

### Scene 4 — Cross-Origin Windowed Write & Signed Attestation (`1:18 – 1:45`)
- **On Screen**:
  - Send or click to file a discrepancy ticket on `ReproHub` (or show the prompt button opening `ReproHub`'s own confirmation window `ticket-window.js`, enter name/email on `ReproHub`, submit to get `RH-...` ticket code), then click **Tab 2 (`ReproHub`)** briefly to show the standalone benchmark & GPU estimator site, and return to **Tab 1** showing the Web Crypto SHA-256 **Signed Audit Attestation** confirmation dialog.
- **Voiceover**:
  > *"To report this gap, ReproHub shares a cross-origin write action that opens ReproHub's own window—so I enter contributor details on ReproHub's origin, returning only a ticket code to CiteAudit. Finally, irreversible actions like sealing a SHA-256 audit attestation always require explicit browser confirmation. OpenScholar Mesh is 100% static, open-source, and live today. Thank you!"*
