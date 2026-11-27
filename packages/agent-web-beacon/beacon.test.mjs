import test from "node:test";
import assert from "node:assert/strict";

import {
  AgentWebBeacon,
  parseManifestSummary,
  evaluateMvpReadiness,
  buildPeerLinkSnippet,
  probeArtifactHeaders,
  resolveBeaconLang,
} from "./agent-web-beacon.js";

function createSampleManifest(overrides = {}) {
  return {
    brand: "CiteAudit Scholarly Verifier",
    networks: [
      {
        name: "citeaudit_network",
        front_man: "citation_coordinator",
        hocon: "./citeaudit_network.network.json",
        description: "Audits scholarly claims, retractions, and cross-checks reproducibility.",
        tags: ["agentified-website", "scholarly-verification"],
        sample_queries: ["Audit manuscript claims for retracted citations."],
      },
    ],
    llm_router: {
      base_url: "https://api.otari.ai/api/v1",
      mock: false,
      byok_router: "https://api.otari.ai/api/v1",
    },
    allowed_peers: ["http://localhost:8081"],
    peer_policy: {
      mode: "closed",
      deny_origins: ["https://untrusted.example"],
      note: "Calls ReproHub only after explicit visitor consent.",
    },
    agent_mcp: {
      protocol: "nsdeploy-agent-mcp/v1",
      network: "citeaudit_network",
      front_man: "citation_coordinator",
      available: false,
      reason: "Static bundle.",
    },
    linking: {
      protocol: "nsdeploy-link/v1",
      exports: [
        {
          network: "citeaudit_network",
          front_man: "citation_coordinator",
          aliases: ["citeaudit_network", "citation_coordinator"],
          url: "citeaudit_network",
        },
      ],
      imports: [],
    },
    deployment: {
      mode: "static",
      self_contained_runtime: true,
    },
    actions: {
      version: 1,
      module: "./site-actions.js",
      bridge: "./bridge/action-bridge.html",
      agentTools: ["list_claims", "filter_findings", "export_attestation"],
    },
    ...overrides,
  };
}

function createMultiAgentNetwork(overrides = {}) {
  return {
    metadata: {
      description: "Audits scholarly claims, retractions, and cross-checks reproducibility.",
      sample_queries: ["Audit manuscript claims for retracted citations."],
    },
    llm_config: {
      model_name: "alibaba/qwen3.8-flash",
    },
    max_steps: 14,
    cruse: {
      version: 1,
    },
    link_labels: {
      "http://localhost:8081/reprohub_network": "ReproHub Artifact Registry",
    },
    commondefs: {
      replacement_strings: {
        site_name: "CiteAudit",
      },
    },
    tools: [
      {
        name: "citation_coordinator",
        function: {
          description: "Coordinates scholarly claim verification and peer consultations.",
        },
        instructions: "You are the {site_name} front agent.",
        tools: ["retraction_specialist", "http://localhost:8081/reprohub_network"],
      },
      {
        name: "retraction_specialist",
        function: {
          description: "Checks retraction notices, errata, and provenance flags.",
        },
        instructions: "You help {site_name} verify retraction records.",
        tools: [],
      },
    ],
    ...overrides,
  };
}

test("1. Node 22 import guard: module loads cleanly without HTMLElement or customElements globals", () => {
  assert.equal(typeof HTMLElement, "undefined");
  assert.equal(typeof customElements, "undefined");
  assert.equal(typeof AgentWebBeacon, "function");
  assert.deepEqual(AgentWebBeacon.observedAttributes, [
    "manifest",
    "label",
    "sly-fields",
    "lang",
  ]);
});

test("2. parseManifestSummary extracts manifest metadata when network JSON is omitted", () => {
  const manifest = createSampleManifest();
  const summary = parseManifestSummary(manifest);

  assert.equal(summary.brand, "CiteAudit Scholarly Verifier");
  assert.equal(summary.networkName, "citeaudit_network");
  assert.equal(summary.frontMan, "citation_coordinator");
  assert.equal(summary.hoconPath, "./citeaudit_network.network.json");
  assert.equal(summary.routerUrl, "https://api.otari.ai/api/v1");
  assert.equal(summary.protocolPrefix, "nsdeploy");
  assert.equal(summary.peerPolicy.mode, "closed");
  assert.deepEqual(summary.allowedPeers, ["http://localhost:8081"]);
  assert.deepEqual(summary.actions.agentTools, [
    "list_claims",
    "filter_findings",
    "export_attestation",
  ]);
  assert.equal(summary.topology, "manifest-only");
});

test("3. parseManifestSummary resolves multi-agent specialists, remote partners, CRUSE, max_steps, and sly-fields", () => {
  const manifest = createSampleManifest();
  const network = createMultiAgentNetwork();
  const bridgeManifest = {
    networks: [{ name: "citeaudit_network" }],
    actions: { version: 1, module: "./bridge-actions.js" },
  };

  const summary = parseManifestSummary(manifest, network, {
    bridgeManifest,
    slyFields: "manuscriptPrivateDraft, reviewerConfidentialNotes",
  });

  assert.equal(summary.isMultiAgent, true);
  assert.equal(summary.topology, "multi-agent");
  assert.equal(summary.agentCount, 2);
  assert.deepEqual(summary.internalSpecialists, ["retraction_specialist"]);
  assert.deepEqual(summary.partnerUrls, ["http://localhost:8081/reprohub_network"]);
  assert.equal(summary.partners[0].label, "ReproHub Artifact Registry");
  assert.equal(summary.partners[0].toolName, "reprohub_network");
  assert.equal(summary.partners[0].origin, "http://localhost:8081");
  assert.equal(summary.defaultModel, "alibaba/qwen3.8-flash");
  assert.equal(summary.maxSteps, 14);
  assert.equal(summary.cruseEnabled, true);
  assert.equal(summary.cruseVersion, 1);
  assert.equal(summary.actions.bridgeActive, true);
  assert.equal(summary.actions.bridgeSharesModule, true);
  assert.equal(summary.actions.bridgeModule, "./bridge-actions.js");
  assert.deepEqual(summary.slyDataPolicy.hostHeldFields, [
    "manuscriptPrivateDraft",
    "reviewerConfidentialNotes",
  ]);
});

test("4. evaluateMvpReadiness passes cleanly on a compliant federated multi-agent MVP 0.3 site", () => {
  const manifest = createSampleManifest();
  const network = createMultiAgentNetwork();

  const report = evaluateMvpReadiness(manifest, network);

  assert.equal(report.ready, true);
  assert.equal(report.status, "ready");
  assert.equal(report.hasFrontMan, true);
  assert.equal(report.isPeerPolicyClosed, true);
  assert.equal(report.hasActionsBridge, true);
  assert.equal(report.isMultiAgent, true);
  assert.equal(report.topology, "multi-agent");
  assert.equal(report.hasPartners, true);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
});

test("5. evaluateMvpReadiness detects missing front_man in agent-manifest.json", () => {
  const manifest = createSampleManifest({
    networks: [
      {
        name: "citeaudit_network",
        hocon: "./citeaudit_network.network.json",
      },
    ],
  });
  const network = createMultiAgentNetwork();

  const report = evaluateMvpReadiness(manifest, network);

  assert.equal(report.ready, false);
  assert.equal(report.status, "error");
  assert.equal(report.hasFrontMan, false);
  assert.ok(report.errors.some((e) => e.includes("front_man")));
});

test("6. evaluateMvpReadiness detects front_man mismatch between manifest and network graph", () => {
  const manifest = createSampleManifest({
    networks: [
      {
        name: "citeaudit_network",
        front_man: "nonexistent_entry_agent",
        hocon: "./citeaudit_network.network.json",
      },
    ],
  });
  const network = createMultiAgentNetwork();

  const report = evaluateMvpReadiness(manifest, network);

  assert.equal(report.ready, false);
  assert.equal(report.hasFrontMan, false);
  assert.ok(report.errors.some((e) => e.includes("nonexistent_entry_agent")));
});

test("7. evaluateMvpReadiness distinguishes open vs closed peer_policy and warns on open mode", () => {
  const openManifest = createSampleManifest({
    peer_policy: {
      mode: "open",
      deny_origins: [],
      note: "Unrestricted outbound calls.",
    },
  });
  const network = createMultiAgentNetwork();

  const openReport = evaluateMvpReadiness(openManifest, network);
  assert.equal(openReport.peerPolicyMode, "open");
  assert.equal(openReport.isPeerPolicyClosed, false);
  assert.equal(openReport.ready, true);
  assert.equal(openReport.status, "warning");
  assert.ok(openReport.warnings.some((w) => w.includes('peer_policy.mode is "open"')));

  const closedReport = evaluateMvpReadiness(createSampleManifest(), network);
  assert.equal(closedReport.peerPolicyMode, "closed");
  assert.equal(closedReport.isPeerPolicyClosed, true);
  assert.equal(closedReport.status, "ready");
});

test("8. evaluateMvpReadiness detects missing actions.bridge when actions block is present", () => {
  const manifestWithoutBridge = createSampleManifest({
    actions: {
      version: 1,
      module: "./site-actions.js",
      agentTools: ["list_claims"],
    },
  });

  const report = evaluateMvpReadiness(manifestWithoutBridge, createMultiAgentNetwork());

  assert.equal(report.ready, false);
  assert.equal(report.status, "error");
  assert.equal(report.hasActionsBridge, false);
  assert.ok(report.errors.some((e) => e.includes("actions.bridge")));
});

test("9. evaluateMvpReadiness distinguishes single-agent vs multi-agent topology", () => {
  const singleManifest = createSampleManifest({
    allowed_peers: [],
  });
  const singleNetwork = createMultiAgentNetwork({
    link_labels: {},
    tools: [
      {
        name: "citation_coordinator",
        function: { description: "Solo front agent." },
        instructions: "You answer visitor questions.",
        tools: [],
      },
    ],
  });

  const singleReport = evaluateMvpReadiness(singleManifest, singleNetwork);
  assert.equal(singleReport.ready, true);
  assert.equal(singleReport.isMultiAgent, false);
  assert.equal(singleReport.topology, "single-agent");
  assert.equal(singleReport.agentCount, 1);
  assert.deepEqual(singleReport.internalSpecialists, []);
  assert.equal(singleReport.hasPartners, false);
});

test("10. evaluateMvpReadiness flags partner origins missing from allowed_peers and missing link_labels", () => {
  const manifest = createSampleManifest({
    allowed_peers: [], // Missing http://localhost:8081!
  });
  const network = createMultiAgentNetwork({
    link_labels: {}, // Missing label for http://localhost:8081/reprohub_network!
  });

  const report = evaluateMvpReadiness(manifest, network);

  assert.equal(report.ready, false);
  assert.ok(report.errors.some((e) => e.includes("allowed_peers")));
  assert.ok(report.errors.some((e) => e.includes("link_labels")));
});

test("11. buildPeerLinkSnippet produces accurate JSON & HOCON snippets for root and subpath origins", () => {
  const manifest = createSampleManifest();

  const rootSnippet = buildPeerLinkSnippet(manifest, {
    baseUrl: "https://citeaudit-mesh.pages.dev/index.html",
  });
  assert.equal(rootSnippet.origin, "https://citeaudit-mesh.pages.dev");
  assert.equal(
    rootSnippet.networkUrl,
    "https://citeaudit-mesh.pages.dev/citeaudit_network"
  );
  assert.equal(rootSnippet.toolName, "citeaudit_network");
  assert.deepEqual(rootSnippet.manifestPatch.allowed_peers, [
    "https://citeaudit-mesh.pages.dev",
  ]);
  assert.ok(rootSnippet.hoconSnippet.includes('"link_labels"'));
  assert.ok(
    rootSnippet.hoconSnippet.includes(
      '"https://citeaudit-mesh.pages.dev/citeaudit_network": "CiteAudit Scholarly Verifier"'
    )
  );

  // Subpath deployment check (toolName includes path prefix per runtime safeName)
  const subpathSnippet = buildPeerLinkSnippet(manifest, "https://scholar.example/mesh/");
  assert.equal(subpathSnippet.origin, "https://scholar.example");
  assert.equal(
    subpathSnippet.networkUrl,
    "https://scholar.example/mesh/citeaudit_network"
  );
  assert.equal(subpathSnippet.toolName, "mesh_citeaudit_network");
});

test("12. probeArtifactHeaders succeeds when all required artifacts return HTTP 200 with CORS *", async () => {
  const manifest = createSampleManifest();

  const mockFetch = async (url) => {
    const u = new URL(url);
    if (u.pathname.endsWith("/.well-known/agent-card.json")) {
      return {
        ok: false,
        status: 404,
        headers: new Map(),
      };
    }
    return {
      ok: true,
      status: 200,
      headers: new Map([["access-control-allow-origin", "*"]]),
      json: async () => (u.pathname.endsWith("/agent-manifest.json") ? manifest : {}),
    };
  };

  const report = await probeArtifactHeaders("http://127.0.0.1:8080/agent-manifest.json", {
    fetch: mockFetch,
    pageOrigin: "http://127.0.0.1:8080",
  });

  assert.equal(report.ok, true);
  assert.equal(report.allHttpOk, true);
  assert.equal(report.allCorsCompliant, true);
  assert.equal(report.isSameOrigin, true);
  assert.equal(report.isLoopback, true);
  assert.ok(report.originNote.includes("Same-origin loopback probe"));
  assert.equal(report.summary.required, 6);
  assert.equal(report.summary.passed, 6);
  assert.equal(report.summary.missingCors, 0);

  const checkedNames = report.artifacts.map((a) => a.name);
  assert.deepEqual(checkedNames, [
    "agent-manifest.json",
    "citeaudit_network.network.json",
    "links.json",
    "agent-mcp.json",
    ".well-known/nsdeploy.json",
    ".well-known/nsdeploy-agent.json",
    ".well-known/agent-card.json",
  ]);
});

test("13. probeArtifactHeaders flags missing Access-Control-Allow-Origin headers on required artifacts", async () => {
  const manifest = createSampleManifest();

  const mockFetch = async (url) => {
    const u = new URL(url);
    // Simulate misconfigured static server forgetting CORS headers on .well-known/* and links.json
    const hasCors =
      u.pathname === "/agent-manifest.json" ||
      u.pathname === "/citeaudit_network.network.json";
    const headers = new Map();
    if (hasCors) {
      headers.set("access-control-allow-origin", "*");
    }
    return {
      ok: true,
      status: 200,
      headers,
      json: async () => (u.pathname === "/agent-manifest.json" ? manifest : {}),
    };
  };

  const report = await probeArtifactHeaders("https://citeaudit-mesh.pages.dev/", {
    fetch: mockFetch,
    pageOrigin: "https://reprohub-mesh.pages.dev",
  });

  assert.equal(report.ok, false);
  assert.equal(report.allHttpOk, true);
  assert.equal(report.allCorsCompliant, false);
  assert.equal(report.isSameOrigin, false);
  assert.equal(report.summary.missingCors, 4);

  const linksResult = report.artifacts.find((a) => a.name === "links.json");
  assert.equal(linksResult.state, "missing_cors");
  assert.equal(linksResult.corsOk, false);
});

test("14. probeArtifactHeaders reports HTTP 404 failures on required artifacts accurately", async () => {
  const manifest = createSampleManifest();

  const mockFetch = async (url) => {
    const u = new URL(url);
    if (u.pathname.endsWith("agent-mcp.json")) {
      return {
        ok: false,
        status: 404,
        headers: new Map([["access-control-allow-origin", "*"]]),
      };
    }
    return {
      ok: true,
      status: 200,
      headers: new Map([["access-control-allow-origin", "*"]]),
      json: async () => (u.pathname.endsWith("/agent-manifest.json") ? manifest : {}),
    };
  };

  const report = await probeArtifactHeaders("http://localhost:8081/agent-manifest.json", {
    fetch: mockFetch,
  });

  assert.equal(report.ok, false);
  assert.equal(report.allHttpOk, false);
  assert.equal(report.summary.failedHttp, 1);
  const mcpArt = report.artifacts.find((a) => a.name === "agent-mcp.json");
  assert.equal(mcpArt.state, "http_error");
  assert.equal(mcpArt.status, 404);
});

test("15. AgentWebBeacon renders accessible Shadow DOM drawer (role=dialog, aria-modal=false, 4 sections, Escape close)", async (t) => {
  const docListeners = new Map();

  class StubNode {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = "";
      this.attrs = new Map();
      this.children = [];
      this.listeners = new Map();
      this.focused = false;
      this.text = "";
    }
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    }
    getAttribute(k) {
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    }
    addEventListener(type, fn) {
      this.listeners.set(type, fn);
    }
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    replaceChildren(...nodes) {
      this.children = nodes.filter(Boolean);
    }
    focus() {
      this.focused = true;
    }
    textContentDeep() {
      if (this.tagName === "#TEXT") return this.text;
      return this.children.map((c) => c.textContentDeep()).join(" ");
    }
    findAll(pred, acc = []) {
      if (pred(this)) acc.push(this);
      for (const c of this.children) c.findAll(pred, acc);
      return acc;
    }
    querySelector(sel) {
      if (sel.startsWith(".")) {
        const cls = sel.slice(1);
        return (
          this.findAll((n) => String(n.className || "").split(/\s+/).includes(cls))[0] || null
        );
      }
      return null;
    }
    getElementById(id) {
      return this.findAll((n) => n.getAttribute("id") === id)[0] || null;
    }
  }

  const prevDoc = globalThis.document;
  const prevLoc = globalThis.location;
  const prevFetch = globalThis.fetch;

  t.after(() => {
    globalThis.document = prevDoc;
    globalThis.location = prevLoc;
    globalThis.fetch = prevFetch;
  });

  globalThis.document = {
    createElement: (tag) => new StubNode(tag),
    createTextNode: (str) => {
      const n = new StubNode("#text");
      n.text = String(str);
      return n;
    },
    addEventListener: (type, fn) => docListeners.set(type, fn),
    removeEventListener: (type) => docListeners.delete(type),
  };
  globalThis.location = new URL("http://127.0.0.1:8080/index.html");

  const manifest = createSampleManifest();
  const network = createMultiAgentNetwork();
  const bridgeManifest = {
    networks: [{ name: "citeaudit_network" }],
    actions: { version: 1, module: "./bridge-actions.js" },
  };

  globalThis.fetch = async (url) => {
    const u = new URL(url);
    const body = u.pathname.endsWith("/bridge/agent-manifest.json")
      ? bridgeManifest
      : u.pathname.endsWith("/citeaudit_network.network.json")
        ? network
        : manifest;
    return {
      ok: true,
      status: 200,
      headers: new Map([["access-control-allow-origin", "*"]]),
      json: async () => body,
    };
  };

  const shadowRoot = new StubNode("shadow-root");
  class TestableBeacon extends AgentWebBeacon {
    constructor() {
      super();
      this.isConnected = true;
      this._attrs = new Map([
        ["manifest", "./agent-manifest.json"],
        ["label", "CiteAudit · MVP 0.3"],
        ["sly-fields", "manuscriptPrivateDraft,reviewerConfidentialNotes"],
      ]);
    }
    attachShadow() {
      return shadowRoot;
    }
    getAttribute(name) {
      return this._attrs.get(name) ?? null;
    }
  }

  const beacon = new TestableBeacon();
  beacon.connectedCallback();
  // Wait for async metadata load to settle
  await new Promise((r) => setTimeout(r, 25));

  const trigger = shadowRoot.querySelector(".beacon-trigger");
  assert.ok(trigger);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  assert.ok(trigger.textContentDeep().includes("CiteAudit · MVP 0.3"));
  assert.ok(trigger.textContentDeep().includes("Ready"));

  // Open slide-over drawer
  beacon.toggleDrawer(true);
  await new Promise((r) => setTimeout(r, 25));

  const drawer = shadowRoot.getElementById("beacon-inspector-drawer");
  assert.ok(drawer);
  assert.equal(drawer.getAttribute("role"), "dialog");
  assert.equal(drawer.getAttribute("aria-modal"), "false");
  assert.equal(drawer.getAttribute("aria-hidden"), "false");

  // Verify all 4 sections + live CORS button + sly-fields render
  assert.ok(shadowRoot.getElementById("sec-topology"));
  assert.ok(shadowRoot.getElementById("sec-safety"));
  assert.ok(shadowRoot.getElementById("sec-cors"));
  assert.ok(shadowRoot.getElementById("sec-link"));

  const fullText = drawer.textContentDeep();
  assert.ok(fullText.includes("Run Live Origin & CORS Audit"));
  assert.ok(fullText.includes("retraction_specialist"));
  assert.ok(fullText.includes("Bridge Active · Shared Actions"));
  assert.ok(fullText.includes("manuscriptPrivateDraft (local-only)"));
  assert.ok(fullText.includes("reviewerConfidentialNotes (local-only)"));

  // Press Escape key -> closes drawer and restores focus to trigger
  const keyHandler = docListeners.get("keydown");
  assert.equal(typeof keyHandler, "function");
  keyHandler({ key: "Escape", stopPropagation() {} });

  const closedDrawer = shadowRoot.getElementById("beacon-inspector-drawer");
  assert.equal(closedDrawer.getAttribute("aria-hidden"), "true");
  beacon.disconnectedCallback();
});

test("16. resolveBeaconLang keeps English default and resolves zh / zh-CN / zh-Hans + documentElement.lang fallback", () => {
  // Default "en" when unset or "en"
  assert.equal(resolveBeaconLang(null, ""), "en");
  assert.equal(resolveBeaconLang(undefined, "en"), "en");
  assert.equal(resolveBeaconLang("en", "zh-CN"), "en");
  assert.equal(resolveBeaconLang("fr", "zh-CN"), "en");

  // Explicit Chinese attribute variants
  assert.equal(resolveBeaconLang("zh", ""), "zh-CN");
  assert.equal(resolveBeaconLang("zh-CN", ""), "zh-CN");
  assert.equal(resolveBeaconLang("zh-Hans", ""), "zh-CN");
  assert.equal(resolveBeaconLang("ZH-cn", "en"), "zh-CN");

  // Fallback to <html lang> when element lang attribute is omitted
  assert.equal(resolveBeaconLang(null, "zh"), "zh-CN");
  assert.equal(resolveBeaconLang(null, "zh-CN"), "zh-CN");
  assert.equal(resolveBeaconLang("", "zh-Hans-CN"), "zh-CN");
});

test("17. AgentWebBeacon renders Simplified Chinese badge, tabs, KV labels, gates, CORS button, copy buttons, and 需检查 warning when lang=zh-CN", async (t) => {
  class StubNode {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = "";
      this.attrs = new Map();
      this.children = [];
      this.listeners = new Map();
      this.focused = false;
      this.text = "";
    }
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    }
    getAttribute(k) {
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    }
    addEventListener(type, fn) {
      this.listeners.set(type, fn);
    }
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    replaceChildren(...nodes) {
      this.children = nodes.filter(Boolean);
    }
    focus() {
      this.focused = true;
    }
    textContentDeep() {
      if (this.tagName === "#TEXT") return this.text;
      return this.children.map((c) => c.textContentDeep()).join(" ");
    }
    findAll(pred, acc = []) {
      if (pred(this)) acc.push(this);
      for (const c of this.children) c.findAll(pred, acc);
      return acc;
    }
    querySelector(sel) {
      if (sel.startsWith(".")) {
        const cls = sel.slice(1);
        return (
          this.findAll((n) => String(n.className || "").split(/\s+/).includes(cls))[0] || null
        );
      }
      return null;
    }
    getElementById(id) {
      return this.findAll((n) => n.getAttribute("id") === id)[0] || null;
    }
  }

  const prevDoc = globalThis.document;
  const prevLoc = globalThis.location;
  const prevFetch = globalThis.fetch;

  t.after(() => {
    globalThis.document = prevDoc;
    globalThis.location = prevLoc;
    globalThis.fetch = prevFetch;
  });

  globalThis.document = {
    documentElement: { lang: "en" },
    createElement: (tag) => new StubNode(tag),
    createTextNode: (str) => {
      const n = new StubNode("#text");
      n.text = String(str);
      return n;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.location = new URL("http://127.0.0.1:8080/index.html");

  let activeManifest = createSampleManifest();
  const network = createMultiAgentNetwork();
  const bridgeManifest = {
    networks: [{ name: "citeaudit_network" }],
    actions: { version: 1, module: "./bridge-actions.js" },
  };

  globalThis.fetch = async (url) => {
    const u = new URL(url);
    const body = u.pathname.endsWith("/bridge/agent-manifest.json")
      ? bridgeManifest
      : u.pathname.endsWith("/citeaudit_network.network.json")
        ? network
        : activeManifest;
    return {
      ok: true,
      status: 200,
      headers: new Map([["access-control-allow-origin", "*"]]),
      json: async () => body,
    };
  };

  const shadowRoot = new StubNode("shadow-root");
  class ZhBeacon extends AgentWebBeacon {
    constructor() {
      super();
      this.isConnected = true;
      this._attrs = new Map([
        ["manifest", "./agent-manifest.json"],
        ["lang", "zh-CN"],
        ["sly-fields", "manuscriptPrivateDraft,reviewerConfidentialNotes"],
      ]);
    }
    attachShadow() {
      return shadowRoot;
    }
    getAttribute(name) {
      return this._attrs.get(name) ?? null;
    }
    setAttribute(name, val) {
      const oldVal = this.getAttribute(name);
      this._attrs.set(name, String(val));
      this.attributeChangedCallback(name, oldVal, String(val));
    }
  }

  const beacon = new ZhBeacon();
  beacon.connectedCallback();
  await new Promise((r) => setTimeout(r, 25));

  const triggerText = shadowRoot.querySelector(".beacon-trigger").textContentDeep();
  assert.ok(triggerText.includes("智能体网络 · MVP 0.3"));
  assert.ok(triggerText.includes("就绪"));
  assert.ok(triggerText.includes("2 智能体 · 1 伙伴站"));

  beacon.toggleDrawer(true);
  await new Promise((r) => setTimeout(r, 25));

  const drawerText = shadowRoot.getElementById("beacon-inspector-drawer").textContentDeep();
  assert.ok(drawerText.includes("关闭 · Esc"));
  assert.ok(drawerText.includes("EN / 中文"));
  assert.ok(drawerText.includes("1. 网络拓扑"));
  assert.ok(drawerText.includes("2. 安全门禁"));
  assert.ok(drawerText.includes("3. 跨域自检"));
  assert.ok(drawerText.includes("4. 互联与隐私"));
  assert.ok(drawerText.includes("站点品牌"));
  assert.ok(drawerText.includes("网络标识"));
  assert.ok(drawerText.includes("入口智能体"));
  assert.ok(drawerText.includes("默认模型"));
  assert.ok(drawerText.includes("默认推理路由"));
  assert.ok(drawerText.includes("步数上限与 CRUSE"));
  assert.ok(drawerText.includes("内部专家智能体"));
  assert.ok(drawerText.includes("远程协作伙伴站网络"));
  assert.ok(drawerText.includes("只读无副作用检查"));
  assert.ok(drawerText.includes("可逆页面状态变更"));
  assert.ok(drawerText.includes("强制人工确认安全门禁"));
  assert.ok(drawerText.includes("运行跨域与发现文件实时自检"));
  assert.ok(drawerText.includes("复制 JSON"));
  assert.ok(drawerText.includes("复制 HOCON"));
  assert.ok(drawerText.includes("manuscriptPrivateDraft（仅限本地）"));
  assert.ok(drawerText.includes("零遥测追踪 · 仅读取本站公开静态发现文件"));

  // Verify copy button changes to "已复制"
  await beacon._copyText("manifest", "{}");
  const copiedText = shadowRoot.getElementById("beacon-inspector-drawer").textContentDeep();
  assert.ok(copiedText.includes("已复制"));

  // Verify non-ready manifest renders "需检查" on badge pill
  activeManifest = createSampleManifest({
    peer_policy: { mode: "open", deny_origins: [] },
  });
  await beacon.refreshSiteMetadata();
  const warnTriggerText = shadowRoot.querySelector(".beacon-trigger").textContentDeep();
  assert.ok(warnTriggerText.includes("需检查"));

  beacon.disconnectedCallback();
});

test("18. AgentWebBeacon supports live language switching via html[lang], openscholar:langchange event, EN/中文 drawer toggle, and lang attribute", async (t) => {
  const winListeners = new Map();
  const dispatchedEvents = [];

  class StubNode {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = "";
      this.attrs = new Map();
      this.children = [];
      this.listeners = new Map();
      this.focused = false;
      this.text = "";
    }
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    }
    getAttribute(k) {
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    }
    addEventListener(type, fn) {
      this.listeners.set(type, fn);
    }
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    replaceChildren(...nodes) {
      this.children = nodes.filter(Boolean);
    }
    focus() {
      this.focused = true;
    }
    textContentDeep() {
      if (this.tagName === "#TEXT") return this.text;
      return this.children.map((c) => c.textContentDeep()).join(" ");
    }
    findAll(pred, acc = []) {
      if (pred(this)) acc.push(this);
      for (const c of this.children) c.findAll(pred, acc);
      return acc;
    }
    querySelector(sel) {
      if (sel.startsWith(".")) {
        const cls = sel.slice(1);
        return (
          this.findAll((n) => String(n.className || "").split(/\s+/).includes(cls))[0] || null
        );
      }
      return null;
    }
    getElementById(id) {
      return this.findAll((n) => n.getAttribute("id") === id)[0] || null;
    }
  }

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevLoc = globalThis.location;
  const prevFetch = globalThis.fetch;

  t.after(() => {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.location = prevLoc;
    globalThis.fetch = prevFetch;
  });

  globalThis.document = {
    documentElement: { lang: "en" },
    createElement: (tag) => new StubNode(tag),
    createTextNode: (str) => {
      const n = new StubNode("#text");
      n.text = String(str);
      return n;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = {
    addEventListener(type, fn) {
      const list = winListeners.get(type) || [];
      list.push(fn);
      winListeners.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = winListeners.get(type) || [];
      winListeners.set(
        type,
        list.filter((h) => h !== fn)
      );
    },
    dispatchEvent(evt) {
      dispatchedEvents.push(evt);
      const list = winListeners.get(evt.type) || [];
      for (const fn of list) fn(evt);
      return true;
    },
  };
  globalThis.location = new URL("http://127.0.0.1:8080/index.html");

  const manifest = createSampleManifest();
  const network = createMultiAgentNetwork();
  globalThis.fetch = async (url) => {
    const u = new URL(url);
    const body = u.pathname.endsWith("/citeaudit_network.network.json") ? network : manifest;
    return {
      ok: true,
      status: 200,
      headers: new Map([["access-control-allow-origin", "*"]]),
      json: async () => body,
    };
  };

  const shadowRoot = new StubNode("shadow-root");
  class LiveBeacon extends AgentWebBeacon {
    constructor() {
      super();
      this.isConnected = true;
      this._attrs = new Map([["manifest", "./agent-manifest.json"]]);
    }
    attachShadow() {
      return shadowRoot;
    }
    getAttribute(name) {
      return this._attrs.get(name) ?? null;
    }
    setAttribute(name, val) {
      const oldVal = this.getAttribute(name);
      this._attrs.set(name, String(val));
      this.attributeChangedCallback(name, oldVal, String(val));
    }
  }

  const beacon = new LiveBeacon();
  beacon.connectedCallback();
  await new Promise((r) => setTimeout(r, 25));

  // 1. Default is English
  assert.equal(beacon.lang, "en");
  assert.ok(shadowRoot.querySelector(".beacon-trigger").textContentDeep().includes("Ready"));

  // 2. Host page dispatches "openscholar:langchange" -> live switch to zh-CN
  globalThis.window.dispatchEvent(
    new CustomEvent("openscholar:langchange", { detail: { lang: "zh-CN" } })
  );
  assert.equal(beacon.lang, "zh-CN");
  assert.ok(shadowRoot.querySelector(".beacon-trigger").textContentDeep().includes("就绪"));
  assert.ok(
    shadowRoot.getElementById("beacon-inspector-drawer").textContentDeep().includes("1. 网络拓扑")
  );

  // 3. Clicking the Drawer header EN / 中文 toggle button switches back to "en" and dispatches event
  beacon.toggleDrawer(true);
  await new Promise((r) => setTimeout(r, 25));
  dispatchedEvents.length = 0;

  const langBtn = shadowRoot.querySelector(".lang-btn");
  assert.ok(langBtn);
  assert.equal(langBtn.textContentDeep(), "EN / 中文");
  const clickFn = langBtn.listeners.get("click");
  assert.equal(typeof clickFn, "function");
  clickFn();

  assert.equal(beacon.lang, "en");
  assert.equal(dispatchedEvents.length, 1);
  assert.equal(dispatchedEvents[0].type, "openscholar:langchange");
  assert.equal(dispatchedEvents[0].detail.lang, "en");
  assert.ok(shadowRoot.querySelector(".beacon-trigger").textContentDeep().includes("Ready"));
  assert.ok(
    shadowRoot.getElementById("beacon-inspector-drawer").textContentDeep().includes("Close · Esc")
  );

  // 4. Clicking EN / 中文 toggle again switches to "zh-CN" and dispatches event
  const langBtn2 = shadowRoot.querySelector(".lang-btn");
  langBtn2.listeners.get("click")();
  assert.equal(beacon.lang, "zh-CN");
  assert.equal(dispatchedEvents[1].detail.lang, "zh-CN");
  assert.ok(
    shadowRoot.getElementById("beacon-inspector-drawer").textContentDeep().includes("关闭 · Esc")
  );

  // 5. Explicit setAttribute("lang", "en") switches back to English
  beacon.setAttribute("lang", "en");
  assert.equal(beacon.lang, "en");
  assert.ok(shadowRoot.querySelector(".beacon-trigger").textContentDeep().includes("Ready"));

  beacon.disconnectedCallback();
  assert.deepEqual(winListeners.get("openscholar:langchange"), []);

  // 6. Unattributed <agent-web-beacon> inherits <html lang="zh-CN"> automatically
  globalThis.document.documentElement.lang = "zh-CN";
  const shadowRootZhHtml = new StubNode("shadow-root");
  class HtmlInheritedBeacon extends AgentWebBeacon {
    constructor() {
      super();
      this.isConnected = true;
      this._attrs = new Map([["manifest", "./agent-manifest.json"]]);
    }
    attachShadow() {
      return shadowRootZhHtml;
    }
    getAttribute(name) {
      return this._attrs.get(name) ?? null;
    }
  }
  const inheritedBeacon = new HtmlInheritedBeacon();
  inheritedBeacon.connectedCallback();
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(inheritedBeacon.lang, "zh-CN");
  assert.ok(shadowRootZhHtml.querySelector(".beacon-trigger").textContentDeep().includes("就绪"));
  inheritedBeacon.disconnectedCallback();
});


