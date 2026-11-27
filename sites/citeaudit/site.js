// Mounts the CiteAudit assistant inside index.html and presents visitor-readable
// confirmation dialogs and partner consent focus management.
import { App } from "./js/citeaudit-page.js";
import { getLanguage, onLanguageChange, t } from "./js/i18n.js";

export class AssistantMount {
  /**
   * First chat message shown once the visitor configures an AI provider key.
   */
  static GREETING =
    "I can verify BibTeX citations and audit results-table arithmetic or boldface claims across the manuscripts on this page, review statistical methodology, ask ReproHub for official benchmark baselines or open its discrepancy-ticket window when you agree, manage your audit dossier, and seal a SHA-256 audit attestation.";

  static GREETING_ZH =
    "我可以核验本页各学术稿件的 BibTeX 引文与实验结果表格算术或粗体极值声明，委派统计方法学审查，在您同意后向 ReproHub 查询权威基准或打开偏差工单窗口，管理审查卷宗，并签发 SHA-256 核查签章。";

  static statusKey = null;

  /**
   * Confirmation dialog copy for each local irreversible action.
   */
  static DIALOGS = {
    issue_audit_attestation: {
      title: "Seal and sign this audit attestation?",
      sentence:
        "CiteAudit will compute a permanent SHA-256 certificate over the current audit dossier and record your signed verdict on this page.",
      confirm: "Seal and sign attestation",
      decline: "Keep dossier unsealed",
    },
  };

  /**
   * Boot the browser runtime and update #assistant-status.
   *
   * :return: The runtime engine, or null when boot fails.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    onLanguageChange((_lang, targetDoc) => {
      if (AssistantMount.statusKey && (!targetDoc || targetDoc === document) && status) {
        status.textContent = t(AssistantMount.statusKey);
      }
    });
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
      AssistantMount.statusKey = needsKey
        ? "assistant.statusNeedsKey"
        : "assistant.statusConnected";
      status.textContent = t(AssistantMount.statusKey);
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      AssistantMount.statusKey = "assistant.statusError";
      status.textContent = t(AssistantMount.statusKey);
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent =
        getLanguage() === "zh-CN" ? AssistantMount.GREETING_ZH : AssistantMount.GREETING;
    }
  }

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
            `Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`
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

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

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

  static reviewDetails(action, args) {
    if (action === "issue_audit_attestation") {
      const check = App.page.checkAttestation(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      return {
        "Manuscript ID": check.manuscriptId,
        "Auditor": check.auditorName,
        "Verdict": check.verdictLabel,
        "Dossier state": `v${check.dossierVersion} (${check.findingCount} finding${check.findingCount === 1 ? "" : "s"})`,
        "Bound findings": check.findingsSummary,
        "SHA-256 digest": check.sha256,
      };
    }
    return {};
  }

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
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
