// Public read actions shared with peer agent websites via CiteAudit's action bridge.
// Runs in an isolated hidden frame on CiteAudit's origin with no access to any visitor's
// open page, dossier, attestations, or private sly_data vault.
import { AuditData } from "../js/audit-data.js";
import { BibVerifier } from "../js/bib-verifier.js";
import { TableAuditor } from "../js/table-auditor.js";
import { trustedHtml } from "../runtime/trusted-types.js";

export class BridgeActions {
  /**
   * Public read actions return only published benchmark audit cases and page facts,
   * so any calling agent website may read them.
   */
  static EVERY_SITE = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  /**
   * Register the public read actions shared through bridge/action-bridge.html.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.getAuditStateAction());
    actions.register(BridgeActions.checkResultsTableAction());
  }

  static getAuditStateAction() {
    return {
      name: "get_audit_state",
      description:
        "Read CiteAudit's published manuscript audit cases, deterministic citation/table discrepancy counts, verification rubric, and public page links. Changes nothing and exposes no visitor dossier or private data.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readPublicState,
    };
  }

  static checkResultsTableAction() {
    return {
      name: "check_results_table",
      description:
        "Run CiteAudit's deterministic arithmetic mean, weighted split mean, baseline delta, boldface extremum, and stochastic zero-variance checks on a published caseId (defaults to case-vision-distill when omitted). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          caseId: {
            type: "string",
            enum: AuditData.caseIds(),
            description: "Published case ID from website_get_audit_state.",
          },
        },
      },
      execute: BridgeActions.checkPublishedResultsTable,
    };
  }

  static async readPublicState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    const cases = AuditData.CASES.map((item) => {
      const bib = BibVerifier.verifyDeterministic(item.bibtex, {
        caseId: item.id,
        manuscriptId: item.manuscriptId,
      });
      const tbl = TableAuditor.auditCase(item);
      return {
        id: item.id,
        manuscriptId: item.manuscriptId,
        title: item.title,
        venueTarget: item.venueTarget,
        linkedBenchmarkId: item.linkedBenchmarkId,
        summary: item.summary,
        protocol: structuredClone(item.protocol),
        citationCount: bib.totalEntries,
        citationIssueCount: bib.issueCount,
        tableRowCount: tbl.rowCount,
        tableIssueCount: tbl.issueCount,
      };
    });

    return {
      cases,
      auditRubric: structuredClone(AuditData.AUDIT_RUBRIC),
      pageFacts: {
        policySummary: page.querySelector("#audit-policy-summary")?.textContent.trim() || "",
        reprohubPartnerUrl: page.querySelector("#reprohub-partner-link")?.href || AuditData.PARTNER_SITE_URL,
        policiesPageUrl: page.querySelector("#policies-page-link")?.href || "",
      },
    };
  }

  static checkPublishedResultsTable(args = {}) {
    const caseId = args && args.caseId ? String(args.caseId) : AuditData.CASES[0].id;
    const target = AuditData.getCase(caseId);
    if (!target) {
      return {
        ok: false,
        field: "caseId",
        reason: `Unknown caseId "${caseId}". Choose one of: ${AuditData.caseIds().join(", ")}.`,
      };
    }
    return TableAuditor.auditCase(target);
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(
      trustedHtml(await response.text()),
      "text/html"
    );
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
