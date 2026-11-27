// Registers CiteAudit's page operations with the browser agent runtime.
// Loaded via agent-manifest.json -> actions.module. Only names listed in actions.agentTools
// become model tools named website_<name>.
import { App } from "./js/citeaudit-page.js";

class SiteActions {
  /**
   * Register every local-only site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getAuditStateAction());
    actions.register(SiteActions.verifyBibliographyAction());
    actions.register(SiteActions.checkResultsTableAction());
    actions.register(SiteActions.addFindingToDossierAction());
    actions.register(SiteActions.removeDossierItemAction());
    actions.register(SiteActions.issueAuditAttestationAction());
  }

  static getAuditStateAction() {
    return {
      name: "get_audit_state",
      description:
        "Read the published audit cases, active manuscript citations, table rows, protocol metadata, dossier items with current version, session attestations, redacted sly_data policy status, and page facts including the ReproHub partner link. Call it before answering about cases, citations, tables, or the dossier, and again in each turn that needs current state.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getAuditState,
    };
  }

  static getAuditState() {
    return App.page.getState();
  }

  static verifyBibliographyAction() {
    return {
      name: "verify_bibliography",
      description:
        "Run deterministic BibTeX format, DOI syntax, and curated reference metadata verification on a published caseId or on the active page bibliography when caseId is omitted. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          caseId: {
            type: "string",
            enum: App.page.caseIds(),
            description: "Published case ID from website_get_audit_state, or omit to check the active bibliography.",
          },
        },
      },
      execute: SiteActions.verifyBibliography,
    };
  }

  static verifyBibliography(args) {
    return App.page.verifyBibliography(args);
  }

  static checkResultsTableAction() {
    return {
      name: "check_results_table",
      description:
        "Run deterministic arithmetic mean, weighted split mean, baseline delta, boldface extremum, and stochastic zero-variance checks on a published caseId or on the active page table when caseId is omitted. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          caseId: {
            type: "string",
            enum: App.page.caseIds(),
            description: "Published case ID from website_get_audit_state, or omit to check the active table.",
          },
        },
      },
      execute: SiteActions.checkResultsTable,
    };
  }

  static checkResultsTable(args) {
    return App.page.checkResultsTable(args);
  }

  static addFindingToDossierAction() {
    return {
      name: "add_finding_to_dossier",
      description:
        "Call it only when the visitor asks to record or add a finding to the visible Audit Dossier. Appends one structured finding, increments dossier version, and returns the updated dossier or ok false with a reason. Does not seal an attestation.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "severity", "summary", "evidence"],
        properties: {
          category: {
            type: "string",
            enum: ["citation", "arithmetic", "boldface", "methodology", "baseline_mismatch"],
            description: "Finding category.",
          },
          severity: {
            type: "string",
            enum: ["info", "warning", "critical"],
            description: "Severity tier.",
          },
          summary: {
            type: "string",
            minLength: 1,
            maxLength: 240,
            description: "Concise finding summary (3-240 non-whitespace chars).",
          },
          evidence: {
            type: "string",
            minLength: 1,
            maxLength: 500,
            description: "Quantitative or DOI evidence from tool results (5-500 non-whitespace chars).",
          },
        },
      },
      execute: SiteActions.addFindingToDossier,
    };
  }

  static addFindingToDossier(args) {
    return App.page.addFindingToDossier(args);
  }

  static removeDossierItemAction() {
    return {
      name: "remove_dossier_item",
      description:
        "Call it only when the visitor asks to remove an item from the visible Audit Dossier. Removes the item matching itemId from website_get_audit_state and increments dossier version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["itemId"],
        properties: {
          itemId: {
            type: "string",
            minLength: 1,
            maxLength: 32,
            description: "Dossier itemId from website_get_audit_state, such as FND-001.",
          },
        },
      },
      execute: SiteActions.removeDossierItem,
    };
  }

  static removeDossierItem(args) {
    return App.page.removeDossierItem(args);
  }

  static issueAuditAttestationAction() {
    return {
      name: "issue_audit_attestation",
      description:
        "Seal a formal SHA-256 Signed Audit Attestation over the current Audit Dossier. First ask the visitor for auditorName, manuscriptId, and verdict. In the turn you call it, first call website_get_audit_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. Refuses an empty dossier or a stale expectedVersion.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["auditorName", "manuscriptId", "verdict", "expectedVersion"],
        properties: {
          auditorName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Human auditor name or handle given by the visitor (2-80 chars).",
          },
          manuscriptId: {
            type: "string",
            minLength: 1,
            maxLength: 40,
            description: "Manuscript identifier (3-40 letters, digits, dots, underscores, or hyphens), such as MS-2026-CV-0418.",
          },
          verdict: {
            type: "string",
            enum: ["pass", "minor_revision", "major_discrepancy"],
            description: "Formal verdict chosen by the visitor.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Latest dossier version in this turn from website_get_audit_state or a dossier change made after that read.",
          },
        },
      },
      execute: SiteActions.issueAuditAttestation,
    };
  }

  static issueAuditAttestation(args) {
    return App.page.issueAttestation(args);
  }
}

export const registerActions = SiteActions.registerActions;
