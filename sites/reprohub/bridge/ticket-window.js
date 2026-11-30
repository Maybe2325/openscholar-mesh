// Cross-origin baseline discrepancy ticket window shared by ReproHub with trusted
// scholarly verification peers (CiteAudit). Registered in bridge/bridge-actions.js.
//
// Runs inside ReproHub's own window so the visitor inspects the canonical vs claimed
// baseline gap and types their own name and contact email directly on ReproHub.
// Only non-PII ticket metadata (ticketCode, benchmarkId, canonicalScore, claimedScore, gap)
// is returned to the calling site's assistant.

import { BenchmarkCatalog } from "../js/benchmark-catalog.js";
import {
  detectInitialLanguage,
  getLanguage,
  localizeDiagnostic,
  localizeRecipe,
  onLanguageChange,
  setLanguage,
  syncToggleButton,
  t,
} from "../js/i18n.js";
import { ReproHubStore } from "../js/reprohub-store.js";

/**
 * Windowed cross-origin irreversible action for filing a baseline discrepancy ticket.
 */
export class TicketWindow {
  /**
   * Exact origins permitted to invoke this cross-origin write. Never "*".
   */
  static CALLERS = [
    "https://citeaudit-mesh.pages.dev",
  ];

  /**
   * Reporter contact fields entered only inside ReproHub's own window.
   */
  static FIELDS = [
    {
      name: "reporterName",
      label: "Your Full Name",
      labelKey: "ticket.labelName",
      type: "text",
      autocomplete: "name",
      maxLength: 80,
      placeholder: "e.g. Dr. Maya Lin",
      placeholderKey: "ticket.placeholderName",
    },
    {
      name: "reporterEmail",
      label: "Institutional or Contact Email",
      labelKey: "ticket.labelEmail",
      type: "email",
      autocomplete: "email",
      maxLength: 120,
      placeholder: "e.g. mlin@university.edu",
      placeholderKey: "ticket.placeholderEmail",
    },
  ];

  static SITE_NAME = "ReproHub Baseline Registry";
  static CONFIRM_LABEL = "Submit discrepancy ticket";
  static CANCEL_LABEL = "Close without filing";

  /**
   * Action definition registered with the bridge ActionRegistry.
   *
   * :return: Action definition object.
   */
  static definition() {
    return {
      name: "open_discrepancy_ticket",
      description:
        "File a baseline discrepancy ticket on ReproHub in one call. Call website_search_baselines or website_get_reprohub_state first for valid benchmarkId values. A window opens on ReproHub where the visitor reviews the canonical vs claimed score gap and enters their own name and email directly on ReproHub, so NEVER ask for or pass visitor names, emails, or personal details. Returns ok true with ticketCode, benchmarkId, canonicalScore, claimedScore, and gap once confirmed, or ok false if refused or closed.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: TicketWindow.CALLERS,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["benchmarkId", "claimedScore", "reportedIssue"],
        properties: {
          benchmarkId: {
            type: "string",
            enum: BenchmarkCatalog.ids(),
            description:
              "Canonical benchmark recipe ID from website_get_reprohub_state or website_search_baselines.",
          },
          claimedScore: {
            type: "number",
            minimum: 0,
            maximum: 1000,
            description: "Baseline metric score claimed in the manuscript under audit.",
          },
          reportedIssue: {
            type: "string",
            minLength: 5,
            maxLength: 240,
            description:
              "Technical summary of the reported baseline discrepancy (5 to 240 chars). Never include visitor names, emails, or personal contact details.",
          },
        },
      },
      execute: TicketWindow.start,
    };
  }

  /**
   * Validate non-PII discrepancy arguments first; if valid, render the confirmation and
   * contact form inside ReproHub's own window.
   *
   * :param args: Scholarly discrepancy arguments.
   * :param context: Bridge execution context with callerOrigin.
   * :return: Immediate refusal object or Promise of visitor decision.
   */
  static start(args, context) {
    const store = new ReproHubStore();
    const validation = store.validateDiscrepancyRequest(args);
    if (!validation.ok) {
      return {
        ok: false,
        reason: validation.reason,
      };
    }

    if (typeof window !== "undefined") {
      const detected = detectInitialLanguage();
      if (detected !== getLanguage()) {
        setLanguage(detected, typeof document !== "undefined" ? document : null);
      }
    }

    const state = {
      store,
      request: args,
      validation,
      caller: TicketWindow.hostOf(context?.callerOrigin),
      lang: getLanguage(),
      inputs: {},
      labels: {},
      messages: {},
      refs: {},
      done: false,
      outcome: null,
    };
    return new Promise(TicketWindow.showForm.bind(null, state));
  }

  /**
   * Render the discrepancy summary and reporter form into ReproHub's window document.
   *
   * :param state: Window session state.
   * :param resolve: Resolves the bridge execution promise.
   */
  static showForm(state, resolve) {
    state.resolve = resolve;
    TicketWindow.addStyles();
    const headerEl = TicketWindow.header(state);
    const box = TicketWindow.element("main", "", "ticket-window-main");
    state.box = box;
    box.append(
      TicketWindow.intro(state),
      TicketWindow.summaryCard(state),
      TicketWindow.form(state, box),
    );
    document.body.append(headerEl, box);
    TicketWindow.applyWindowLanguage(state, state.lang);
    state.unsubscribeLang = onLanguageChange((nextLang) => {
      TicketWindow.applyWindowLanguage(state, nextLang);
    });
    state.inputs[TicketWindow.FIELDS[0].name]?.focus();
  }

  /**
   * Attach ReproHub's stylesheet when document.head is available.
   */
  static addStyles() {
    if (!document.head) {
      return;
    }
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    document.head.append(sheet);
  }

  /**
   * Build the top brand bar identifying ReproHub's origin window plus language toggle.
   */
  static header(state) {
    const header = TicketWindow.element("header", "", "ticket-window-header");
    const brand = TicketWindow.element("span", TicketWindow.SITE_NAME, "brand");
    const right = TicketWindow.element("div", "", "ticket-window-header-actions");
    const tag = TicketWindow.element(
      "span",
      "Verified Baseline Discrepancy Filing",
      "ticket-window-tag",
    );
    const toggleBtn = TicketWindow.element(
      "button",
      "EN | 简体中文",
      "lang-toggle-btn ticket-lang-btn",
    );
    toggleBtn.id = "lang-toggle-btn";
    toggleBtn.type = "button";
    syncToggleButton(toggleBtn, state.lang);
    toggleBtn.addEventListener("click", () => {
      const next = state.lang === "zh-CN" ? "en" : "zh-CN";
      setLanguage(next, typeof document !== "undefined" ? document : null);
    });
    right.append(tag, toggleBtn);
    header.append(brand, right);
    state.refs.brand = brand;
    state.refs.headerTag = tag;
    state.refs.toggleBtn = toggleBtn;
    return header;
  }

  /**
   * Explain which calling site requested the ticket and that contact details remain on ReproHub.
   */
  static intro(state) {
    const intro = TicketWindow.element("section", "", "ticket-window-intro");
    const heading = TicketWindow.element(
      "h1",
      "File a Canonical Baseline Discrepancy Ticket",
    );
    const body = TicketWindow.element(
      "p",
      `The assistant on ${state.caller} requested this baseline discrepancy report. Enter your contact details directly on ReproHub below. When you submit, ${state.caller} receives only the ticket reference code and score comparison—never your name or email.`,
    );
    intro.append(heading, body);
    state.refs.introHeading = heading;
    state.refs.introBody = body;
    return intro;
  }

  /**
   * Render the canonical vs claimed baseline comparison card.
   */
  static summaryCard(state) {
    const card = TicketWindow.element("section", "", "panel ticket-summary-card");
    card.setAttribute("aria-label", "Discrepancy details under review");
    state.refs.summaryCard = card;
    TicketWindow.populateSummaryLines(state, card, state.lang);
    return card;
  }

  /**
   * Populate localized summary comparison lines inside the discrepancy card.
   */
  static populateSummaryLines(state, card, lang) {
    const { benchmark, comparison, reportedIssue } = state.validation;
    const localized = localizeRecipe(benchmark, lang);
    const deltaPrefix = comparison.signedDelta > 0 ? "+" : "";
    const deltaStr = `${deltaPrefix}${comparison.signedDelta}`;
    const lines =
      lang === "zh-CN"
        ? [
            t("ticket.lineBenchmark", { title: localized.title, id: benchmark.id }, lang),
            t(
              "ticket.lineCanonical",
              { canonical: comparison.canonicalFormatted, harness: benchmark.harness },
              lang,
            ),
            t(
              "ticket.lineClaimed",
              {
                claimed: comparison.claimedFormatted,
                delta: deltaStr,
                unit: comparison.unit,
              },
              lang,
            ),
            t(
              "ticket.lineDiagnostic",
              { diagnostic: localizeDiagnostic(comparison, lang) },
              lang,
            ),
            t("ticket.lineIssue", { issue: reportedIssue }, lang),
          ]
        : [
            `Benchmark: ${benchmark.title} (${benchmark.id})`,
            `Canonical Baseline: ${comparison.canonicalFormatted} (${benchmark.harness})`,
            `Claimed Manuscript Score: ${comparison.claimedFormatted} (Delta: ${deltaStr} ${comparison.unit})`,
            `Registry Diagnostic: ${comparison.diagnostic}`,
            `Reported Issue: ${reportedIssue}`,
          ];

    card.setAttribute(
      "aria-label",
      lang === "zh-CN"
        ? t("ticket.summaryAria", {}, lang)
        : "Discrepancy details under review",
    );
    const nodes = lines.map((line) =>
      TicketWindow.element("p", line, "ticket-summary-line"),
    );
    card.replaceChildren(...nodes);
  }

  /**
   * Build the reporter contact form with Submit and Close buttons.
   */
  static form(state, box) {
    const form = TicketWindow.element("form", "", "panel ticket-form");
    form.noValidate = true;
    state.form = form;

    state.messages.request = TicketWindow.message("request");
    state.messages.request.setAttribute("role", "alert");

    const fieldset = document.createElement("fieldset");
    const legend = TicketWindow.element(
      "legend",
      "Reporter verification contact (stays on ReproHub)",
    );
    state.refs.legend = legend;
    fieldset.append(legend);
    for (const field of TicketWindow.FIELDS) {
      fieldset.append(TicketWindow.field(state, field));
    }

    const confirmButton = TicketWindow.element(
      "button",
      TicketWindow.CONFIRM_LABEL,
      "btn-primary",
    );
    confirmButton.type = "submit";
    const cancelButton = TicketWindow.element(
      "button",
      TicketWindow.CANCEL_LABEL,
      "btn-secondary",
    );
    cancelButton.type = "button";
    state.refs.confirmButton = confirmButton;
    state.refs.cancelButton = cancelButton;

    const actions = TicketWindow.element("div", "", "actions");
    actions.append(confirmButton, cancelButton);
    form.append(state.messages.request, fieldset, actions);
    form.addEventListener("submit", TicketWindow.submit.bind(null, state, box));
    cancelButton.addEventListener("click", TicketWindow.cancel.bind(null, state, box));
    return form;
  }

  /**
   * Build one labelled input field and store its reference in state.inputs.
   */
  static field(state, field) {
    const id = `ticket-${field.name}`;
    const wrap = TicketWindow.element("div", "", "field");
    const label = TicketWindow.element("label", field.label);
    label.htmlFor = id;
    const input = document.createElement("input");
    input.id = id;
    input.name = field.name;
    input.type = field.type;
    input.autocomplete = field.autocomplete;
    input.maxLength = field.maxLength;
    input.placeholder = field.placeholder || "";
    input.required = true;
    state.labels[field.name] = label;
    state.inputs[field.name] = input;
    state.messages[field.name] = TicketWindow.message(field.name);
    input.setAttribute("aria-describedby", state.messages[field.name].id);
    wrap.append(label, input, state.messages[field.name]);
    return wrap;
  }

  /**
   * Update all visible TicketWindow copy in-place when language toggles, keeping
   * English defaults ("Submit discrepancy ticket" / "Close without filing") exact in "en".
   */
  static applyWindowLanguage(state, lang) {
    const normalized = lang === "zh-CN" ? "zh-CN" : "en";
    state.lang = normalized;

    if (typeof document !== "undefined") {
      document.title =
        normalized === "zh-CN"
          ? t("ticket.windowTitle", {}, "zh-CN")
          : `${TicketWindow.SITE_NAME} — Discrepancy Ticket`;
      if (document.documentElement) {
        document.documentElement.lang = normalized;
      }
    }

    if (state.refs.brand) {
      state.refs.brand.textContent =
        normalized === "zh-CN"
          ? t("ticket.siteName", {}, "zh-CN")
          : TicketWindow.SITE_NAME;
    }
    if (state.refs.headerTag) {
      state.refs.headerTag.textContent =
        normalized === "zh-CN"
          ? t("ticket.headerTag", {}, "zh-CN")
          : "Verified Baseline Discrepancy Filing";
    }
    if (state.refs.toggleBtn) {
      syncToggleButton(state.refs.toggleBtn, normalized);
    }

    if (state.done && state.box) {
      if (state.outcome?.kind === "confirmed") {
        state.box.replaceChildren(TicketWindow.confirmation(state, state.outcome.done));
      } else if (state.outcome?.kind === "cancelled") {
        state.box.replaceChildren(TicketWindow.cancelledNotice(state));
      }
      return;
    }

    if (state.refs.introHeading) {
      state.refs.introHeading.textContent =
        normalized === "zh-CN"
          ? t("ticket.introHeading", {}, "zh-CN")
          : "File a Canonical Baseline Discrepancy Ticket";
    }
    if (state.refs.introBody) {
      state.refs.introBody.textContent =
        normalized === "zh-CN"
          ? t("ticket.introBody", { caller: state.caller }, "zh-CN")
          : `The assistant on ${state.caller} requested this baseline discrepancy report. Enter your contact details directly on ReproHub below. When you submit, ${state.caller} receives only the ticket reference code and score comparison—never your name or email.`;
    }
    if (state.refs.summaryCard) {
      TicketWindow.populateSummaryLines(state, state.refs.summaryCard, normalized);
    }
    if (state.refs.legend) {
      state.refs.legend.textContent =
        normalized === "zh-CN"
          ? t("ticket.legend", {}, "zh-CN")
          : "Reporter verification contact (stays on ReproHub)";
    }
    for (const field of TicketWindow.FIELDS) {
      const labelEl = state.labels[field.name];
      const inputEl = state.inputs[field.name];
      if (labelEl) {
        labelEl.textContent =
          normalized === "zh-CN" ? t(field.labelKey, {}, "zh-CN") : field.label;
      }
      if (inputEl) {
        const ph =
          normalized === "zh-CN"
            ? t(field.placeholderKey, {}, "zh-CN")
            : field.placeholder || "";
        inputEl.placeholder = ph;
        inputEl.setAttribute?.("placeholder", ph);
      }
    }
    if (state.refs.confirmButton) {
      state.refs.confirmButton.textContent =
        normalized === "zh-CN"
          ? t("ticket.confirmBtn", {}, "zh-CN")
          : TicketWindow.CONFIRM_LABEL;
    }
    if (state.refs.cancelButton) {
      state.refs.cancelButton.textContent =
        normalized === "zh-CN"
          ? t("ticket.cancelBtn", {}, "zh-CN")
          : TicketWindow.CANCEL_LABEL;
    }
  }

  /**
   * Validate reporter contact details and record the discrepancy ticket.
   */
  static submit(state, box, event) {
    event.preventDefault();
    if (state.done) {
      return;
    }
    const details = {};
    for (const field of TicketWindow.FIELDS) {
      details[field.name] = state.inputs[field.name]?.value ?? "";
    }
    const errors = state.store.discrepancyDetailErrors(state.request, details);
    TicketWindow.showErrors(state, errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const done = state.store.submitDiscrepancyTicket(state.request, details);
    state.done = true;
    state.outcome = { kind: "confirmed", done };
    box.replaceChildren(TicketWindow.confirmation(state, done));
    state.resolve(TicketWindow.result(done));
  }

  /**
   * Display inline field validation messages and focus the first invalid field.
   */
  static showErrors(state, errors) {
    let first = null;
    for (const name of Object.keys(state.messages)) {
      const text = errors[name] || "";
      state.messages[name].textContent = text;
      state.messages[name].hidden = !text;
      const input = state.inputs[name];
      if (input) {
        input.setAttribute("aria-invalid", text ? "true" : "false");
        if (text && !first) {
          first = input;
        }
      }
    }
    first?.focus();
  }

  /**
   * Render confirmation screen inside ReproHub's window after submission.
   */
  static confirmation(state, done) {
    const lang = state.lang;
    const gapText = `${done.gap > 0 ? "+" : ""}${done.gap}`;
    const box = TicketWindow.element("section", "", "panel confirmation");
    if (lang === "zh-CN") {
      box.append(
        TicketWindow.element(
          "h2",
          t("ticket.confirmedHeading", { code: done.ticketCode }, "zh-CN"),
        ),
        TicketWindow.element(
          "p",
          t(
            "ticket.confirmedLine1",
            {
              id: done.benchmarkId,
              claimed: done.claimedScore,
              canonical: done.canonicalScore,
              gap: gapText,
            },
            "zh-CN",
          ),
        ),
        TicketWindow.element(
          "p",
          t(
            "ticket.confirmedLine2",
            { caller: state.caller, code: done.ticketCode },
            "zh-CN",
          ),
        ),
      );
      return box;
    }
    box.append(
      TicketWindow.element("h2", `Discrepancy Ticket Recorded (${done.ticketCode})`),
      TicketWindow.element(
        "p",
        `Logged for ${done.benchmarkId}: claimed ${done.claimedScore} vs canonical ${done.canonicalScore} (gap ${gapText}).`,
      ),
      TicketWindow.element(
        "p",
        `This window can now close. The chat on ${state.caller} receives only ${done.ticketCode} and the benchmark comparison.`,
      ),
    );
    return box;
  }

  /**
   * Build the cancellation notice panel in the active window language.
   */
  static cancelledNotice(state) {
    const notice = TicketWindow.element("section", "", "panel");
    if (state.lang === "zh-CN") {
      notice.append(
        TicketWindow.element("h2", t("ticket.cancelledHeading", {}, "zh-CN")),
        TicketWindow.element(
          "p",
          t("ticket.cancelledBody", { caller: state.caller }, "zh-CN"),
        ),
      );
      return notice;
    }
    notice.append(
      TicketWindow.element("h2", "Closed Without Filing"),
      TicketWindow.element(
        "p",
        `No discrepancy ticket was filed. Returning to ${state.caller}.`,
      ),
    );
    return notice;
  }

  /**
   * Handle visitor cancellation without recording a ticket.
   */
  static cancel(state, box) {
    if (state.done) {
      return;
    }
    state.done = true;
    state.outcome = { kind: "cancelled" };
    box.replaceChildren(TicketWindow.cancelledNotice(state));
    state.resolve({
      ok: false,
      reason: "The visitor closed the ReproHub discrepancy window without filing a ticket.",
    });
  }

  /**
   * Build the privacy-preserving receipt returned to the calling site's assistant.
   * Never includes reporterName or reporterEmail.
   */
  static result(done) {
    return {
      ok: true,
      ticketCode: done.ticketCode,
      benchmarkId: done.benchmarkId,
      canonicalScore: done.canonicalScore,
      claimedScore: done.claimedScore,
      gap: done.gap,
    };
  }

  /**
   * Extract readable host from caller origin URL.
   */
  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  /**
   * Create a DOM element with text and optional class attribute.
   */
  static element(tag, text, className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) {
      node.setAttribute("class", className);
    }
    return node;
  }

  /**
   * Create a hidden inline field-error paragraph.
   */
  static message(name) {
    const line = TicketWindow.element("p", "", "field-error");
    line.id = `ticket-${name}-error`;
    line.hidden = true;
    return line;
  }
}
