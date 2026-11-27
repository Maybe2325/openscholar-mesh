// Registers ReproHub's page-local operations with the agent runtime.
// Loaded by agent-manifest.json via "actions.module". Only names listed in
// "actions.agentTools" become model tools (website_<name>).

import { App } from "./js/reprohub-page.js";

/**
 * Wraps App.page's operations as local-only actions for ReproHub's embedded assistant.
 */
class SiteActions {
  /**
   * Register all 6 local-only actions with the runtime.
   *
   * :param actions: Runtime action registry facade.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getStateAction());
    actions.register(SiteActions.searchBaselinesAction());
    actions.register(SiteActions.estimateComputeAction());
    actions.register(SiteActions.stageConfigAction());
    actions.register(SiteActions.removeStagedConfigAction());
    actions.register(SiteActions.submitReceiptAction());
  }

  /**
   * Read all canonical benchmarks, GPU tier rates, current Reproduction Plan + version,
   * this visitor's own receipts, and page facts (including CiteAudit's partner link).
   */
  static getStateAction() {
    return {
      name: "get_reprohub_state",
      description:
        "Read the 6 canonical ML benchmark recipes, GPU tier rates, the visitor's active Reproduction Plan with its current version, this visitor's submitted verification receipts, and page facts (guidelines summary and partner links). Call it before answering about recipes, plans, receipts, or what the page offers, and call it again in each turn that needs the latest plan version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  /**
   * Filter canonical baselines and audit a claimed score without altering page state.
   */
  static searchBaselinesAction() {
    return {
      name: "search_baselines",
      description:
        "Filter canonical ML benchmark baselines by optional domain, maxVramGb, or benchmarkId, and optionally compare a paper's claimedScore to compute the exact gap and methodology pitfall diagnostics. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          domain: {
            type: "string",
            enum: App.page.domains(),
            description: "Optional benchmark domain filter.",
          },
          benchmarkId: {
            type: "string",
            enum: App.page.benchmarkIds(),
            description: "Optional canonical benchmark ID from website_get_reprohub_state.",
          },
          maxVramGb: {
            type: "integer",
            minimum: 1,
            maximum: 1024,
            description: "Optional maximum GPU VRAM budget in GB.",
          },
          claimedScore: {
            type: "number",
            minimum: 0,
            maximum: 1000,
            description: "Optional baseline metric score claimed in a manuscript.",
          },
        },
      },
      execute: (args) => App.page.searchBaselines(args),
    };
  }

  /**
   * Run deterministic multi-seed compute and cloud cost estimation without altering page state.
   */
  static estimateComputeAction() {
    return {
      name: "estimate_repro_compute",
      description:
        "Estimate multi-seed GPU-hours, wall-clock hours, VRAM fit vs OOM status, and cloud USD cost for a benchmark recipe, seed count (1..20), and GPU tier. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["benchmarkId", "seeds", "gpuTier"],
        properties: {
          benchmarkId: {
            type: "string",
            enum: App.page.benchmarkIds(),
            description: "Benchmark recipe ID from website_get_reprohub_state.",
          },
          seeds: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "Number of independent random seeds (1 to 20).",
          },
          gpuTier: {
            type: "string",
            enum: App.page.gpuTierIds(),
            description: "Cloud GPU hardware tier ID.",
          },
        },
      },
      execute: (args) => App.page.estimateCompute(args),
    };
  }

  /**
   * Stage or update a benchmark configuration in the visible Reproduction Plan.
   */
  static stageConfigAction() {
    return {
      name: "stage_repro_config",
      description:
        "Call it only when the visitor asks to add or update a benchmark recipe in their visible Reproduction Plan. Refuses OOM GPU tiers whose VRAM is below minVramGb. Increments and returns the plan version without submitting a receipt.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["benchmarkId", "seeds", "gpuTier"],
        properties: {
          benchmarkId: {
            type: "string",
            enum: App.page.benchmarkIds(),
            description: "Benchmark recipe ID to stage.",
          },
          seeds: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "Number of random seeds (1 to 20).",
          },
          gpuTier: {
            type: "string",
            enum: App.page.gpuTierIds(),
            description: "Compatible GPU hardware tier ID.",
          },
        },
      },
      execute: (args) => App.page.stageConfig(args),
    };
  }

  /**
   * Remove one staged benchmark configuration from the visible Reproduction Plan.
   */
  static removeStagedConfigAction() {
    return {
      name: "remove_staged_config",
      description:
        "Call it only when the visitor asks to remove a benchmark configuration from their visible Reproduction Plan. Increments and returns the plan version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["benchmarkId"],
        properties: {
          benchmarkId: {
            type: "string",
            enum: App.page.benchmarkIds(),
            description: "Benchmark recipe ID currently in the Reproduction Plan.",
          },
        },
      },
      execute: (args) => App.page.removeStagedConfig(args),
    };
  }

  /**
   * Record an irreversible verification receipt for the visitor's current Reproduction Plan.
   */
  static submitReceiptAction() {
    return {
      name: "submit_repro_receipt",
      description:
        "Record a verification receipt for the current Reproduction Plan. First ask the visitor for contributorName and affiliation (plus optional observedScore or notes). In the turn you call it, first call website_get_reprohub_state and wait for its result to pass the latest version as expectedVersion: results from earlier turns are not kept. The browser asks the visitor to confirm, and the site refuses an empty plan or stale expectedVersion.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["contributorName", "affiliation", "expectedVersion"],
        properties: {
          contributorName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Contributor's full name given by the visitor.",
          },
          affiliation: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Institution, lab, or affiliation given by the visitor.",
          },
          observedScore: {
            type: "number",
            minimum: 0,
            maximum: 1000,
            description: "Optional observed benchmark score reported by the visitor.",
          },
          notes: {
            type: "string",
            maxLength: 240,
            description: "Optional commit hash, seed, or environment notes from the visitor.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description:
              "Latest Reproduction Plan version read in this turn from website_get_reprohub_state, or returned by a plan change in this turn.",
          },
        },
      },
      execute: (args) => App.page.submitReceipt(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
