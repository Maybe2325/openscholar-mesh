// Shared page controller and state store for CiteAudit Scholarly Verifier.
// Exported as App.page so manual HTML controls, site-actions.js, and site.js (reviewDetails)
// all execute through one set of validation rules and one live state instance.

import { AuditData } from "./audit-data.js";
import { BibVerifier } from "./bib-verifier.js";
import { TableAuditor } from "./table-auditor.js";
import { sha256Hex, sha256HexSync } from "./sha256.js";
import { getLanguage, localizeCaseDisplay, onLanguageChange, t } from "./i18n.js";

const MANUSCRIPT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{2,39}$/;

function formatReadableDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${weekdays[dt.getUTCDay()]}, ${months[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

export class CiteAuditPage {
  constructor(doc) {
    this.doc = doc;
    this.version = 0;
    this.nextFindingSeq = 1;
    this.nextAttestationSeq = 1;
    this.dossier = [];
    this.attestations = [];
    this.pendingUiAction = Promise.resolve();

    // Local-only sly_data vault: never serialized into getState(), bridge actions, or peer calls.
    this.slyVault = {
      manuscriptPrivateDraft: "",
      confidentialReviewerNote: "",
    };

    this.activeCaseId = AuditData.CASES[0].id;
    const initial = AuditData.getCase(this.activeCaseId);
    this.currentManuscriptId = initial.manuscriptId;
    this.currentTitle = initial.title;
    this.currentVenue = initial.venueTarget;
    this.currentBenchmarkId = initial.linkedBenchmarkId;
    this.currentSummary = initial.summary;
    this.currentProtocol = structuredClone(initial.protocol);
    this.currentBibtex = initial.bibtex;
    this.currentTable = structuredClone(initial.table);
    this.lastBibReport = BibVerifier.verifyDeterministic(this.currentBibtex, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
    });
    this.lastTableReport = TableAuditor.auditTable(this.currentTable, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
      linkedBenchmarkId: this.currentBenchmarkId,
      protocol: this.currentProtocol,
    });

    this.slyVault.manuscriptPrivateDraft = initial.samplePrivateVault.manuscriptPrivateDraft;
    this.slyVault.confidentialReviewerNote = initial.samplePrivateVault.confidentialReviewerNote;

    this.dom = {};
    if (this.doc) {
      this.bindDom();
      this.syncStaticInputsFromCase();
      this.renderAll();
      this.unsubscribeLangChange = onLanguageChange((_lang, targetDoc) => {
        if (!targetDoc || targetDoc === this.doc) {
          this.populateSelectOptions(true);
          this.renderAll();
        }
      });
    }
  }

  /**
   * Return today's date in YYYY-MM-DD and human-readable format, respecting test date pin.
   */
  todayInfo() {
    const pinned = globalThis.__CITEAUDIT_PINNED_DATE;
    const iso = typeof pinned === "string" && /^\d{4}-\d{2}-\d{2}$/.test(pinned)
      ? pinned
      : new Date().toISOString().slice(0, 10);
    return {
      iso,
      readable: formatReadableDate(iso),
    };
  }

  caseIds() {
    return AuditData.caseIds();
  }

  bindDom() {
    const byId = (id) => this.doc.getElementById(id);
    this.dom = {
      beacon: byId("agent-beacon"),
      reprohubLink: byId("reprohub-partner-link"),
      policiesLink: byId("policies-page-link"),
      policySummary: byId("audit-policy-summary"),

      caseSelect: byId("case-select"),
      loadCaseBtn: byId("load-case-btn"),
      caseTabVision: byId("case-tab-vision"),
      caseTabLlm: byId("case-tab-llm"),
      caseTabAgent: byId("case-tab-agent"),

      activeManuscriptId: byId("active-manuscript-id"),
      activeCaseTitle: byId("active-case-title"),
      activeCaseVenue: byId("active-case-venue"),
      activeBenchmarkId: byId("active-benchmark-id"),
      activeCaseSummary: byId("active-case-summary"),
      activeProtocolMeta: byId("active-protocol-meta"),

      bibtexInput: byId("bibtex-input"),
      runBibCheckBtn: byId("run-bib-check-btn"),
      runLiveBibBtn: byId("run-live-bib-btn"),
      bibSourceBadge: byId("bib-source-badge"),
      bibSummaryBanner: byId("bib-summary-banner"),
      bibResultsList: byId("bib-results-list"),

      tableCaptionText: byId("table-caption-text"),
      resultsTableView: byId("results-table-view"),
      tableInput: byId("table-input"),
      applyTableBtn: byId("apply-table-btn"),
      runTableCheckBtn: byId("run-table-check-btn"),
      tableErrorMsg: byId("table-error-msg"),
      tableSummaryBanner: byId("table-summary-banner"),
      tableFindingsList: byId("table-findings-list"),

      privateDraftInput: byId("manuscript-private-draft"),
      reviewerNoteInput: byId("confidential-reviewer-note"),
      slyBoundaryStatus: byId("sly-boundary-status"),
      slyCharCounter: byId("sly-char-counter"),

      dossierVersion: byId("dossier-version"),
      dossierCount: byId("dossier-count"),
      dossierErrorMsg: byId("dossier-error-msg"),
      dossierList: byId("dossier-list"),
      dossierAddForm: byId("dossier-add-form"),
      findingCategorySelect: byId("finding-category-select"),
      findingSeveritySelect: byId("finding-severity-select"),
      findingSummaryInput: byId("finding-summary-input"),
      findingEvidenceInput: byId("finding-evidence-input"),
      addFindingSubmitBtn: byId("add-finding-submit-btn"),

      attestationForm: byId("attestation-form"),
      auditorNameInput: byId("auditor-name-input"),
      manuscriptIdInput: byId("manuscript-id-input"),
      verdictSelect: byId("verdict-select"),
      expectedVersionDisplay: byId("expected-version-display"),
      attestationErrorMsg: byId("attestation-error-msg"),
      sealAttestationBtn: byId("seal-attestation-btn"),
      attestationsList: byId("attestations-list"),
    };

    // Populate select options dynamically using Option / StubOption so Node tests also have values
    this.populateSelectOptions();
    this.attachEventHandlers();
  }

  populateSelectOptions(forceRefresh = false) {
    const OptionCtor = globalThis.Option;
    const lang = getLanguage();
    if (OptionCtor && this.dom.caseSelect && (forceRefresh || this.dom.caseSelect.children.length === 0)) {
      const prevCase = this.dom.caseSelect.value || this.activeCaseId;
      const opts = AuditData.CASES.map((c) => {
        const display = localizeCaseDisplay(c, lang);
        return new OptionCtor(`${c.manuscriptId} — ${display.title}`, c.id);
      });
      this.dom.caseSelect.replaceChildren(...opts);
      this.dom.caseSelect.value = prevCase;
    }
    if (
      OptionCtor &&
      this.dom.findingCategorySelect &&
      (forceRefresh || this.dom.findingCategorySelect.children.length === 0)
    ) {
      const prevCat = this.dom.findingCategorySelect.value || "arithmetic";
      const opts = AuditData.CATEGORIES.map(
        (cat) => new OptionCtor(t(`category.${cat}`, {}, lang), cat)
      );
      this.dom.findingCategorySelect.replaceChildren(...opts);
      this.dom.findingCategorySelect.value = prevCat;
    }
    if (
      OptionCtor &&
      this.dom.findingSeveritySelect &&
      (forceRefresh || this.dom.findingSeveritySelect.children.length === 0)
    ) {
      const prevSev = this.dom.findingSeveritySelect.value || "critical";
      const opts = AuditData.SEVERITIES.map(
        (sev) => new OptionCtor(t(`severity.${sev}`, {}, lang), sev)
      );
      this.dom.findingSeveritySelect.replaceChildren(...opts);
      this.dom.findingSeveritySelect.value = prevSev;
    }
    if (OptionCtor && this.dom.verdictSelect && (forceRefresh || this.dom.verdictSelect.children.length === 0)) {
      const prevVerdict = this.dom.verdictSelect.value || "major_discrepancy";
      const opts = Object.keys(AuditData.VERDICT_LABELS).map(
        (val) => new OptionCtor(t(`verdict.${val}`, {}, lang), val)
      );
      this.dom.verdictSelect.replaceChildren(...opts);
      this.dom.verdictSelect.value = prevVerdict;
    }
    // Ensure static anchor attributes are available even in DOM stubs
    if (this.dom.reprohubLink && !this.dom.reprohubLink.getAttribute("href") && !this.dom.reprohubLink.href) {
      this.dom.reprohubLink.setAttribute("href", AuditData.PARTNER_SITE_URL);
    }
    if (this.dom.policiesLink && !this.dom.policiesLink.getAttribute("href") && !this.dom.policiesLink.href) {
      const base = this.doc.URL || "https://citeaudit-mesh.pages.dev/";
      this.dom.policiesLink.setAttribute("href", new URL("./policies.html", base).href);
    }
  }

  attachEventHandlers() {
    this.dom.loadCaseBtn.addEventListener("click", () => {
      const selected = this.dom.caseSelect.value;
      this.selectCase(selected);
    });
    this.dom.caseSelect.addEventListener("change", () => {
      this.selectCase(this.dom.caseSelect.value);
    });

    this.dom.caseTabVision.addEventListener("click", () => this.selectCase("case-vision-distill"));
    this.dom.caseTabLlm.addEventListener("click", () => this.selectCase("case-llm-routing"));
    this.dom.caseTabAgent.addEventListener("click", () => this.selectCase("case-agent-bench"));

    this.dom.runBibCheckBtn.addEventListener("click", () => {
      this.currentBibtex = this.dom.bibtexInput.value;
      this.lastBibReport = BibVerifier.verifyDeterministic(this.currentBibtex, {
        caseId: this.activeCaseId,
        manuscriptId: this.currentManuscriptId,
      });
      this.renderBibPanel();
    });

    this.dom.runLiveBibBtn.addEventListener("click", () => {
      this.currentBibtex = this.dom.bibtexInput.value;
      this.pendingUiAction = this.runLiveBibCheckInUi();
    });

    this.dom.applyTableBtn.addEventListener("click", () => {
      this.applyCustomTableInput();
    });

    this.dom.runTableCheckBtn.addEventListener("click", () => {
      const applied = this.applyCustomTableInput();
      if (applied.ok) {
        this.lastTableReport = TableAuditor.auditTable(this.currentTable, {
          caseId: this.activeCaseId,
          manuscriptId: this.currentManuscriptId,
          linkedBenchmarkId: this.currentBenchmarkId,
          protocol: this.currentProtocol,
        });
        this.renderTableAuditPanel();
      }
    });

    this.dom.privateDraftInput.addEventListener("input", () => {
      this.setPrivateVault({
        manuscriptPrivateDraft: this.dom.privateDraftInput.value,
      });
    });

    this.dom.reviewerNoteInput.addEventListener("input", () => {
      this.setPrivateVault({
        confidentialReviewerNote: this.dom.reviewerNoteInput.value,
      });
    });

    this.dom.dossierAddForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.clearDossierValidity();
      const result = this.addFindingToDossier({
        category: this.dom.findingCategorySelect.value,
        severity: this.dom.findingSeveritySelect.value,
        summary: this.dom.findingSummaryInput.value,
        evidence: this.dom.findingEvidenceInput.value,
      });
      if (!result.ok) {
        this.showDossierFormError(result);
        return;
      }
      // Only the UI handler resets inputs and moves focus; the action method itself never does.
      this.dom.findingSummaryInput.value = "";
      this.dom.findingEvidenceInput.value = "";
      this.dom.findingSummaryInput.focus();
    });

    this.dom.attestationForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.pendingUiAction = this.handleAttestationFormSubmit();
    });
  }

  async runLiveBibCheckInUi() {
    this.dom.bibSourceBadge.textContent = t("bib.sourceQuerying");
    this.lastBibReport = await BibVerifier.verifyLiveBrowser(this.currentBibtex, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
    });
    this.renderBibPanel();
  }

  async handleAttestationFormSubmit() {
    this.clearAttestationValidity();
    const result = await this.issueAttestation({
      auditorName: this.dom.auditorNameInput.value,
      manuscriptId: this.dom.manuscriptIdInput.value,
      verdict: this.dom.verdictSelect.value,
      expectedVersion: this.version,
    });
    if (!result.ok) {
      this.showAttestationFormError(result);
      return result;
    }
    this.dom.auditorNameInput.value = "";
    return result;
  }

  clearDossierValidity() {
    this.dom.findingCategorySelect.setCustomValidity("");
    this.dom.findingSeveritySelect.setCustomValidity("");
    this.dom.findingSummaryInput.setCustomValidity("");
    this.dom.findingEvidenceInput.setCustomValidity("");
  }

  showDossierFormError(refusal) {
    this.dom.dossierErrorMsg.textContent = refusal.reason;
    this.dom.dossierErrorMsg.hidden = false;
    const map = {
      category: this.dom.findingCategorySelect,
      severity: this.dom.findingSeveritySelect,
      summary: this.dom.findingSummaryInput,
      evidence: this.dom.findingEvidenceInput,
    };
    const target = map[refusal.field] || this.dom.findingSummaryInput;
    target.setCustomValidity(refusal.reason);
    target.reportValidity();
    target.focus();
  }

  clearAttestationValidity() {
    this.dom.auditorNameInput.setCustomValidity("");
    this.dom.manuscriptIdInput.setCustomValidity("");
    this.dom.verdictSelect.setCustomValidity("");
  }

  showAttestationFormError(refusal) {
    this.dom.attestationErrorMsg.textContent = refusal.reason;
    this.dom.attestationErrorMsg.hidden = false;
    const map = {
      auditorName: this.dom.auditorNameInput,
      manuscriptId: this.dom.manuscriptIdInput,
      verdict: this.dom.verdictSelect,
    };
    const target = map[refusal.field];
    if (target) {
      target.setCustomValidity(refusal.reason);
      target.reportValidity();
      target.focus();
    }
  }

  /**
   * Switch the active manuscript case on the workbench.
   */
  selectCase(caseId) {
    const chosen = AuditData.getCase(caseId);
    if (!chosen) {
      return {
        ok: false,
        field: "caseId",
        reason: `Unknown case "${caseId}". Choose one of: ${AuditData.caseIds().join(", ")}.`,
      };
    }
    this.activeCaseId = chosen.id;
    this.currentManuscriptId = chosen.manuscriptId;
    this.currentTitle = chosen.title;
    this.currentVenue = chosen.venueTarget;
    this.currentBenchmarkId = chosen.linkedBenchmarkId;
    this.currentSummary = chosen.summary;
    this.currentProtocol = structuredClone(chosen.protocol);
    this.currentBibtex = chosen.bibtex;
    this.currentTable = structuredClone(chosen.table);
    this.slyVault.manuscriptPrivateDraft = chosen.samplePrivateVault.manuscriptPrivateDraft;
    this.slyVault.confidentialReviewerNote = chosen.samplePrivateVault.confidentialReviewerNote;

    this.lastBibReport = BibVerifier.verifyDeterministic(this.currentBibtex, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
    });
    this.lastTableReport = TableAuditor.auditTable(this.currentTable, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
      linkedBenchmarkId: this.currentBenchmarkId,
      protocol: this.currentProtocol,
    });

    if (this.doc) {
      this.syncStaticInputsFromCase();
      this.renderAll();
    }
    return { ok: true, activeCaseId: this.activeCaseId };
  }

  syncStaticInputsFromCase() {
    if (!this.doc) return;
    this.dom.caseSelect.value = this.activeCaseId;
    this.dom.bibtexInput.value = this.currentBibtex;
    this.dom.tableInput.value = TableAuditor.formatPipeTable(this.currentTable);
    this.dom.privateDraftInput.value = this.slyVault.manuscriptPrivateDraft;
    this.dom.reviewerNoteInput.value = this.slyVault.confidentialReviewerNote;
    this.dom.manuscriptIdInput.value = this.currentManuscriptId;
    this.dom.tableErrorMsg.hidden = true;
    this.dom.tableErrorMsg.textContent = "";
  }

  applyCustomTableInput() {
    const parsed = TableAuditor.parseTableInput(this.dom.tableInput.value, this.currentTable);
    if (!parsed.ok) {
      this.dom.tableErrorMsg.textContent = parsed.reason;
      this.dom.tableErrorMsg.hidden = false;
      return parsed;
    }
    this.dom.tableErrorMsg.textContent = "";
    this.dom.tableErrorMsg.hidden = true;
    this.currentTable = parsed.table;
    this.lastTableReport = TableAuditor.auditTable(this.currentTable, {
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
      linkedBenchmarkId: this.currentBenchmarkId,
      protocol: this.currentProtocol,
    });
    this.renderTableView();
    this.renderTableAuditPanel();
    return { ok: true, table: structuredClone(this.currentTable) };
  }

  /**
   * Update local-only sly_data fields in memory without exposing them to page state readers.
   */
  setPrivateVault(updates = {}) {
    if (typeof updates.manuscriptPrivateDraft === "string") {
      this.slyVault.manuscriptPrivateDraft = updates.manuscriptPrivateDraft;
      if (this.doc && this.dom.privateDraftInput.value !== updates.manuscriptPrivateDraft) {
        this.dom.privateDraftInput.value = updates.manuscriptPrivateDraft;
      }
    }
    if (typeof updates.confidentialReviewerNote === "string") {
      this.slyVault.confidentialReviewerNote = updates.confidentialReviewerNote;
      if (this.doc && this.dom.reviewerNoteInput.value !== updates.confidentialReviewerNote) {
        this.dom.reviewerNoteInput.value = updates.confidentialReviewerNote;
      }
    }
    if (this.doc) {
      this.renderSlyBoundary();
    }
  }

  /**
   * Read page-only facts from the DOM (partner link href, policy text, policies URL).
   */
  readPageFacts() {
    const partnerHref =
      this.dom.reprohubLink?.href ||
      this.dom.reprohubLink?.getAttribute("href") ||
      AuditData.PARTNER_SITE_URL;
    const policiesHref =
      this.dom.policiesLink?.href ||
      this.dom.policiesLink?.getAttribute("href") ||
      new URL("./policies.html", this.doc?.URL || "https://citeaudit-mesh.pages.dev/").href;
    const summaryText =
      (this.dom.policySummary?.textContent || "").trim() ||
      "CiteAudit verifies BibTeX citations, checks table means/deltas/boldface claims, keeps sly_data private drafts local, and seals SHA-256 audit attestations.";

    return {
      policySummary: summaryText,
      reprohubPartnerUrl: partnerHref,
      reprohubNetworkUrl: AuditData.PARTNER_NETWORK_URL,
      policiesPageUrl: policiesHref,
      auditRubric: structuredClone(AuditData.AUDIT_RUBRIC),
    };
  }

  /**
   * Pure read: return full JSON snapshot of public cases, active workbench state,
   * dossier + version, visitor session attestations, redacted slyDataPolicy counts,
   * and DOM page facts. NEVER includes raw private draft or confidential note strings.
   */
  getState() {
    const parsedCitations = BibVerifier.parseBibtex(this.currentBibtex).map((entry) => ({
      id: entry.id,
      title: entry.title,
      author: entry.author,
      year: entry.year,
      venue: entry.venue,
      doi: entry.doi || null,
    }));

    return structuredClone({
      today: this.todayInfo(),
      version: this.version,
      cases: AuditData.publicCaseSummaries(),
      activeCase: {
        id: this.activeCaseId,
        manuscriptId: this.currentManuscriptId,
        title: this.currentTitle,
        venueTarget: this.currentVenue,
        linkedBenchmarkId: this.currentBenchmarkId,
        summary: this.currentSummary,
        protocol: this.currentProtocol,
        parsedCitations,
        table: this.currentTable,
        latestBibSummary: {
          source: this.lastBibReport.source,
          totalEntries: this.lastBibReport.totalEntries,
          verifiedCount: this.lastBibReport.verifiedCount,
          issueCount: this.lastBibReport.issueCount,
          passedAllChecks: this.lastBibReport.passedAllChecks,
        },
        latestTableSummary: {
          rowCount: this.lastTableReport.rowCount,
          issueCount: this.lastTableReport.issueCount,
          passedAllChecks: this.lastTableReport.passedAllChecks,
        },
      },
      dossier: {
        version: this.version,
        itemCount: this.dossier.length,
        items: this.dossier,
      },
      attestations: this.attestations,
      slyDataPolicy: {
        protectedFields: ["manuscriptPrivateDraft", "confidentialReviewerNote"],
        hasPrivateDraft: Boolean(this.slyVault.manuscriptPrivateDraft.trim()),
        privateDraftCharCount: this.slyVault.manuscriptPrivateDraft.length,
        hasConfidentialNote: Boolean(this.slyVault.confidentialReviewerNote.trim()),
        confidentialNoteCharCount: this.slyVault.confidentialReviewerNote.length,
        rawTextExposedToTools: false,
        sharedOverActionBridge: false,
        forwardedToPeers: false,
        redactionStatus: "enforced-local-only",
      },
      pageFacts: this.readPageFacts(),
    });
  }

  /**
   * Pure read: run deterministic bibliography audit on a specified caseId or active buffer.
   * Mutates zero state and zero DOM elements.
   */
  verifyBibliography(args = {}) {
    const requestedId = args && args.caseId ? String(args.caseId) : null;
    if (requestedId !== null) {
      const target = AuditData.getCase(requestedId);
      if (!target) {
        return {
          ok: false,
          field: "caseId",
          reason: `Unknown caseId "${requestedId}". Choose one of: ${AuditData.caseIds().join(", ")}.`,
        };
      }
      return structuredClone(
        BibVerifier.verifyDeterministic(target.bibtex, {
          caseId: target.id,
          manuscriptId: target.manuscriptId,
        })
      );
    }

    return structuredClone(
      BibVerifier.verifyDeterministic(this.currentBibtex, {
        caseId: this.activeCaseId,
        manuscriptId: this.currentManuscriptId,
      })
    );
  }

  /**
   * Pure read: run deterministic results-table arithmetic, delta, weighted-mean, boldface,
   * and variance audit on a specified caseId or active buffer. Mutates zero state/DOM.
   */
  checkResultsTable(args = {}) {
    const requestedId = args && args.caseId ? String(args.caseId) : null;
    if (requestedId !== null) {
      const target = AuditData.getCase(requestedId);
      if (!target) {
        return {
          ok: false,
          field: "caseId",
          reason: `Unknown caseId "${requestedId}". Choose one of: ${AuditData.caseIds().join(", ")}.`,
        };
      }
      return structuredClone(TableAuditor.auditCase(target));
    }

    return structuredClone(
      TableAuditor.auditTable(this.currentTable, {
        caseId: this.activeCaseId,
        manuscriptId: this.currentManuscriptId,
        linkedBenchmarkId: this.currentBenchmarkId,
        protocol: this.currentProtocol,
      })
    );
  }

  /**
   * Reversible write: append a verified finding to the visible Audit Dossier and increment version.
   * Refuses invalid inputs by returning { ok: false, reason, field } without changing state or focus.
   */
  addFindingToDossier(args = {}) {
    const category = typeof args.category === "string" ? args.category.trim() : "";
    const severity = typeof args.severity === "string" ? args.severity.trim() : "";
    const summary = typeof args.summary === "string" ? args.summary.trim() : "";
    const evidence = typeof args.evidence === "string" ? args.evidence.trim() : "";

    if (!AuditData.CATEGORIES.includes(category)) {
      return {
        ok: false,
        field: "category",
        reason: `Choose a valid finding category: ${AuditData.CATEGORIES.join(", ")}.`,
      };
    }
    if (!AuditData.SEVERITIES.includes(severity)) {
      return {
        ok: false,
        field: "severity",
        reason: `Choose a valid severity level: ${AuditData.SEVERITIES.join(", ")}.`,
      };
    }
    if (summary.length < 3 || summary.length > 240) {
      return {
        ok: false,
        field: "summary",
        reason: "Enter a finding summary between 3 and 240 non-whitespace characters.",
      };
    }
    if (evidence.length < 5 || evidence.length > 500) {
      return {
        ok: false,
        field: "evidence",
        reason: "Enter supporting evidence between 5 and 500 non-whitespace characters.",
      };
    }

    const duplicate = this.dossier.some(
      (item) =>
        item.category === category &&
        item.summary.toLowerCase() === summary.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        field: "summary",
        reason: "That finding summary is already recorded in the current audit dossier.",
      };
    }

    const itemId = `FND-${String(this.nextFindingSeq).padStart(3, "0")}`;
    this.nextFindingSeq += 1;
    const entry = {
      itemId,
      caseId: this.activeCaseId,
      manuscriptId: this.currentManuscriptId,
      category,
      severity,
      summary,
      evidence,
      addedDate: this.todayInfo().iso,
    };

    this.dossier.push(entry);
    this.version += 1;

    if (this.doc) {
      this.dom.dossierErrorMsg.textContent = "";
      this.dom.dossierErrorMsg.hidden = true;
      this.renderDossierPanel();
    }

    return structuredClone({
      ok: true,
      addedItem: entry,
      version: this.version,
      itemCount: this.dossier.length,
      items: this.dossier,
    });
  }

  /**
   * Reversible write: remove a finding from the Audit Dossier by itemId and increment version.
   */
  removeDossierItem(args = {}) {
    const itemId = typeof args.itemId === "string" ? args.itemId.trim() : "";
    if (!itemId) {
      return {
        ok: false,
        field: "itemId",
        reason: "Specify the dossier itemId to remove (for example FND-001).",
      };
    }

    const index = this.dossier.findIndex((item) => item.itemId === itemId);
    if (index === -1) {
      return {
        ok: false,
        field: "itemId",
        reason: `Dossier item "${itemId}" was not found. Read website_get_audit_state for current item IDs.`,
      };
    }

    const [removed] = this.dossier.splice(index, 1);
    this.version += 1;

    if (this.doc) {
      this.dom.dossierErrorMsg.textContent = "";
      this.dom.dossierErrorMsg.hidden = true;
      this.renderDossierPanel();
    }

    return structuredClone({
      ok: true,
      removedItem: removed,
      version: this.version,
      itemCount: this.dossier.length,
      items: this.dossier,
    });
  }

  /**
   * Build the deterministic canonical string hashed into a Signed Audit Attestation.
   */
  buildCanonicalAttestationPayload({ manuscriptId, auditorName, verdict, dossierVersion, items }) {
    const normalizedItems = items.map((item) => ({
      itemId: item.itemId,
      category: item.category,
      severity: item.severity,
      summary: item.summary,
      evidence: item.evidence,
    }));
    return JSON.stringify({
      schema: "citeaudit-attestation/v1",
      manuscriptId,
      caseId: this.activeCaseId,
      auditorName,
      verdict,
      dossierVersion,
      findings: normalizedItems,
    });
  }

  /**
   * Read-only validation check for issue_audit_attestation.
   * Called by both site.js (AssistantMount.reviewDetails) before opening the dialog
   * and by issueAttestation() before sealing. Mutates nothing.
   */
  checkAttestation(args = {}) {
    if (this.dossier.length === 0) {
      return {
        ok: false,
        field: "dossier",
        reason: "Add at least one verified finding to the audit dossier before sealing an attestation.",
      };
    }

    const expectedVersion = args.expectedVersion;
    if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: "Provide the non-negative integer expectedVersion from website_get_audit_state.",
      };
    }
    if (expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `Dossier version changed (expected v${expectedVersion}, current is v${this.version}). Read website_get_audit_state again before sealing.`,
      };
    }

    const auditorName = typeof args.auditorName === "string" ? args.auditorName.trim() : "";
    if (auditorName.length < 2 || auditorName.length > 80) {
      return {
        ok: false,
        field: "auditorName",
        reason: "Enter an auditor name between 2 and 80 non-whitespace characters.",
      };
    }

    const manuscriptId = typeof args.manuscriptId === "string" ? args.manuscriptId.trim() : "";
    if (!MANUSCRIPT_ID_PATTERN.test(manuscriptId)) {
      return {
        ok: false,
        field: "manuscriptId",
        reason: "Enter a manuscript ID of 3 to 40 letters, digits, dots, underscores, or hyphens (such as MS-2026-CV-0418).",
      };
    }

    const verdict = typeof args.verdict === "string" ? args.verdict.trim() : "";
    if (!Object.hasOwn(AuditData.VERDICT_LABELS, verdict)) {
      return {
        ok: false,
        field: "verdict",
        reason: "Choose pass, minor_revision, or major_discrepancy as the audit verdict.",
      };
    }

    const canonicalPayload = this.buildCanonicalAttestationPayload({
      manuscriptId,
      auditorName,
      verdict,
      dossierVersion: this.version,
      items: this.dossier,
    });
    const sha256Preview = sha256HexSync(canonicalPayload);

    return {
      ok: true,
      auditorName,
      manuscriptId,
      caseId: this.activeCaseId,
      verdict,
      verdictLabel: AuditData.VERDICT_LABELS[verdict],
      dossierVersion: this.version,
      findingCount: this.dossier.length,
      findingsSummary: this.dossier
        .map((item) => `[${item.severity.toUpperCase()}] ${item.category}: ${item.summary}`)
        .join(" | "),
      canonicalPayload,
      sha256: sha256Preview,
    };
  }

  /**
   * Irreversible operation: seal a Signed Audit Attestation with Web Crypto SHA-256
   * and render the permanent certificate on the page. Never moves focus.
   */
  async issueAttestation(args = {}) {
    const check = this.checkAttestation(args);
    if (!check.ok) {
      return {
        ok: false,
        field: check.field,
        reason: check.reason,
      };
    }

    const digest = await sha256Hex(check.canonicalPayload);
    const attestationId = `ATT-${String(this.nextAttestationSeq).padStart(4, "0")}`;
    this.nextAttestationSeq += 1;

    const record = {
      attestationId,
      manuscriptId: check.manuscriptId,
      caseId: check.caseId,
      auditorName: check.auditorName,
      verdict: check.verdict,
      verdictLabel: check.verdictLabel,
      dossierVersion: check.dossierVersion,
      findingCount: check.findingCount,
      findingsSnapshot: structuredClone(this.dossier),
      sha256: digest,
      sealedDate: this.todayInfo().iso,
    };

    this.attestations.unshift(record);

    if (this.doc) {
      this.dom.attestationErrorMsg.textContent = "";
      this.dom.attestationErrorMsg.hidden = true;
      this.renderAttestationsPanel();
    }

    return structuredClone({
      ok: true,
      attestation: record,
      totalAttestations: this.attestations.length,
    });
  }

  // --- DOM Rendering (zero innerHTML, zero classList, Trusted Types & StubDocument safe) ---

  renderAll() {
    if (!this.doc) return;
    this.renderCaseHeader();
    this.renderBibPanel();
    this.renderTableView();
    this.renderTableAuditPanel();
    this.renderSlyBoundary();
    this.renderDossierPanel();
    this.renderAttestationsPanel();
  }

  renderCaseHeader() {
    const lang = getLanguage();
    const baseCase = AuditData.getCase(this.activeCaseId);
    const display =
      lang === "zh-CN" && baseCase
        ? localizeCaseDisplay(baseCase, lang)
        : {
            title: this.currentTitle,
            venueTarget: this.currentVenue,
            summary: this.currentSummary,
            decodingRegime: this.currentProtocol.decodingRegime,
            baselineNote: this.currentProtocol.baselineNote,
          };

    this.dom.activeManuscriptId.textContent = this.currentManuscriptId;
    this.dom.activeCaseTitle.textContent = display.title;
    this.dom.activeCaseVenue.textContent = display.venueTarget;
    this.dom.activeBenchmarkId.textContent = this.currentBenchmarkId;
    this.dom.activeCaseSummary.textContent = display.summary;

    const tabs = [
      [this.dom.caseTabVision, "case-vision-distill"],
      [this.dom.caseTabLlm, "case-llm-routing"],
      [this.dom.caseTabAgent, "case-agent-bench"],
    ];
    for (const [btn, id] of tabs) {
      const isCurrent = this.activeCaseId === id;
      btn.className = isCurrent ? "case-tab is-active" : "case-tab";
      btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
    }

    const p = this.currentProtocol;
    const pills = [
      t("case.pillSeeds", { seeds: p.reportedSeeds }, lang),
      t("case.pillDecoding", { regime: display.decodingRegime }, lang),
      t(
        "case.pillErrorBars",
        {
          status: p.errorBarsReported
            ? t("case.errorBarsReported", {}, lang)
            : t("case.errorBarsOmitted", {}, lang),
        },
        lang
      ),
      t("case.pillBaseline", { note: display.baselineNote }, lang),
    ];
    const items = pills.map((text) => {
      const span = this.doc.createElement("span");
      span.className = "protocol-item";
      span.textContent = text;
      return span;
    });
    this.dom.activeProtocolMeta.replaceChildren(...items);
  }

  renderBibPanel() {
    const lang = getLanguage();
    const rep = this.lastBibReport;
    this.dom.bibSourceBadge.textContent =
      rep.source === "live-crossref"
        ? t("bib.sourceLive", {}, lang)
        : t("bib.sourceCurated", {}, lang);

    this.dom.bibSummaryBanner.className = rep.passedAllChecks
      ? "audit-banner is-clean"
      : "audit-banner is-warning";
    this.dom.bibSummaryBanner.textContent = rep.passedAllChecks
      ? t("bib.bannerClean", { total: rep.totalEntries, verified: rep.verifiedCount }, lang)
      : t(
          "bib.bannerWarning",
          {
            total: rep.totalEntries,
            verified: rep.verifiedCount,
            issues: rep.issueCount,
          },
          lang
        );

    const cards = rep.entries.map((entry) => {
      const card = this.doc.createElement("article");
      card.className = `finding-row status-${entry.status}`;

      const top = this.doc.createElement("div");
      top.className = "finding-row-head";

      const keyTag = this.doc.createElement("code");
      keyTag.className = "cite-key";
      keyTag.textContent = entry.id;

      const statusBadge = this.doc.createElement("span");
      statusBadge.className = `badge severity-${entry.status === "verified" ? "ok" : entry.severity}`;
      statusBadge.textContent =
        entry.status === "verified"
          ? t("bib.statusVerified", {}, lang)
          : entry.status === "fabricated_or_invalid_doi"
            ? t("bib.statusInvalidDoi", {}, lang)
            : entry.status === "metadata_mismatch"
              ? t("bib.statusDrift", {}, lang)
              : entry.status === "unindexed_local"
                ? t("bib.statusUnindexed", {}, lang)
                : t("bib.statusIncomplete", {}, lang);

      top.append(keyTag, statusBadge);

      const titleLine = this.doc.createElement("p");
      titleLine.className = "cite-title";
      titleLine.textContent = `${entry.title || t("bib.untitled", {}, lang)} (${entry.year || "n/a"}, ${entry.venue || t("bib.noVenue", {}, lang)})`;

      const metaLine = this.doc.createElement("p");
      metaLine.className = "cite-meta";
      metaLine.textContent = t(
        "bib.metaLine",
        {
          author: entry.author || t("bib.missing", {}, lang),
          doi: entry.doi || t("bib.missing", {}, lang),
          source: entry.source,
        },
        lang
      );

      card.append(top, titleLine, metaLine);

      if (entry.issues.length > 0) {
        const issueBox = this.doc.createElement("div");
        issueBox.className = "cite-issues";
        for (const issueText of entry.issues) {
          const p = this.doc.createElement("p");
          p.className = "issue-detail";
          p.textContent = issueText;
          issueBox.append(p);
        }
        if (entry.status !== "unindexed_local") {
          const addBtn = this.doc.createElement("button");
          addBtn.type = "button";
          addBtn.className = "btn-inline";
          addBtn.textContent = t("bib.addToDossierBtn", {}, lang);
          addBtn.addEventListener("click", () => {
            this.addFindingToDossier({
              category: "citation",
              severity: entry.severity === "info" ? "warning" : entry.severity,
              summary: `[${entry.id}] ${entry.issues[0]}`.slice(0, 240),
              evidence: `BibTeX "${entry.id}" (${entry.title || "untitled"}, year=${entry.year || "n/a"}, DOI=${entry.doi || "missing"})`.slice(0, 500),
            });
          });
          issueBox.append(addBtn);
        }
        card.append(issueBox);
      }
      return card;
    });

    this.dom.bibResultsList.replaceChildren(...cards);
  }

  renderTableView() {
    const lang = getLanguage();
    const tbl = this.currentTable;
    const baseCase = AuditData.getCase(this.activeCaseId);
    const localizedCaption =
      lang === "zh-CN" && baseCase && tbl.caption === baseCase.table.caption
        ? localizeCaseDisplay(baseCase, lang).tableCaption
        : tbl.caption || "";
    this.dom.tableCaptionText.textContent = localizedCaption;

    const thead = this.doc.createElement("thead");
    const headRow = this.doc.createElement("tr");
    const methodTh = this.doc.createElement("th");
    methodTh.textContent = t("table.methodHeader", {}, lang);
    headRow.append(methodTh);

    for (const col of tbl.columns) {
      const th = this.doc.createElement("th");
      th.className = "num-col";
      const dirHint =
        col.direction === "higher"
          ? " ↑"
          : col.direction === "lower"
            ? " ↓"
            : col.direction === "delta"
              ? " (Δ)"
              : " (±)";
      th.textContent = `${col.label}${dirHint}`;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = this.doc.createElement("tbody");
    for (const row of tbl.rows) {
      const tr = this.doc.createElement("tr");
      tr.className = row.isBaseline ? "is-baseline-row" : row.isProposed ? "is-proposed-row" : "";

      const nameTd = this.doc.createElement("td");
      nameTd.textContent = row.isBaseline
        ? t("table.baselineSuffix", { method: row.method }, lang)
        : row.method;
      tr.append(nameTd);

      const boldSet = new Set(row.bolded || []);
      for (const col of tbl.columns) {
        const td = this.doc.createElement("td");
        const isBold = boldSet.has(col.key);
        td.className = isBold ? "num-col is-bolded-cell" : "num-col";
        const val = row.values[col.key];
        const formatted = Number.isFinite(val)
          ? (col.unit === "ms" ? Number(val).toFixed(1) : Number(val).toFixed(2))
          : "—";
        const text = col.direction === "variance" ? `±${formatted}` : formatted;
        if (isBold) {
          const strong = this.doc.createElement("strong");
          strong.textContent = text;
          td.append(strong);
        } else {
          td.textContent = text;
        }
        tr.append(td);
      }
      tbody.append(tr);
    }

    this.dom.resultsTableView.replaceChildren(thead, tbody);
  }

  renderTableAuditPanel() {
    const lang = getLanguage();
    const rep = this.lastTableReport;
    this.dom.tableSummaryBanner.className = rep.passedAllChecks
      ? "audit-banner is-clean"
      : "audit-banner is-warning";
    this.dom.tableSummaryBanner.textContent = rep.passedAllChecks
      ? t("table.bannerClean", { rows: rep.rowCount }, lang)
      : t("table.bannerWarning", { issues: rep.issueCount, rows: rep.rowCount }, lang);

    if (rep.findings.length === 0) {
      const cleanNote = this.doc.createElement("p");
      cleanNote.className = "empty-hint";
      cleanNote.textContent = t("table.emptyClean", {}, lang);
      this.dom.tableFindingsList.replaceChildren(cleanNote);
      return;
    }

    const items = rep.findings.map((finding) => {
      const card = this.doc.createElement("article");
      card.className = `finding-row severity-border-${finding.severity}`;

      const top = this.doc.createElement("div");
      top.className = "finding-row-head";

      const catTag = this.doc.createElement("span");
      catTag.className = "cat-label";
      catTag.textContent = finding.category;

      const sevTag = this.doc.createElement("span");
      sevTag.className = `badge severity-${finding.severity}`;
      sevTag.textContent = finding.severity.toUpperCase();

      top.append(catTag, sevTag);

      const sumP = this.doc.createElement("p");
      sumP.className = "finding-summary-text";
      sumP.textContent = finding.summary;

      const evP = this.doc.createElement("p");
      evP.className = "finding-evidence-text";
      evP.textContent = finding.evidence;

      const addBtn = this.doc.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-inline";
      addBtn.textContent = t("table.addToDossierBtn", {}, lang);
      addBtn.addEventListener("click", () => {
        this.addFindingToDossier({
          category: finding.category,
          severity: finding.severity,
          summary: finding.summary.slice(0, 240),
          evidence: finding.evidence.slice(0, 500),
        });
      });

      card.append(top, sumP, evP, addBtn);
      return card;
    });

    this.dom.tableFindingsList.replaceChildren(...items);
  }

  renderSlyBoundary() {
    const lang = getLanguage();
    const draftLen = this.slyVault.manuscriptPrivateDraft.length;
    const noteLen = this.slyVault.confidentialReviewerNote.length;
    this.dom.slyCharCounter.textContent = t(
      "vault.charCounter",
      { draftLen, noteLen },
      lang
    );
    this.dom.slyBoundaryStatus.textContent = t("vault.boundaryStatus", {}, lang);
  }

  renderDossierPanel() {
    const lang = getLanguage();
    this.dom.dossierVersion.textContent = `v${this.version}`;
    this.dom.dossierCount.textContent =
      this.dossier.length === 1
        ? t("dossier.countSingle", {}, lang)
        : t("dossier.countPlural", { count: this.dossier.length }, lang);
    this.dom.expectedVersionDisplay.value = `v${this.version}`;
    this.dom.expectedVersionDisplay.textContent = `v${this.version}`;

    if (this.dossier.length === 0) {
      const empty = this.doc.createElement("p");
      empty.className = "empty-hint";
      empty.textContent = t("dossier.emptyHint", {}, lang);
      this.dom.dossierList.replaceChildren(empty);
      return;
    }

    const nodes = this.dossier.map((item) => {
      const row = this.doc.createElement("article");
      row.className = `dossier-item severity-border-${item.severity}`;

      const head = this.doc.createElement("div");
      head.className = "finding-row-head";

      const idCode = this.doc.createElement("code");
      idCode.className = "cite-key";
      idCode.textContent = item.itemId;

      const metaSpan = this.doc.createElement("span");
      metaSpan.className = `badge severity-${item.severity}`;
      metaSpan.textContent = `${item.severity.toUpperCase()} · ${item.category}`;

      const removeBtn = this.doc.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove";
      removeBtn.textContent = t("dossier.removeBtn", { itemId: item.itemId }, lang);
      removeBtn.addEventListener("click", () => {
        this.removeDossierItem({ itemId: item.itemId });
      });

      head.append(idCode, metaSpan, removeBtn);

      const summaryP = this.doc.createElement("p");
      summaryP.className = "finding-summary-text";
      summaryP.textContent = item.summary;

      const evidenceP = this.doc.createElement("p");
      evidenceP.className = "finding-evidence-text";
      evidenceP.textContent = item.evidence;

      row.append(head, summaryP, evidenceP);
      return row;
    });

    this.dom.dossierList.replaceChildren(...nodes);
  }

  renderAttestationsPanel() {
    const lang = getLanguage();
    if (this.attestations.length === 0) {
      const empty = this.doc.createElement("p");
      empty.className = "empty-hint";
      empty.textContent = t("attestation.emptyHint", {}, lang);
      this.dom.attestationsList.replaceChildren(empty);
      return;
    }

    const certs = this.attestations.map((att) => {
      const cert = this.doc.createElement("article");
      cert.className = `attestation-cert verdict-${att.verdict}`;

      const head = this.doc.createElement("div");
      head.className = "cert-header";

      const idTag = this.doc.createElement("code");
      idTag.className = "cert-id";
      idTag.textContent = `${att.attestationId} · ${att.manuscriptId}`;

      const dateTag = this.doc.createElement("span");
      dateTag.className = "cert-date";
      dateTag.textContent = t(
        "attestation.sealedMeta",
        { date: att.sealedDate, version: att.dossierVersion },
        lang
      );

      head.append(idTag, dateTag);

      const verdictLine = this.doc.createElement("p");
      verdictLine.className = "cert-verdict";
      verdictLine.textContent =
        lang === "zh-CN" ? t(`verdict.${att.verdict}`, {}, lang) : att.verdictLabel;

      const signerLine = this.doc.createElement("p");
      signerLine.className = "cert-signer";
      signerLine.textContent = t(
        "attestation.signedBy",
        { auditor: att.auditorName, count: att.findingCount },
        lang
      );

      const hashLine = this.doc.createElement("code");
      hashLine.className = "cert-sha256";
      hashLine.textContent = `SHA-256: ${att.sha256}`;

      cert.append(head, verdictLine, signerLine, hashLine);
      return cert;
    });

    this.dom.attestationsList.replaceChildren(...certs);
  }
}

export class App {
  static page = new CiteAuditPage(typeof document !== "undefined" ? document : null);
}
