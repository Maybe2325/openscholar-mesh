// Shared page controller for ReproHub. Both the page's native HTML controls and
// site-actions.js call App.page's methods so manual interaction and agent tool calls
// enforce identical validation and rendering rules.

import { BenchmarkCatalog } from "./benchmark-catalog.js";
import { ComputeEstimator } from "./compute-estimator.js";
import {
  bindLanguageToggle,
  getLanguage,
  localizeDiagnostic,
  localizeDomain,
  localizeEstimatorReason,
  localizeRecipe,
  onLanguageChange,
  t,
} from "./i18n.js";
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
    this.activeCatalogFilters = null;
    this.lastEstimatorInputs = {
      benchmarkId: "imagenet1k-resnet50-torch2",
      seeds: 5,
      gpuTier: "a100_80gb",
    };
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
    if (!this.doc) {
      return null;
    }
    if (this.doc.knownIds instanceof Set && !this.doc.knownIds.has(id)) {
      return null;
    }
    return this.doc.getElementById(id);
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
    bindLanguageToggle(this.doc);
    this.unsubscribeLang = onLanguageChange(() => {
      this.refreshLanguage();
    });
    this.populateSelects({ initial: true });
    this.bindHandlers();
    this.renderCatalogRows(BenchmarkCatalog.listAll());
    const initialQuote = ComputeEstimator.estimate(this.lastEstimatorInputs);
    this.renderEstimatorQuote(initialQuote);
    this.renderPlan();
    this.renderReceipts();
  }

  /**
   * Re-render dynamic dropdowns, catalog table, estimator quote, plan, and receipts
   * when the visitor toggles between English ("en") and Simplified Chinese ("zh-CN").
   */
  refreshLanguage() {
    if (!this.doc) {
      return;
    }
    this.populateSelects({ initial: false });
    if (this.activeCatalogFilters) {
      const result = this.searchBaselines(this.activeCatalogFilters);
      if (result.ok) {
        this.renderCatalogRows(result.benchmarks);
        this.renderComparisonBanner(result.benchmarks, result.appliedFilters.claimedScore);
      }
    } else {
      this.renderCatalogRows(BenchmarkCatalog.listAll());
      this.renderComparisonBanner([], null);
    }
    this.renderEstimatorQuote(this.estimateCompute(this.lastEstimatorInputs));
    this.renderPlan();
    this.renderReceipts();
  }

  /**
   * Populate domain, benchmark, and GPU tier dropdown controls from canonical catalogs.
   *
   * :param options: { initial: boolean } controlling whether default values are assigned.
   */
  populateSelects(options = { initial: true }) {
    const lang = getLanguage();
    const isInitial = Boolean(options?.initial);

    const filterDomain = this.el("filter-domain");
    if (filterDomain) {
      const prev = isInitial ? "" : filterDomain.value || "";
      const opts = [this.makeOption("", t("catalog.allDomains", {}, lang))];
      for (const domain of BenchmarkCatalog.domains()) {
        opts.push(this.makeOption(domain, localizeDomain(domain, lang)));
      }
      filterDomain.replaceChildren(...opts);
      filterDomain.value = prev;
    }

    const filterBenchmark = this.el("filter-benchmark");
    if (filterBenchmark) {
      const prev = isInitial ? "" : filterBenchmark.value || "";
      const opts = [this.makeOption("", t("catalog.allBenchmarks", {}, lang))];
      for (const recipe of BenchmarkCatalog.RECIPES) {
        const localized = localizeRecipe(recipe, lang);
        opts.push(this.makeOption(recipe.id, `${localized.title} [${recipe.id}]`));
      }
      filterBenchmark.replaceChildren(...opts);
      filterBenchmark.value = prev;
    }

    const estBenchmark = this.el("est-benchmark");
    if (estBenchmark) {
      const prev =
        isInitial || !estBenchmark.value
          ? "imagenet1k-resnet50-torch2"
          : estBenchmark.value;
      const opts = [];
      for (const recipe of BenchmarkCatalog.RECIPES) {
        const localized = localizeRecipe(recipe, lang);
        opts.push(
          this.makeOption(
            recipe.id,
            t(
              "estimator.optionRecipe",
              {
                title: localized.title,
                vram: recipe.minVramGb,
                hours: recipe.a100GpuHoursPerSeed,
              },
              lang,
            ),
          ),
        );
      }
      estBenchmark.replaceChildren(...opts);
      estBenchmark.value = prev;
    }

    const estSeeds = this.el("est-seeds");
    if (estSeeds && !estSeeds.value) {
      estSeeds.value = "5";
    }

    const estTier = this.el("est-gpu-tier");
    if (estTier) {
      const prev = isInitial || !estTier.value ? "a100_80gb" : estTier.value;
      const opts = [];
      for (const tier of ComputeEstimator.GPU_TIERS) {
        opts.push(
          this.makeOption(tier.id, `${tier.label} — ${tier.hourlyRateText}`),
        );
      }
      estTier.replaceChildren(...opts);
      estTier.value = prev;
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

    this.activeCatalogFilters = Object.keys(filters).length > 0 ? { ...filters } : null;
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
    this.activeCatalogFilters = null;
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
    const inputs = this.readEstimatorInputs();
    this.lastEstimatorInputs = { ...inputs };
    const quote = this.estimateCompute(inputs);
    if (!quote.ok) {
      this.showPanelError("est-error", localizeEstimatorReason(quote, getLanguage()));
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
    this.lastEstimatorInputs = { ...inputs };
    const res = this.stageConfig(inputs);
    if (!res.ok) {
      this.showPanelError("est-error", localizeEstimatorReason(res, getLanguage()));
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
    const lang = getLanguage();
    const countEl = this.el("baseline-results-count");
    if (countEl) {
      countEl.textContent = t(
        "catalog.resultsCount",
        {
          shown: benchmarks.length,
          total: BenchmarkCatalog.RECIPES.length,
        },
        lang,
      );
    }

    const tbody = this.el("baseline-table-body");
    if (!tbody) {
      return;
    }

    const rows = [];
    for (const rawItem of benchmarks) {
      const item = localizeRecipe(rawItem, lang);
      const tr = this.make("tr", "", "catalog-row");

      const titleCell = this.make("td", "", "cell-benchmark");
      titleCell.append(
        this.make("strong", item.title, "benchmark-title"),
        this.make("code", item.id, "benchmark-id"),
      );

      const domainCell = this.make("td", "", "cell-domain");
      domainCell.append(
        this.make("span", localizeDomain(item.domain, lang), "domain-tag"),
      );

      const scoreCell = this.make("td", "", "cell-numeric");
      scoreCell.append(this.make("strong", item.canonicalDisplay, "canonical-score"));
      if (item.legacyLabel) {
        scoreCell.append(this.make("span", item.legacyLabel, "legacy-caption"));
      }
      if (rawItem.comparison) {
        const badgeClass = rawItem.comparison.flagPitfall
          ? "status-badge status-flagged"
          : "status-badge status-ok";
        const deltaPrefix = rawItem.comparison.signedDelta > 0 ? "+" : "";
        scoreCell.append(
          this.make(
            "span",
            t(
              "catalog.claimedBadge",
              {
                claimed: rawItem.comparison.claimedFormatted,
                delta: `${deltaPrefix}${rawItem.comparison.signedDelta}`,
                unit: item.unit,
              },
              lang,
            ),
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
      const hoursKey =
        item.defaultSeeds === 1 ? "catalog.hoursSpecOne" : "catalog.hoursSpecMany";
      hwCell.append(
        this.make(
          "span",
          t("catalog.minVramSpec", { vram: item.minVramGb }, lang),
          "vram-spec",
        ),
        this.make(
          "span",
          t(
            hoursKey,
            {
              hours: item.a100GpuHoursPerSeed.toFixed(1),
              seeds: item.defaultSeeds,
            },
            lang,
          ),
          "hours-spec",
        ),
      );

      const actionCell = this.make("td", "", "cell-action");
      const defaultTier = "a100_80gb";
      const stageBtn = this.make(
        "button",
        t("catalog.stageCanonicalBtn", {}, lang),
        "btn-secondary btn-compact",
      );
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

    const lang = getLanguage();
    const cards = [];
    for (const rawItem of benchmarks) {
      if (!rawItem.comparison) continue;
      const item = localizeRecipe(rawItem, lang);
      const comp = rawItem.comparison;
      const tone = comp.flagPitfall ? "audit-card audit-flagged" : "audit-card audit-ok";
      const card = this.make("div", "", tone);
      const label = comp.flagPitfall
        ? t("catalog.auditFlagged", {}, lang)
        : t("catalog.auditOk", {}, lang);
      card.append(
        this.make("strong", `${item.title} — ${label}`, "audit-heading"),
        this.make("p", localizeDiagnostic(comp, lang), "audit-diagnostic"),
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
    const lang = getLanguage();

    if (!quote.ok) {
      const box = this.make("div", "", "quote-box quote-oom");
      box.append(
        this.make(
          "strong",
          quote.oom
            ? t("estimator.oomTitle", {}, lang)
            : t("estimator.invalidTitle", {}, lang),
          "quote-status-title",
        ),
        this.make("p", localizeEstimatorReason(quote, lang), "quote-reason"),
      );
      panel.replaceChildren(box);
      return;
    }

    const recipe = BenchmarkCatalog.byId(quote.benchmarkId);
    const localizedTitle = recipe
      ? localizeRecipe(recipe, lang).title
      : quote.benchmarkTitle;

    const box = this.make("div", "", "quote-box quote-ok");
    const header = this.make("div", "", "quote-header");
    const titleKey =
      quote.seeds === 1 ? "estimator.quoteTitleOne" : "estimator.quoteTitleMany";
    header.append(
      this.make(
        "strong",
        t(titleKey, { title: localizedTitle, seeds: quote.seeds }, lang),
        "quote-title",
      ),
      this.make(
        "span",
        t(
          "estimator.fitsVramBadge",
          {
            minVram: quote.minVramGb,
            tierVram: quote.tierVramGb,
            gpuLabel: quote.gpuLabel,
          },
          lang,
        ),
        "status-badge status-ok",
      ),
    );

    const grid = this.make("dl", "", "quote-metrics");
    const pairs = [
      [t("estimator.dtTier", {}, lang), `${quote.gpuLabel} (${quote.hourlyRate})`],
      [
        t("estimator.dtWallHours", {}, lang),
        t("estimator.ddWallHours", { hours: quote.totalGpuHours.toFixed(2) }, lang),
      ],
      [
        t("estimator.dtA100Hours", {}, lang),
        t("estimator.ddA100Hours", { hours: quote.a100EquivalentHours.toFixed(2) }, lang),
      ],
      [t("estimator.dtCost", {}, lang), quote.estimatedCost],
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
    const lang = getLanguage();
    const summary = this.store.getPlanSummary();

    const verEl = this.el("plan-version");
    if (verEl) {
      verEl.textContent = t("workspace.planVersion", { version: summary.version }, lang);
    }

    const countEl = this.el("plan-item-count");
    if (countEl) {
      countEl.textContent =
        summary.itemCount === 1
          ? t("workspace.itemCountOne", {}, lang)
          : t("workspace.itemCountMany", { count: summary.itemCount }, lang);
    }

    const hoursEl = this.el("plan-total-hours");
    if (hoursEl) {
      hoursEl.textContent = t(
        "workspace.totalHours",
        { hours: summary.totalGpuHours.toFixed(2) },
        lang,
      );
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
      const recipe = BenchmarkCatalog.byId(item.benchmarkId);
      const localizedTitle = recipe
        ? localizeRecipe(recipe, lang).title
        : item.benchmarkTitle;
      const tr = this.make("tr", "", "plan-row");
      const nameCell = this.make("td", "", "cell-benchmark");
      nameCell.append(
        this.make("strong", localizedTitle),
        this.make("code", item.benchmarkId, "benchmark-id"),
      );
      const seedsCell = this.make("td", String(item.seeds), "cell-numeric");
      const tierCell = this.make("td", item.gpuLabel);
      const hoursCell = this.make(
        "td",
        t("workspace.rowHours", { hours: item.totalGpuHours.toFixed(2) }, lang),
        "cell-numeric",
      );
      const costCell = this.make("td", item.estimatedCost, "cell-numeric");

      const actionCell = this.make("td", "", "cell-action");
      const removeBtn = this.make(
        "button",
        t("workspace.removeBtn", {}, lang),
        "btn-ghost btn-compact",
      );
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
    const lang = getLanguage();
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
        const bodyKey =
          latest.itemCount === 1
            ? "workspace.receiptBannerBodyOne"
            : "workspace.receiptBannerBodyMany";
        banner.hidden = false;
        banner.replaceChildren(
          this.make(
            "strong",
            t(
              "workspace.receiptBannerTitle",
              {
                code: latest.receiptCode,
                date: latest.recordedDateReadable,
              },
              lang,
            ),
            "receipt-banner-title",
          ),
          this.make(
            "p",
            t(
              bodyKey,
              {
                name: latest.contributorName,
                affiliation: latest.affiliation,
                count: latest.itemCount,
                hours: latest.totalGpuHours.toFixed(2),
                cost: latest.totalEstimatedCost,
              },
              lang,
            ),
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
        t(
          "workspace.receiptMetaContributor",
          { name: rec.contributorName, affiliation: rec.affiliation },
          lang,
        ),
        t("workspace.receiptMetaRecorded", { date: rec.recordedDateReadable }, lang),
        t(
          "workspace.receiptMetaCompute",
          {
            hours: rec.totalGpuHours.toFixed(2),
            cost: rec.totalEstimatedCost,
          },
          lang,
        ),
      ];
      if (rec.observedScore !== null && rec.observedScore !== undefined) {
        meta.push(
          t("workspace.receiptMetaObserved", { score: rec.observedScore }, lang),
        );
      }
      if (rec.notes) {
        meta.push(t("workspace.receiptMetaNotes", { notes: rec.notes }, lang));
      }
      const itemsLine = rec.items
        .map((it) => `${it.benchmarkId} × ${it.seeds} (${it.gpuLabel}, ${it.estimatedCost})`)
        .join(" · ");

      card.append(
        this.make(
          "h4",
          t(
            "workspace.receiptCardHeading",
            { code: rec.receiptCode, version: rec.submittedPlanVersion },
            lang,
          ),
          "receipt-card-heading",
        ),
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
