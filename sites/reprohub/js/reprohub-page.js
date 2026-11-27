// Shared page controller for ReproHub. Both the page's native HTML controls and
// site-actions.js call App.page's methods so manual interaction and agent tool calls
// enforce identical validation and rendering rules.

import { BenchmarkCatalog } from "./benchmark-catalog.js";
import { ComputeEstimator } from "./compute-estimator.js";
import { ReproHubStore } from "./reprohub-store.js";

/**
 * Interactive workbench and shared state facade for ReproHub's main page.
 */
export class ReproHubPage {
  /**
   * Create the page controller and wire up DOM controls when a document is present.
   *
   * :param doc: Document or StubDocument instance.
   */
  constructor(doc) {
    this.doc = doc || null;
    this.store = new ReproHubStore();
    if (this.doc) {
      this.initDom();
    }
  }

  /**
   * Look up a page element by ID.
   *
   * :param id: Element ID without "#".
   * :return: Element or null when no document is attached.
   */
  el(id) {
    return this.doc ? this.doc.getElementById(id) : null;
  }

  /**
   * Create a DOM element with optional text and CSS class attribute.
   * Uses setAttribute("class", ...) rather than classList so StubElement in Node tests
   * captures every class in document.snapshot().
   *
   * :param tag: Tag name.
   * :param text: Optional textContent.
   * :param className: Optional CSS class string.
   * :return: Created element.
   */
  make(tag, text = "", className = "") {
    const node = this.doc.createElement(tag);
    if (text !== "") {
      node.textContent = String(text);
    }
    if (className) {
      node.setAttribute("class", className);
    }
    return node;
  }

  /**
   * Populate select options, attach event listeners, and render initial catalog,
   * estimator quote, and empty Reproduction Plan.
   */
  initDom() {
    this.populateSelects();
    this.bindHandlers();
    this.renderCatalogRows(BenchmarkCatalog.listAll());
    const initialQuote = ComputeEstimator.estimate({
      benchmarkId: "imagenet1k-resnet50-torch2",
      seeds: 5,
      gpuTier: "a100_80gb",
    });
    this.renderEstimatorQuote(initialQuote);
    this.renderPlan();
    this.renderReceipts();
  }

  /**
   * Populate domain, benchmark, and GPU tier dropdown controls from canonical catalogs.
   */
  populateSelects() {
    const filterDomain = this.el("filter-domain");
    if (filterDomain) {
      const options = [this.makeOption("", "All Domains (6)")];
      for (const domain of BenchmarkCatalog.domains()) {
        options.push(this.makeOption(domain, domain));
      }
      filterDomain.replaceChildren(...options);
      filterDomain.value = "";
    }

    const filterBenchmark = this.el("filter-benchmark");
    if (filterBenchmark) {
      const options = [this.makeOption("", "All Canonical Benchmarks")];
      for (const recipe of BenchmarkCatalog.RECIPES) {
        options.push(this.makeOption(recipe.id, `${recipe.title} [${recipe.id}]`));
      }
      filterBenchmark.replaceChildren(...options);
      filterBenchmark.value = "";
    }

    const estBenchmark = this.el("est-benchmark");
    if (estBenchmark) {
      const options = [];
      for (const recipe of BenchmarkCatalog.RECIPES) {
        options.push(
          this.makeOption(
            recipe.id,
            `${recipe.title} (${recipe.minVramGb} GB min VRAM · ${recipe.a100GpuHoursPerSeed} A100 hrs/seed)`,
          ),
        );
      }
      estBenchmark.replaceChildren(...options);
      estBenchmark.value = "imagenet1k-resnet50-torch2";
    }

    const estSeeds = this.el("est-seeds");
    if (estSeeds && !estSeeds.value) {
      estSeeds.value = "5";
    }

    const estTier = this.el("est-gpu-tier");
    if (estTier) {
      const options = [];
      for (const tier of ComputeEstimator.GPU_TIERS) {
        options.push(
          this.makeOption(tier.id, `${tier.label} — ${tier.hourlyRateText}`),
        );
      }
      estTier.replaceChildren(...options);
      estTier.value = "a100_80gb";
    }
  }

  /**
   * Build an <option> element compatible with both browsers and Node StubDocument.
   *
   * :param value: Option value.
   * :param label: Visible label.
   * :return: Option element.
   */
  makeOption(value, label) {
    const opt = this.doc.createElement("option");
    opt.value = value;
    opt.textContent = label;
    return opt;
  }

  /**
   * Wire manual UI event handlers to the shared page operations.
   */
  bindHandlers() {
    this.el("baseline-filter-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleManualFilter();
    });

    this.el("filter-reset-btn")?.addEventListener("click", () => {
      this.handleResetFilter();
    });

    this.el("compute-estimator-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleManualEstimate();
    });

    this.el("est-stage-btn")?.addEventListener("click", () => {
      this.handleManualStageFromEstimator();
    });

    this.el("receipt-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleManualReceiptSubmit();
    });
  }

  /**
   * Read page-level facts from HTML elements, falling back to BenchmarkCatalog defaults
   * when running under StubDocument where static HTML text/attributes are blank.
   *
   * :param docOverride: Optional parsed document (e.g. from DOMParser).
   * :return: Plain pageFacts object.
   */
  static readPageFacts(docOverride) {
    const defaults = BenchmarkCatalog.DEFAULT_PAGE_FACTS;
    if (!docOverride) {
      return { ...defaults };
    }
    const partnerLink = docOverride.querySelector("#citeaudit-partner-link");
    const partnerUrl =
      partnerLink?.href ||
      partnerLink?.getAttribute?.("href") ||
      defaults.partnerUrl;
    const rawPartnerText = partnerLink?.textContent?.replace(/↗/g, "").trim() || "";
    const partnerName = rawPartnerText || defaults.partnerName;

    const guidelinesLink = docOverride.querySelector("#guidelines-link");
    const guidelinesUrl =
      guidelinesLink?.href ||
      guidelinesLink?.getAttribute?.("href") ||
      defaults.guidelinesUrl;

    const guidelinesSummary =
      docOverride.querySelector("#guidelines-summary")?.textContent?.trim() ||
      defaults.guidelinesSummary;

    const submissionPolicy =
      docOverride.querySelector("#submission-policy")?.textContent?.trim() ||
      defaults.submissionPolicy;

    return {
      registryName: defaults.registryName,
      guidelinesUrl,
      guidelinesSummary,
      submissionPolicy,
      partnerName,
      partnerUrl,
      partnerScope: defaults.partnerScope,
    };
  }

  /**
   * Return all benchmark IDs for action inputSchema enums.
   *
   * :return: Array of benchmark IDs.
   */
  benchmarkIds() {
    return BenchmarkCatalog.ids();
  }

  /**
   * Return all benchmark domains for action inputSchema enums.
   *
   * :return: Array of domain names.
   */
  domains() {
    return BenchmarkCatalog.domains();
  }

  /**
   * Return all GPU tier IDs for action inputSchema enums.
   *
   * :return: Array of GPU tier IDs.
   */
  gpuTierIds() {
    return ComputeEstimator.tierIds();
  }

  /**
   * Return a plain-JSON snapshot of ReproHub's state for this visitor:
   * all 6 canonical benchmarks, GPU tier rates, current Reproduction Plan + version,
   * this visitor's own submitted receipts (never other people's records), today's date,
   * and pageFacts (including partner link read from #citeaudit-partner-link).
   *
   * :return: Plain JSON state object.
   */
  getState() {
    const { isoDate, readableDate } = ReproHubStore.formatDatePair(ReproHubStore.clock());
    const receipts = this.store.listVisitorReceipts();
    return {
      today: isoDate,
      todayReadable: readableDate,
      domains: BenchmarkCatalog.domains(),
      benchmarks: BenchmarkCatalog.listAll(),
      gpuTiers: ComputeEstimator.listTiers(),
      version: this.store.version,
      reproductionPlan: this.store.getPlanSummary(),
      submittedReceipts: receipts,
      latestReceipt: receipts.length > 0 ? receipts[receipts.length - 1] : null,
      pageFacts: ReproHubPage.readPageFacts(this.doc),
    };
  }

  /**
   * Pure read: filter canonical baselines and optionally compare a claimed score.
   * Changes nothing on the page.
   *
   * :param args: Filter criteria.
   * :return: Plain JSON search result or refusal.
   */
  searchBaselines(args = {}) {
    return BenchmarkCatalog.searchBaselines(args);
  }

  /**
   * Pure read: deterministically estimate multi-seed GPU compute hours, VRAM fit/OOM,
   * and cloud USD cost. Changes nothing on the page.
   *
   * :param args: Object with benchmarkId, seeds, gpuTier.
   * :return: Plain JSON quote or refusal.
   */
  estimateCompute(args = {}) {
    return ComputeEstimator.estimate(args);
  }

  /**
   * Reversible write: add or update one benchmark configuration in the visible
   * Reproduction Plan and increment version. Refuses OOM GPU tiers without changing state
   * or moving focus.
   *
   * :param args: Object with benchmarkId, seeds, gpuTier.
   * :return: Updated plan receipt or refusal.
   */
  stageConfig(args = {}) {
    const result = this.store.stageConfig(args);
    if (!result.ok) {
      return result;
    }
    this.clearPanelError("plan-error");
    this.clearPanelError("est-error");
    this.renderPlan();
    return result;
  }

  /**
   * Reversible write: remove one benchmark configuration from the visible Reproduction Plan
   * and increment version. Refuses unknown or unstaged IDs without changing state.
   *
   * :param args: Object with benchmarkId.
   * :return: Updated plan receipt or refusal.
   */
  removeStagedConfig(args = {}) {
    const result = this.store.removeStagedConfig(args);
    if (!result.ok) {
      return result;
    }
    this.clearPanelError("plan-error");
    this.renderPlan();
    return result;
  }

  /**
   * Read-only validation check for submitReceipt, shared with AssistantMount.reviewDetails().
   *
   * :param args: Candidate receipt arguments.
   * :return: Validated preview details or refusal { ok: false, field, reason }.
   */
  checkReceipt(args = {}) {
    return this.store.checkReceipt(args);
  }

  /**
   * Irreversible operation: record a Reproduction Verification Receipt for the current
   * Reproduction Plan, clear the active staging plan, increment version, and render the
   * receipt without moving focus or erasing form fields the visitor may be typing in.
   *
   * :param args: Submission arguments.
   * :return: Recorded receipt or refusal { ok: false, field, reason }.
   */
  submitReceipt(args = {}) {
    const result = this.store.submitReceipt(args);
    if (!result.ok) {
      return result;
    }
    this.clearPanelError("receipt-error");
    this.clearPanelError("plan-error");
    this.renderPlan();
    this.renderReceipts();
    return result;
  }

  /**
   * Hide and clear an error alert element without moving focus. Also removes any transient
   * inline error nodes previously registered in provided("#" + errorId + " .inline-error").
   *
   * :param errorId: Alert element ID.
   */
  clearPanelError(errorId) {
    const box = this.el(errorId);
    if (!box) {
      return;
    }
    box.textContent = "";
    box.hidden = true;
    for (const child of [...box.children]) {
      if (typeof child?.remove === "function") {
        child.remove();
      }
    }
    box.replaceChildren();
  }

  /**
   * Display a refusal message in a panel alert element.
   *
   * :param errorId: Alert element ID.
   * :param message: Human-readable refusal message.
   */
  showPanelError(errorId, message) {
    const box = this.el(errorId);
    if (!box) {
      return;
    }
    box.textContent = message;
    box.hidden = false;
  }

  /**
   * Manual UI handler for filtering baselines and auditing a claimed score on the page.
   */
  handleManualFilter() {
    const domain = this.el("filter-domain")?.value || undefined;
    const benchmarkId = this.el("filter-benchmark")?.value || undefined;
    const rawVram = this.el("filter-max-vram")?.value ?? "";
    const rawClaimed = this.el("filter-claimed-score")?.value ?? "";

    const filters = {};
    if (domain) {
      filters.domain = domain;
    }
    if (benchmarkId) {
      filters.benchmarkId = benchmarkId;
    }
    if (rawVram !== "") {
      filters.maxVramGb = Number(rawVram);
    }
    if (rawClaimed !== "") {
      filters.claimedScore = Number(rawClaimed);
    }

    const result = this.searchBaselines(filters);
    if (!result.ok) {
      this.showPanelError("filter-error", result.reason);
      return;
    }

    this.clearPanelError("filter-error");
    this.renderCatalogRows(result.benchmarks);
    this.renderComparisonBanner(result.benchmarks, result.appliedFilters.claimedScore);
  }

  /**
   * Manual UI handler for resetting catalog filter controls back to all 6 recipes.
   */
  handleResetFilter() {
    if (this.el("filter-domain")) this.el("filter-domain").value = "";
    if (this.el("filter-benchmark")) this.el("filter-benchmark").value = "";
    if (this.el("filter-max-vram")) this.el("filter-max-vram").value = "";
    if (this.el("filter-claimed-score")) this.el("filter-claimed-score").value = "";
    this.clearPanelError("filter-error");
    this.renderCatalogRows(BenchmarkCatalog.listAll());
    this.renderComparisonBanner([], null);
  }

  /**
   * Read the current values of the Compute Estimator controls.
   *
   * :return: Object with benchmarkId, seeds, gpuTier.
   */
  readEstimatorInputs() {
    return {
      benchmarkId: this.el("est-benchmark")?.value || "",
      seeds: Number(this.el("est-seeds")?.value ?? 0),
      gpuTier: this.el("est-gpu-tier")?.value || "",
    };
  }

  /**
   * Manual UI handler for calculating a compute quote.
   */
  handleManualEstimate() {
    const quote = this.estimateCompute(this.readEstimatorInputs());
    if (!quote.ok) {
      this.showPanelError("est-error", quote.reason);
      this.renderEstimatorQuote(quote);
      return;
    }
    this.clearPanelError("est-error");
    this.renderEstimatorQuote(quote);
  }

  /**
   * Manual UI handler for staging the current estimator configuration into the plan.
   */
  handleManualStageFromEstimator() {
    const inputs = this.readEstimatorInputs();
    const res = this.stageConfig(inputs);
    if (!res.ok) {
      this.showPanelError("est-error", res.reason);
      if (res.field === "seeds") {
        this.el("est-seeds")?.focus();
      } else if (res.field === "gpuTier") {
        this.el("est-gpu-tier")?.focus();
      }
      return;
    }
    const quote = this.estimateCompute(inputs);
    this.renderEstimatorQuote(quote);
  }

  /**
   * Manual UI handler for submitting the Reproduction Verification Receipt form.
   */
  handleManualReceiptSubmit() {
    const contributorEl = this.el("receipt-contributor");
    const affiliationEl = this.el("receipt-affiliation");
    const scoreEl = this.el("receipt-observed-score");
    const notesEl = this.el("receipt-notes");

    contributorEl?.setCustomValidity("");
    affiliationEl?.setCustomValidity("");
    scoreEl?.setCustomValidity("");
    notesEl?.setCustomValidity("");

    const rawScore = scoreEl?.value ?? "";
    const args = {
      contributorName: contributorEl?.value ?? "",
      affiliation: affiliationEl?.value ?? "",
      expectedVersion: this.store.version,
    };
    if (rawScore !== "") {
      args.observedScore = Number(rawScore);
    }
    if (notesEl?.value) {
      args.notes = notesEl.value;
    }

    const result = this.submitReceipt(args);
    if (!result.ok) {
      this.showPanelError("receipt-error", result.reason);
      const fieldMap = {
        contributorName: contributorEl,
        affiliation: affiliationEl,
        observedScore: scoreEl,
        notes: notesEl,
      };
      const target = fieldMap[result.field];
      if (target) {
        target.setCustomValidity(result.reason);
        target.focus();
      }
      return;
    }

    if (contributorEl) contributorEl.value = "";
    if (affiliationEl) affiliationEl.value = "";
    if (scoreEl) scoreEl.value = "";
    if (notesEl) notesEl.value = "";
  }

  /**
   * Render the canonical benchmark comparison matrix rows.
   *
   * :param benchmarks: Array of benchmark objects (optionally with .comparison).
   */
  renderCatalogRows(benchmarks) {
    const countEl = this.el("baseline-results-count");
    if (countEl) {
      countEl.textContent = `Showing ${benchmarks.length} of ${BenchmarkCatalog.RECIPES.length} canonical baseline recipes`;
    }

    const tbody = this.el("baseline-table-body");
    if (!tbody) {
      return;
    }

    const rows = [];
    for (const item of benchmarks) {
      const tr = this.make("tr", "", "catalog-row");

      const titleCell = this.make("td", "", "cell-benchmark");
      titleCell.append(
        this.make("strong", item.title, "benchmark-title"),
        this.make("code", item.id, "benchmark-id"),
      );

      const domainCell = this.make("td", "", "cell-domain");
      domainCell.append(this.make("span", item.domain, "domain-tag"));

      const scoreCell = this.make("td", "", "cell-numeric");
      scoreCell.append(this.make("strong", item.canonicalDisplay, "canonical-score"));
      if (item.legacyLabel) {
        scoreCell.append(this.make("span", item.legacyLabel, "legacy-caption"));
      }
      if (item.comparison) {
        const badgeClass = item.comparison.flagPitfall
          ? "status-badge status-flagged"
          : "status-badge status-ok";
        const deltaPrefix = item.comparison.signedDelta > 0 ? "+" : "";
        scoreCell.append(
          this.make(
            "span",
            `Claimed ${item.comparison.claimedFormatted} (${deltaPrefix}${item.comparison.signedDelta} ${item.unit})`,
            badgeClass,
          ),
        );
      }

      const protocolCell = this.make("td", "", "cell-protocol");
      protocolCell.append(
        this.make("p", item.recipeSummary, "recipe-summary"),
        this.make("p", item.pitfallSummary, "pitfall-note"),
      );

      const hwCell = this.make("td", "", "cell-numeric");
      hwCell.append(
        this.make("span", `${item.minVramGb} GB min VRAM`, "vram-spec"),
        this.make(
          "span",
          `${item.a100GpuHoursPerSeed.toFixed(1)} A100 hrs/seed · ${item.defaultSeeds} seed${item.defaultSeeds === 1 ? "" : "s"}`,
          "hours-spec",
        ),
      );

      const actionCell = this.make("td", "", "cell-action");
      const defaultTier = item.minVramGb <= 24 ? "a100_80gb" : "a100_80gb";
      const stageBtn = this.make("button", "Stage Canonical", "btn-secondary btn-compact");
      stageBtn.type = "button";
      stageBtn.setAttribute("data-benchmark-id", item.id);
      stageBtn.addEventListener("click", () => {
        this.stageConfig({
          benchmarkId: item.id,
          seeds: item.defaultSeeds,
          gpuTier: defaultTier,
        });
      });
      actionCell.append(stageBtn);

      tr.append(titleCell, domainCell, scoreCell, protocolCell, hwCell, actionCell);
      rows.push(tr);
    }

    tbody.replaceChildren(...rows);
  }

  /**
   * Render the claimed-score gap & pitfall audit banner when a score comparison runs.
   *
   * :param benchmarks: Filtered benchmark list.
   * :param claimedScore: Numeric score or null.
   */
  renderComparisonBanner(benchmarks, claimedScore) {
    const banner = this.el("comparison-audit-banner");
    if (!banner) {
      return;
    }
    if (claimedScore === null || claimedScore === undefined || benchmarks.length === 0) {
      banner.hidden = true;
      banner.replaceChildren();
      return;
    }

    const cards = [];
    for (const item of benchmarks) {
      if (!item.comparison) continue;
      const comp = item.comparison;
      const tone = comp.flagPitfall ? "audit-card audit-flagged" : "audit-card audit-ok";
      const card = this.make("div", "", tone);
      const label = comp.flagPitfall ? "Pitfall / Baseline Gap Flagged" : "Within Canonical Range";
      card.append(
        this.make("strong", `${item.title} — ${label}`, "audit-heading"),
        this.make("p", comp.diagnostic, "audit-diagnostic"),
      );
      cards.push(card);
    }
    banner.replaceChildren(...cards);
    banner.hidden = cards.length === 0;
  }

  /**
   * Render a compute quote (or OOM summary) inside #est-result-panel.
   *
   * :param quote: Result from ComputeEstimator.estimate().
   */
  renderEstimatorQuote(quote) {
    const panel = this.el("est-result-panel");
    if (!panel || !quote) {
      return;
    }

    if (!quote.ok) {
      const box = this.make("div", "", "quote-box quote-oom");
      box.append(
        this.make(
          "strong",
          quote.oom ? "VRAM Insufficiency (OOM Refused)" : "Invalid Compute Request",
          "quote-status-title",
        ),
        this.make("p", quote.reason, "quote-reason"),
      );
      panel.replaceChildren(box);
      return;
    }

    const box = this.make("div", "", "quote-box quote-ok");
    const header = this.make("div", "", "quote-header");
    header.append(
      this.make("strong", `${quote.benchmarkTitle} · ${quote.seeds} seed${quote.seeds === 1 ? "" : "s"}`, "quote-title"),
      this.make("span", `Fits VRAM (${quote.minVramGb} GB req ≤ ${quote.tierVramGb} GB ${quote.gpuLabel})`, "status-badge status-ok"),
    );

    const grid = this.make("dl", "", "quote-metrics");
    const pairs = [
      ["GPU Hardware Tier", `${quote.gpuLabel} (${quote.hourlyRate})`],
      ["Wall-Clock / Tier GPU-Hours", `${quote.totalGpuHours.toFixed(2)} hrs`],
      ["A100-Equivalent Compute", `${quote.a100EquivalentHours.toFixed(2)} A100 GPU-hrs`],
      ["Estimated Cloud Cost", quote.estimatedCost],
    ];
    for (const [termText, descText] of pairs) {
      grid.append(this.make("dt", termText), this.make("dd", descText));
    }

    box.append(header, grid);
    panel.replaceChildren(box);
  }

  /**
   * Render the active Reproduction Plan workspace table and totals.
   */
  renderPlan() {
    const summary = this.store.getPlanSummary();

    const verEl = this.el("plan-version");
    if (verEl) {
      verEl.textContent = `Plan v${summary.version}`;
    }

    const countEl = this.el("plan-item-count");
    if (countEl) {
      countEl.textContent = `${summary.itemCount} configuration${summary.itemCount === 1 ? "" : "s"}`;
    }

    const hoursEl = this.el("plan-total-hours");
    if (hoursEl) {
      hoursEl.textContent = `${summary.totalGpuHours.toFixed(2)} GPU-hrs`;
    }

    const costEl = this.el("plan-total-cost");
    if (costEl) {
      costEl.textContent = summary.totalEstimatedCost;
    }

    const emptyNote = this.el("plan-empty-note");
    const table = this.el("plan-table");
    const tbody = this.el("plan-table-body");

    if (emptyNote) {
      emptyNote.hidden = summary.itemCount > 0;
    }
    if (table) {
      table.hidden = summary.itemCount === 0;
    }
    if (!tbody) {
      return;
    }

    const rows = [];
    for (const item of summary.items) {
      const tr = this.make("tr", "", "plan-row");
      const nameCell = this.make("td", "", "cell-benchmark");
      nameCell.append(
        this.make("strong", item.benchmarkTitle),
        this.make("code", item.benchmarkId, "benchmark-id"),
      );
      const seedsCell = this.make("td", String(item.seeds), "cell-numeric");
      const tierCell = this.make("td", item.gpuLabel);
      const hoursCell = this.make("td", `${item.totalGpuHours.toFixed(2)} hrs`, "cell-numeric");
      const costCell = this.make("td", item.estimatedCost, "cell-numeric");

      const actionCell = this.make("td", "", "cell-action");
      const removeBtn = this.make("button", "Remove", "btn-ghost btn-compact");
      removeBtn.type = "button";
      removeBtn.setAttribute("data-remove-id", item.benchmarkId);
      removeBtn.addEventListener("click", () => {
        this.removeStagedConfig({ benchmarkId: item.benchmarkId });
      });
      actionCell.append(removeBtn);

      tr.append(nameCell, seedsCell, tierCell, hoursCell, costCell, actionCell);
      rows.push(tr);
    }

    tbody.replaceChildren(...rows);
  }

  /**
   * Render this visitor's submitted verification receipts in the session log.
   */
  renderReceipts() {
    const receipts = this.store.listVisitorReceipts();
    const banner = this.el("latest-receipt-banner");
    const emptyEl = this.el("visitor-receipts-empty");
    const listEl = this.el("visitor-receipts-list");

    if (emptyEl) {
      emptyEl.hidden = receipts.length > 0;
    }

    if (banner) {
      if (receipts.length === 0) {
        banner.hidden = true;
        banner.replaceChildren();
      } else {
        const latest = receipts[receipts.length - 1];
        banner.hidden = false;
        banner.replaceChildren(
          this.make(
            "strong",
            `Recorded ${latest.receiptCode} (${latest.recordedDateReadable})`,
            "receipt-banner-title",
          ),
          this.make(
            "p",
            `${latest.contributorName} (${latest.affiliation}) — ${latest.itemCount} benchmark configuration${latest.itemCount === 1 ? "" : "s"}, ${latest.totalGpuHours.toFixed(2)} GPU-hrs, ${latest.totalEstimatedCost}.`,
            "receipt-banner-body",
          ),
        );
      }
    }

    if (!listEl) {
      return;
    }

    const cards = [];
    for (let i = receipts.length - 1; i >= 0; i -= 1) {
      const rec = receipts[i];
      const card = this.make("article", "", "receipt-card");
      const meta = [
        `Contributor: ${rec.contributorName} (${rec.affiliation})`,
        `Recorded: ${rec.recordedDateReadable}`,
        `Total Compute: ${rec.totalGpuHours.toFixed(2)} GPU-hrs (${rec.totalEstimatedCost})`,
      ];
      if (rec.observedScore !== null && rec.observedScore !== undefined) {
        meta.push(`Observed Score: ${rec.observedScore}`);
      }
      if (rec.notes) {
        meta.push(`Notes: ${rec.notes}`);
      }
      const itemsLine = rec.items
        .map((it) => `${it.benchmarkId} × ${it.seeds} (${it.gpuLabel}, ${it.estimatedCost})`)
        .join(" · ");

      card.append(
        this.make("h4", `${rec.receiptCode} — Plan v${rec.submittedPlanVersion}`, "receipt-card-heading"),
        this.make("p", itemsLine, "receipt-card-items"),
        this.make("p", meta.join(" | "), "receipt-card-meta"),
      );
      cards.push(card);
    }

    listEl.replaceChildren(...cards);
  }
}

/**
 * Shared singleton wrapper expected by site-actions.js and site.js.
 */
export class App {
  static page = new ReproHubPage(typeof document !== "undefined" ? document : null);
}
