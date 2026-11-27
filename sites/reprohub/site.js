// Mounts the ReproHub assistant inside index.html and wires custom confirmation dialogs
// and partner consent focus management.

import { App } from "./js/reprohub-page.js";

/**
 * Boots the browser runtime in the page's assistant section and handles irreversible
 * action confirmations and partner consent cards.
 */
export class AssistantMount {
  /**
   * Shown as the first chat message once the visitor provides an LLM API key.
   */
  static GREETING =
    "I can look up canonical ML benchmark baselines, audit claimed paper scores for methodology pitfalls, estimate multi-seed GPU compute costs, manage your Reproduction Plan, record a verification receipt, or ask CiteAudit Scholarly Verifier about manuscript citation and table checks.";

  /**
   * Custom confirmation dialog wording for ReproHub's irreversible page actions.
   */
  static DIALOGS = {
    submit_repro_receipt: {
      title: "Record this reproduction verification receipt?",
      sentence:
        "We will record an immutable session verification receipt for the staged Reproduction Plan below and clear the active staging table.",
      confirm: "Record verification receipt",
      decline: "Keep plan unsubmitted",
    },
  };

  /**
   * Boot the runtime and report the connection state in #assistant-status.
   *
   * :return: The runtime engine, or null if boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey =
        !booted.engine.mockLLM &&
        (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent =
        "The assistant could not load. You can still use the baseline workbench directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Replace the runtime's default opening message with GREETING.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Ask the visitor to confirm irreversible actions before execution.
   *
   * :param items: Actions awaiting confirmation.
   * :return: True when confirmed by the visitor.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (
          item.origin === pageOrigin &&
          Object.hasOwn(AssistantMount.DIALOGS, item.action)
        ) {
          throw new Error(
            `Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`,
          );
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Wrap the runtime's partner consent card with accessible labeling and focus handling.
   *
   * :param info: Consent request metadata.
   * :return: Visitor decision ("allow", "always", or "decline").
   */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Label the newest consent card and move focus to its heading unless the visitor is
   * actively typing inside a form outside #agent-app.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Build plain dialog metadata for one irreversible action so tests can inspect it.
   *
   * :param item: Action confirmation item.
   * :return: Dialog text, readable details, refusal reason (if any), and exact JSON call.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Run App.page.checkReceipt(args) and format readable details for the dialog.
   *
   * :param action: Action name.
   * :param args: Action arguments.
   * :return: Key-value detail lines or { refusal: reason }.
   */
  static reviewDetails(action, args) {
    if (action === "submit_repro_receipt") {
      const check = App.page.checkReceipt(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      const details = {
        "Contributor": check.contributorName,
        "Affiliation": check.affiliation,
        "Plan Version": `v${check.planVersion}`,
        "Staged Benchmarks": check.itemsSummary,
        "Total Compute": `${check.plan.totalGpuHours.toFixed(2)} GPU-hrs`,
        "Estimated Cloud Cost": check.plan.totalEstimatedCost,
      };
      if (check.observedScore !== null && check.observedScore !== undefined) {
        details["Observed Score"] = String(check.observedScore);
      }
      if (check.notes) {
        details["Notes"] = check.notes;
      }
      return details;
    }
    return {};
  }

  /**
   * Render and open the native <dialog> element for visitor review.
   *
   * :param content: Output of dialogContent().
   * :param resolve: Promise resolver receiving true on confirm and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);

    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }

    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener(
      "close",
      AssistantMount.finishDialog.bind(null, dialog, resolve),
    );
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Clean up the closed dialog and resolve the confirmation boolean.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Restore focus to the chat input when a dialog or consent card leaves focus on body.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
