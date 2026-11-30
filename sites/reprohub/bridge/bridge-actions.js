// Cross-origin action bridge module for ReproHub.
// Named in bridge/agent-manifest.json by build_network.mjs. Loaded in a sandboxed hidden
// frame on ReproHub's origin when another agent site calls reprohub_network.
// Shares public canonical baseline reads with every caller ("*") and shares the windowed
// open_discrepancy_ticket action exclusively with CiteAudit ("https://citeaudit-mesh.pages.dev").

import { BenchmarkCatalog } from "../js/benchmark-catalog.js";
import { ComputeEstimator } from "../js/compute-estimator.js";
import { ReproHubStore } from "../js/reprohub-store.js";
import { trustedHtml } from "../runtime/trusted-types.js";
import { TicketWindow } from "./ticket-window.js";

/**
 * Registers public read actions and the trusted-peer discrepancy ticket window on the bridge.
 */
class BridgeActions {
  /**
   * Public read actions expose only public benchmark catalog data, deterministic compute
   * quotes, and public HTML page facts—never any visitor's Reproduction Plan or personal details.
   */
  static EVERY_SITE = ["*"];

  /**
   * URL of ReproHub's main page for reading HTML-hosted pageFacts via DOMParser.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  /**
   * Register all shared bridge actions.
   *
   * :param actions: Bridge ActionRegistry facade.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.getStateAction());
    actions.register(BridgeActions.searchBaselinesAction());
    actions.register(BridgeActions.estimateComputeAction());
    actions.register(TicketWindow.definition());
  }

  /**
   * Shared public read of canonical benchmarks, GPU tier rates, and public pageFacts.
   */
  static getStateAction() {
    return {
      name: "get_reprohub_state",
      description:
        "Read ReproHub's 6 canonical ML benchmark recipes, cloud GPU tier rates, and public page facts (guidelines summary and partner links). Contains no visitor workspace or personal data. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Read public catalog data on a fresh store and extract pageFacts from index.html.
   */
  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    const defaults = BenchmarkCatalog.DEFAULT_PAGE_FACTS;
    const partnerLink = page.querySelector("#citeaudit-partner-link");
    const guidelinesLink = page.querySelector("#guidelines-link");
    const { isoDate, readableDate } = ReproHubStore.formatDatePair(ReproHubStore.clock());

    return {
      today: isoDate,
      todayReadable: readableDate,
      domains: BenchmarkCatalog.domains(),
      benchmarks: BenchmarkCatalog.listAll(),
      gpuTiers: ComputeEstimator.listTiers(),
      pageFacts: {
        registryName: defaults.registryName,
        guidelinesUrl:
          guidelinesLink?.href ||
          guidelinesLink?.getAttribute("href") ||
          defaults.guidelinesUrl,
        guidelinesSummary:
          page.querySelector("#guidelines-summary")?.textContent?.trim() ||
          defaults.guidelinesSummary,
        submissionPolicy:
          page.querySelector("#submission-policy")?.textContent?.trim() ||
          defaults.submissionPolicy,
        partnerName:
          partnerLink?.textContent?.replace(/↗/g, "").trim() || defaults.partnerName,
        partnerUrl:
          partnerLink?.href || partnerLink?.getAttribute("href") || defaults.partnerUrl,
        partnerScope: defaults.partnerScope,
      },
    };
  }

  /**
   * Shared public read for filtering canonical baselines and comparing claimed scores.
   */
  static searchBaselinesAction() {
    return {
      name: "search_baselines",
      description:
        "Filter canonical ML benchmark baselines by optional domain, maxVramGb, or benchmarkId, and optionally compare a paper's claimedScore to compute exact deltas and methodology pitfall diagnostics. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          domain: {
            type: "string",
            enum: BenchmarkCatalog.domains(),
            description: "Optional benchmark domain filter.",
          },
          benchmarkId: {
            type: "string",
            enum: BenchmarkCatalog.ids(),
            description: "Optional canonical benchmark ID.",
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
      execute: (args) => BenchmarkCatalog.searchBaselines(args),
    };
  }

  /**
   * Shared public read for deterministic multi-seed compute & cloud cost estimation.
   */
  static estimateComputeAction() {
    return {
      name: "estimate_repro_compute",
      description:
        "Estimate multi-seed GPU-hours, wall-clock hours, VRAM fit vs OOM status, and cloud USD cost for a benchmark recipe, seed count (1..20), and GPU tier. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["benchmarkId", "seeds", "gpuTier"],
        properties: {
          benchmarkId: {
            type: "string",
            enum: BenchmarkCatalog.ids(),
            description: "Canonical benchmark recipe ID.",
          },
          seeds: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "Number of independent random seeds (1 to 20).",
          },
          gpuTier: {
            type: "string",
            enum: ComputeEstimator.tierIds(),
            description: "Cloud GPU hardware tier ID.",
          },
        },
      },
      execute: (args) => ComputeEstimator.estimate(args),
    };
  }

  /**
   * Fetch and parse ReproHub's page HTML safely via Trusted Types and DOMParser.
   * Checks DOMParser before fetch so Node test environments never fire live network calls.
   *
   * :param url: Page URL to parse.
   * :return: Parsed Document with <base> element applied.
   */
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
      "text/html",
    );
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
