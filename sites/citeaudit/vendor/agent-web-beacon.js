/**
 * <agent-web-beacon> — Embeddable Trust, Topology & CORS Readiness Inspector
 * for the Worldwide Agentic Web (MVP Profile 0.3).
 *
 * Zero-dependency, self-contained ES module:
 * - Browser: Registers `<agent-web-beacon>` Custom Element with isolated Shadow DOM,
 *   trusted-types-safe DOM construction (no `innerHTML`), keyboard/ARIA accessibility,
 *   and zero external network requests or telemetry.
 * - Node.js (>=22): Exports pure programmatic inspection & audit helpers
 *   (`parseManifestSummary`, `evaluateMvpReadiness`, `buildPeerLinkSnippet`,
 *   `probeArtifactHeaders`) guarded cleanly against missing browser globals.
 *
 * @license Apache-2.0
 */

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
const EXPECTED_BRIDGE_PATH = "./bridge/action-bridge.html";
const DEFAULT_MANIFEST_ATTR = "./agent-manifest.json";
const DEFAULT_LABEL_ATTR = "Agentic Web · MVP 0.3";
const DEFAULT_LABEL_ATTR_ZH = "智能体网络 · MVP 0.3";

/**
 * Resolves the active UI language (`"en"` or `"zh-CN"`) for `<agent-web-beacon>`.
 * - Explicit `attrLang`: `"zh"`, `"zh-CN"`, `"zh-Hans"` (case-insensitive) -> `"zh-CN"`, anything else -> `"en"`.
 * - Fallback `docLang` (when `attrLang` is unset/empty): starts with `"zh"` -> `"zh-CN"`, else `"en"`.
 *
 * @param {string|null|undefined} attrLang - Explicit `lang` attribute or event override.
 * @param {string|null|undefined} [docLang=""] - Fallback `document.documentElement.lang`.
 * @returns {"en"|"zh-CN"}
 */
export function resolveBeaconLang(attrLang, docLang = "") {
  if (typeof attrLang === "string" && attrLang.trim() !== "") {
    const normalized = attrLang.trim().toLowerCase();
    if (normalized === "zh" || normalized === "zh-cn" || normalized === "zh-hans") {
      return "zh-CN";
    }
    return "en";
  }
  if (typeof docLang === "string" && docLang.trim().toLowerCase().startsWith("zh")) {
    return "zh-CN";
  }
  return "en";
}

const DEFAULT_KEYS_PUSHDOWN = [
  "llm_config",
  "verbose",
  "max_steps",
  "max_iterations",
  "max_execution_seconds",
  "max_attempts",
];

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function deepClone(value) {
  if (value === null || typeof value !== "object") return value;
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function safeToolName(raw) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9_]/g, "_")
    .replace(/^_+/, "")
    .slice(0, 60) || "tool";
}

function isExternalAgentRef(ref) {
  if (typeof ref !== "string") return false;
  return /^https?:\/\//i.test(ref) || ref.startsWith("/");
}

function isMcpToolRef(ref) {
  if (isPlainObject(ref)) return true;
  if (typeof ref !== "string" || !/^https?:\/\//i.test(ref)) return false;
  const lowered = ref.toLowerCase();
  if (
    lowered.includes("/mcp/") ||
    lowered.endsWith("/mcp") ||
    lowered.includes("//mcp.") ||
    lowered.includes(".mcp.")
  ) {
    return true;
  }
  try {
    const parsed = new URL(ref);
    const hostParts = parsed.hostname.toLowerCase().split(".");
    const pathParts = parsed.pathname.split("/").filter(Boolean).map((p) => p.toLowerCase());
    return hostParts.includes("mcp") || pathParts.includes("mcp");
  } catch {
    return false;
  }
}

function parseExternalNetworkUrl(ref, fallbackOrigin = "") {
  if (typeof ref !== "string") {
    return { origin: "", agentName: "", url: "", toolName: "tool", isLoopback: false, protocol: "" };
  }
  if (ref.startsWith("/")) {
    const origin = fallbackOrigin || "";
    const agentName = ref.replace(/^\/+/, "");
    return {
      origin,
      agentName,
      url: origin ? `${origin}${ref}` : ref,
      toolName: safeToolName(agentName),
      isLoopback: false,
      protocol: origin.startsWith("https:") ? "https:" : origin.startsWith("http:") ? "http:" : "",
    };
  }
  try {
    const u = new URL(ref);
    const agentName = u.pathname.replace(/^\/+/, "");
    return {
      origin: u.origin,
      agentName,
      url: u.href,
      toolName: safeToolName(agentName),
      isLoopback: LOOPBACK_HOSTS.has(u.hostname.toLowerCase()),
      protocol: u.protocol,
    };
  } catch {
    return {
      origin: "",
      agentName: ref,
      url: ref,
      toolName: safeToolName(ref),
      isLoopback: false,
      protocol: "",
    };
  }
}

function normalizeNetworkConfig(rawConfig) {
  if (!isPlainObject(rawConfig)) return null;
  let config = deepClone(rawConfig);
  const commondefs = isPlainObject(config.commondefs) ? config.commondefs : {};
  const replacementStrings = isPlainObject(commondefs.replacement_strings)
    ? commondefs.replacement_strings
    : {};
  const replacementValues = isPlainObject(commondefs.replacement_values)
    ? commondefs.replacement_values
    : {};

  const walk = (val) => {
    if (Array.isArray(val)) return val.map(walk);
    if (isPlainObject(val)) {
      const out = {};
      for (const [k, v] of Object.entries(val)) out[k] = walk(v);
      return out;
    }
    if (typeof val === "string") {
      if (Object.prototype.hasOwnProperty.call(replacementValues, val)) {
        return replacementValues[val];
      }
      return val.replace(/\{([A-Za-z0-9_]+)\}/g, (match, token) =>
        Object.prototype.hasOwnProperty.call(replacementStrings, token)
          ? String(replacementStrings[token])
          : match
      );
    }
    return val;
  };

  config = walk(config);
  const tools = Array.isArray(config.tools) ? config.tools : [];
  for (const agent of tools) {
    if (!isPlainObject(agent)) continue;
    for (const key of DEFAULT_KEYS_PUSHDOWN) {
      if (key in config) {
        if (isPlainObject(config[key]) && isPlainObject(agent[key])) {
          agent[key] = { ...deepClone(config[key]), ...agent[key] };
        } else if (!(key in agent)) {
          agent[key] = deepClone(config[key]);
        }
      }
    }
    if (typeof agent.name === "string") agent.name = agent.name.trim();
  }
  return config;
}

function findNetworkFrontMan(config) {
  if (!isPlainObject(config) || !Array.isArray(config.tools)) return "";
  for (const entry of config.tools) {
    if (
      isPlainObject(entry) &&
      typeof entry.name === "string" &&
      entry.name.trim() &&
      entry.instructions &&
      !entry.class &&
      !entry.toolbox
    ) {
      return entry.name.trim();
    }
  }
  if (config.tools.length > 0 && isPlainObject(config.tools[0]) && typeof config.tools[0].name === "string") {
    return config.tools[0].name.trim();
  }
  return "";
}

function classifyNetworkToolRef(config, ref) {
  if (typeof ref !== "string" || isMcpToolRef(ref)) {
    return "mcp";
  }
  const tools = Array.isArray(config?.tools) ? config.tools : [];
  const names = new Set(
    tools
      .filter((t) => isPlainObject(t) && typeof t.name === "string")
      .map((t) => t.name.trim())
  );
  if (isExternalAgentRef(ref) && !names.has(ref)) {
    return "remote";
  }
  const spec = tools.find((t) => isPlainObject(t) && t.name === ref) || null;
  if (!spec) {
    const linkSlots = isPlainObject(config?.link_slots) ? config.link_slots : {};
    if (Object.prototype.hasOwnProperty.call(linkSlots, ref)) return "link";
    return "missing";
  }
  if (spec.class) return "coded";
  if (spec.toolbox) return "toolbox";
  return "agent";
}

function parseSlyFieldsInput(slyFields) {
  if (Array.isArray(slyFields)) {
    return slyFields.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof slyFields === "string") {
    return slyFields
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function extractProtocolPrefix(linkingProtocol) {
  const raw = String(linkingProtocol || "").trim();
  const match = raw.match(/^([a-z][a-z0-9-]*)-link\/v1$/i);
  return match ? match[1].toLowerCase() : "nsdeploy";
}

/**
 * Parses `agent-manifest.json` alongside optional `<network>.network.json` and
 * `./bridge/agent-manifest.json` into a normalized topology, capability, and privacy summary.
 *
 * @param {object} manifest - Parsed `agent-manifest.json` object.
 * @param {object|null} [networkConfig=null] - Optional parsed `<network>.network.json` object.
 * @param {object} [options={}] - Optional `{ bridgeManifest, slyFields }`.
 * @returns {object} Normalized manifest and network summary.
 */
export function parseManifestSummary(manifest, networkConfig = null, options = {}) {
  const safeManifest = isPlainObject(manifest) ? manifest : {};
  const resolvedNetwork = normalizeNetworkConfig(networkConfig);

  let bridgeManifest = null;
  let slyFields = [];
  if (isPlainObject(options)) {
    if ("bridgeManifest" in options || "slyFields" in options) {
      bridgeManifest = isPlainObject(options.bridgeManifest) ? options.bridgeManifest : null;
      slyFields = parseSlyFieldsInput(options.slyFields);
    } else if ("actions" in options || "networks" in options) {
      bridgeManifest = options;
    }
  }

  const rawNetworks = Array.isArray(safeManifest.networks)
    ? safeManifest.networks.filter(isPlainObject)
    : [];
  const primaryEntry = rawNetworks[0] || {};

  const brand = typeof safeManifest.brand === "string" && safeManifest.brand.trim()
    ? safeManifest.brand.trim()
    : "Unnamed Agentic Site";
  const networkName = typeof primaryEntry.name === "string" && primaryEntry.name.trim()
    ? primaryEntry.name.trim()
    : "";
  const manifestFrontMan = typeof primaryEntry.front_man === "string"
    ? primaryEntry.front_man.trim()
    : "";
  const networkFrontMan = resolvedNetwork ? findNetworkFrontMan(resolvedNetwork) : "";
  const frontMan = manifestFrontMan || networkFrontMan || "";
  const hoconPath = typeof primaryEntry.hocon === "string" && primaryEntry.hocon.trim()
    ? primaryEntry.hocon.trim()
    : networkName
      ? `./${networkName}.network.json`
      : "";

  const description =
    (typeof primaryEntry.description === "string" && primaryEntry.description.trim()) ||
    (typeof resolvedNetwork?.metadata?.description === "string" &&
      resolvedNetwork.metadata.description.trim()) ||
    "";

  const tags = Array.isArray(primaryEntry.tags)
    ? primaryEntry.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];
  const sampleQueries = Array.isArray(primaryEntry.sample_queries)
    ? primaryEntry.sample_queries.map((q) => String(q).trim()).filter(Boolean)
    : Array.isArray(resolvedNetwork?.metadata?.sample_queries)
      ? resolvedNetwork.metadata.sample_queries.map((q) => String(q).trim()).filter(Boolean)
      : [];

  const llmRouter = isPlainObject(safeManifest.llm_router) ? safeManifest.llm_router : {};
  const routerUrl = typeof llmRouter.base_url === "string" ? llmRouter.base_url.trim() : "";
  const byokRouterUrl = typeof llmRouter.byok_router === "string" ? llmRouter.byok_router.trim() : "";
  const routerMock = Boolean(llmRouter.mock);

  const rawPolicy = isPlainObject(safeManifest.peer_policy)
    ? safeManifest.peer_policy
    : isPlainObject(safeManifest.web_policy)
      ? safeManifest.web_policy
      : null;
  const peerPolicyMode = rawPolicy && typeof rawPolicy.mode === "string" && rawPolicy.mode.trim()
    ? rawPolicy.mode.trim()
    : "missing";
  const peerPolicy = {
    defined: Boolean(rawPolicy),
    mode: peerPolicyMode,
    denyOrigins: Array.isArray(rawPolicy?.deny_origins)
      ? rawPolicy.deny_origins.map((o) => String(o).trim()).filter(Boolean)
      : [],
    note: typeof rawPolicy?.note === "string" ? rawPolicy.note.trim() : "",
  };

  const allowedPeers = Array.isArray(safeManifest.allowed_peers)
    ? safeManifest.allowed_peers.map((p) => String(p).trim()).filter(Boolean)
    : [];

  const linking = isPlainObject(safeManifest.linking) ? safeManifest.linking : {};
  const linkingProtocol = typeof linking.protocol === "string" ? linking.protocol.trim() : "";
  const protocolPrefix = extractProtocolPrefix(linkingProtocol);

  const agentMcpRaw = isPlainObject(safeManifest.agent_mcp) ? safeManifest.agent_mcp : {};
  const agentMcp = {
    protocol: typeof agentMcpRaw.protocol === "string" ? agentMcpRaw.protocol.trim() : "",
    network: typeof agentMcpRaw.network === "string" ? agentMcpRaw.network.trim() : "",
    frontMan: typeof agentMcpRaw.front_man === "string" ? agentMcpRaw.front_man.trim() : "",
    available: Boolean(agentMcpRaw.available),
    reason: typeof agentMcpRaw.reason === "string" ? agentMcpRaw.reason.trim() : "",
  };

  const rawActions = isPlainObject(safeManifest.actions) ? safeManifest.actions : null;
  const agentTools = Array.isArray(rawActions?.agentTools)
    ? rawActions.agentTools.map((t) => String(t).trim()).filter(Boolean)
    : [];
  const bridgePath = typeof rawActions?.bridge === "string" ? rawActions.bridge.trim() : "";
  const bridgeModule =
    isPlainObject(bridgeManifest?.actions) && typeof bridgeManifest.actions.module === "string"
      ? bridgeManifest.actions.module.trim()
      : "";

  const actions = {
    hasActions: Boolean(rawActions),
    version: typeof rawActions?.version === "number" ? rawActions.version : null,
    module: typeof rawActions?.module === "string" ? rawActions.module.trim() : "",
    bridge: bridgePath,
    hasBridge: Boolean(bridgePath),
    agentTools,
    bridgeActive: bridgeManifest ? true : null,
    bridgeSharesModule: bridgeManifest ? Boolean(bridgeModule) : null,
    bridgeModule,
  };

  // Topology extraction from resolved `<network>.network.json`
  const agents = [];
  const internalSpecialists = [];
  const partnerMap = new Map();
  const mcpUrls = new Set();
  const explicitDownstreamAllows = [];
  const explicitUpstreamAllows = [];
  const linkLabels = isPlainObject(resolvedNetwork?.link_labels) ? resolvedNetwork.link_labels : {};

  if (resolvedNetwork && Array.isArray(resolvedNetwork.tools)) {
    for (const spec of resolvedNetwork.tools) {
      if (!isPlainObject(spec) || typeof spec.name !== "string") continue;
      if (spec.class || spec.toolbox) continue;

      const name = spec.name.trim();
      const isFront = Boolean(frontMan && name === frontMan);
      if (!isFront) {
        internalSpecialists.push(name);
      }

      const internalTargets = [];
      const remoteTargets = [];
      const mcpTargets = [];
      const refs = Array.isArray(spec.tools) ? spec.tools : [];

      for (const ref of refs) {
        const kind = classifyNetworkToolRef(resolvedNetwork, ref);
        if (kind === "agent") {
          internalTargets.push(ref);
        } else if (kind === "remote") {
          remoteTargets.push(ref);
          const parsed = parseExternalNetworkUrl(ref);
          const explicitLabel =
            Object.prototype.hasOwnProperty.call(linkLabels, ref) &&
            typeof linkLabels[ref] === "string"
              ? linkLabels[ref].trim()
              : "";
          if (!partnerMap.has(ref)) {
            partnerMap.set(ref, {
              url: ref,
              origin: parsed.origin,
              agentName: parsed.agentName,
              toolName: parsed.toolName,
              label: explicitLabel || "",
              hasExplicitLabel: Boolean(explicitLabel),
              isLoopback: parsed.isLoopback,
              protocol: parsed.protocol,
              calledBy: [name],
            });
          } else {
            const existing = partnerMap.get(ref);
            if (!existing.calledBy.includes(name)) existing.calledBy.push(name);
          }
        } else if (kind === "mcp") {
          const mcpUrl = typeof ref === "string" ? ref : String(ref?.url || "");
          if (mcpUrl) {
            mcpTargets.push(mcpUrl);
            mcpUrls.add(mcpUrl);
          }
        }
      }

      const dsAllow = spec?.allow?.to_downstream?.sly_data;
      if (Array.isArray(dsAllow) && dsAllow.length > 0) {
        explicitDownstreamAllows.push({ agent: name, keys: dsAllow.map(String) });
      }
      const usAllow = spec?.allow?.to_upstream?.sly_data;
      if (Array.isArray(usAllow) && usAllow.length > 0) {
        explicitUpstreamAllows.push({ agent: name, keys: usAllow.map(String) });
      }

      agents.push({
        name,
        isFrontMan: isFront,
        description:
          typeof spec?.function?.description === "string"
            ? spec.function.description.trim()
            : "",
        model:
          typeof spec?.llm_config?.model_name === "string"
            ? spec.llm_config.model_name.trim()
            : "",
        maxSteps:
          typeof spec.max_steps === "number"
            ? spec.max_steps
            : typeof resolvedNetwork.max_steps === "number"
              ? resolvedNetwork.max_steps
              : 12,
        internalTargets,
        remoteTargets,
        mcpTargets,
      });
    }
  }

  const frontSpec = agents.find((a) => a.isFrontMan) || agents[0] || null;
  const defaultModel =
    (typeof resolvedNetwork?.llm_config?.model_name === "string" &&
      resolvedNetwork.llm_config.model_name.trim()) ||
    frontSpec?.model ||
    "";
  const maxSteps =
    typeof resolvedNetwork?.max_steps === "number"
      ? resolvedNetwork.max_steps
      : frontSpec?.maxSteps ?? 12;
  const cruseEnabled = Boolean(resolvedNetwork?.cruse);
  const cruseVersion =
    isPlainObject(resolvedNetwork?.cruse) && typeof resolvedNetwork.cruse.version === "number"
      ? resolvedNetwork.cruse.version
      : cruseEnabled
        ? 1
        : null;

  const partners = Array.from(partnerMap.values());
  const partnerUrls = partners.map((p) => p.url);
  const hasNetworkGraph = Boolean(resolvedNetwork);
  const isMultiAgent = agents.length > 1;
  const topology = hasNetworkGraph
    ? isMultiAgent
      ? "multi-agent"
      : agents.length === 1
        ? "single-agent"
        : "empty"
    : "manifest-only";

  return {
    _kind: "manifestSummary",
    brand,
    networkName,
    frontMan,
    manifestFrontMan,
    networkFrontMan,
    hoconPath,
    description,
    tags,
    sampleQueries,
    networks: rawNetworks.map((n) => ({
      name: typeof n.name === "string" ? n.name.trim() : "",
      frontMan: typeof n.front_man === "string" ? n.front_man.trim() : "",
      hocon: typeof n.hocon === "string" ? n.hocon.trim() : "",
      description: typeof n.description === "string" ? n.description.trim() : "",
    })),
    routerUrl,
    byokRouterUrl,
    routerMock,
    defaultModel,
    maxSteps,
    cruseEnabled,
    cruseVersion,
    peerPolicy,
    allowedPeers,
    linkingProtocol,
    protocolPrefix,
    linkingExports: Array.isArray(linking.exports) ? linking.exports : [],
    linkingImports: Array.isArray(linking.imports) ? linking.imports : [],
    agentMcp,
    deployment: isPlainObject(safeManifest.deployment) ? safeManifest.deployment : {},
    actions,
    hasNetworkGraph,
    topology,
    isMultiAgent,
    agentCount: agents.length,
    agents,
    internalSpecialists,
    partnerUrls,
    partners,
    mcpUrls: Array.from(mcpUrls),
    linkLabels,
    slyDataPolicy: {
      defaultMode: "deny-by-default",
      crossOriginRedacted: true,
      explicitDownstreamAllows,
      explicitUpstreamAllows,
      hostHeldFields: slyFields,
    },
  };
}

/**
 * Evaluates Worldwide Agentic Web (MVP Profile 0.3) readiness across manifest metadata,
 * multi-agent / single-agent topology, action bridge wiring, peer_policy, and partner links.
 *
 * @param {object} manifestOrSummary - Raw `agent-manifest.json` OR output of `parseManifestSummary`.
 * @param {object|null} [networkConfig=null] - Optional parsed `<network>.network.json` object.
 * @param {object} [options={}] - Optional `{ requireHttps }`.
 * @returns {object} Readiness audit report with `ready`, `status`, `checks`, `errors`, `warnings`.
 */
export function evaluateMvpReadiness(manifestOrSummary, networkConfig = null, options = {}) {
  const summary =
    isPlainObject(manifestOrSummary) && manifestOrSummary._kind === "manifestSummary"
      ? manifestOrSummary
      : parseManifestSummary(manifestOrSummary, networkConfig, options);

  const errors = [];
  const warnings = [];
  const notes = [];
  const checks = [];

  // 1. Network Entry & HOCON reference
  if (!summary.networkName) {
    errors.push("Manifest networks[0].name is missing.");
    checks.push({
      id: "network_entry",
      label: "Published Network Declaration",
      status: "fail",
      detail: "networks[0].name is missing from agent-manifest.json.",
    });
  } else if (!summary.hoconPath) {
    errors.push("Manifest networks[0].hocon path is missing.");
    checks.push({
      id: "network_entry",
      label: "Published Network Declaration",
      status: "fail",
      detail: `Network "${summary.networkName}" has no hocon JSON artifact path.`,
    });
  } else {
    checks.push({
      id: "network_entry",
      label: "Published Network Declaration",
      status: "pass",
      detail: `${summary.networkName} -> ${summary.hoconPath}`,
    });
  }

  // 2. Front Agent (`front_man`) check
  let hasFrontMan = Boolean(summary.manifestFrontMan);
  if (!summary.manifestFrontMan) {
    errors.push("Manifest networks[0].front_man is missing.");
    checks.push({
      id: "front_man",
      label: "Front Agent (front_man)",
      status: "fail",
      detail: "networks[0].front_man must declare the entry-point agent.",
    });
  } else if (summary.hasNetworkGraph) {
    const matchingSpec = summary.agents.find((a) => a.name === summary.manifestFrontMan);
    if (!matchingSpec) {
      hasFrontMan = false;
      errors.push(
        `Manifest front_man "${summary.manifestFrontMan}" was not found in network tools.`
      );
      checks.push({
        id: "front_man",
        label: "Front Agent (front_man)",
        status: "fail",
        detail: `"${summary.manifestFrontMan}" is absent from ${summary.hoconPath}.`,
      });
    } else if (summary.networkFrontMan && summary.networkFrontMan !== summary.manifestFrontMan) {
      hasFrontMan = false;
      errors.push(
        `Manifest front_man "${summary.manifestFrontMan}" differs from network front agent "${summary.networkFrontMan}".`
      );
      checks.push({
        id: "front_man",
        label: "Front Agent (front_man)",
        status: "fail",
        detail: `Manifest names "${summary.manifestFrontMan}", but network entry agent is "${summary.networkFrontMan}".`,
      });
    } else {
      checks.push({
        id: "front_man",
        label: "Front Agent (front_man)",
        status: "pass",
        detail: `Verified entry agent "${summary.manifestFrontMan}".`,
      });
    }
  } else {
    checks.push({
      id: "front_man",
      label: "Front Agent (front_man)",
      status: "pass",
      detail: `Declared entry agent "${summary.manifestFrontMan}".`,
    });
  }

  // 3. Peer Policy (`closed` vs `open` vs `missing`)
  const peerPolicyMode = summary.peerPolicy.mode;
  const isPeerPolicyClosed = peerPolicyMode === "closed";
  if (peerPolicyMode === "open") {
    warnings.push(
      'Manifest peer_policy.mode is "open"; prefer "closed" with explicit allowed_peers origins.'
    );
    checks.push({
      id: "peer_policy",
      label: "Cross-Origin Peer Policy",
      status: "warn",
      detail: 'peer_policy.mode is "open" (unrestricted outbound origin policy).',
    });
  } else if (peerPolicyMode === "closed") {
    checks.push({
      id: "peer_policy",
      label: "Cross-Origin Peer Policy",
      status: "pass",
      detail: `Closed allowlist (${summary.allowedPeers.length} allowed peer origin${summary.allowedPeers.length === 1 ? "" : "s"}).`,
    });
  } else {
    warnings.push(
      `Manifest peer_policy.mode is "${peerPolicyMode}"; declare { "mode": "closed" } explicitly.`
    );
    checks.push({
      id: "peer_policy",
      label: "Cross-Origin Peer Policy",
      status: "warn",
      detail: "peer_policy.mode is not explicitly set to \"closed\".",
    });
  }

  // 4. Action Bridge (`actions.bridge`)
  const hasActionsBridge = Boolean(
    summary.actions.hasActions && summary.actions.bridge === EXPECTED_BRIDGE_PATH
  );
  if (summary.actions.hasActions) {
    if (!summary.actions.bridge) {
      errors.push(
        `Manifest actions.bridge is missing; set "bridge": "${EXPECTED_BRIDGE_PATH}" so cross-origin callers do not stall.`
      );
      checks.push({
        id: "actions_bridge",
        label: "Cross-Origin Action Bridge",
        status: "fail",
        detail: "actions.bridge is missing from manifest actions block.",
      });
    } else if (summary.actions.bridge !== EXPECTED_BRIDGE_PATH) {
      warnings.push(
        `Manifest actions.bridge is "${summary.actions.bridge}"; standard MVP 0.3 path is "${EXPECTED_BRIDGE_PATH}".`
      );
      checks.push({
        id: "actions_bridge",
        label: "Cross-Origin Action Bridge",
        status: "warn",
        detail: `Non-standard bridge path "${summary.actions.bridge}".`,
      });
    } else {
      checks.push({
        id: "actions_bridge",
        label: "Cross-Origin Action Bridge",
        status: "pass",
        detail: `${summary.actions.bridge} (${summary.actions.agentTools.length} agentTool${summary.actions.agentTools.length === 1 ? "" : "s"}).`,
      });
    }
  } else {
    notes.push("No manifest actions block declared; network runs without page/bridge actions.");
    checks.push({
      id: "actions_bridge",
      label: "Cross-Origin Action Bridge",
      status: "pass",
      detail: "Instruction-only site (no actions block declared).",
    });
  }

  // 5. Topology & Partner Federation checks
  const allowedOriginSet = new Set(summary.allowedPeers);
  const usedOrigins = new Set();

  if (summary.hasNetworkGraph) {
    const topoLabel = summary.isMultiAgent
      ? `Multi-agent graph (front: ${summary.frontMan || "none"}, specialists: ${summary.internalSpecialists.join(", ")})`
      : summary.agentCount === 1
        ? `Single-agent network (${summary.frontMan || summary.agents[0].name})`
        : "No agents found in network tools";

    if (summary.agentCount === 0) {
      errors.push("Network configuration defines 0 agents in tools[].");
      checks.push({
        id: "topology",
        label: "Agent Graph Topology",
        status: "fail",
        detail: topoLabel,
      });
    } else {
      checks.push({
        id: "topology",
        label: "Agent Graph Topology",
        status: "pass",
        detail: topoLabel,
      });
    }

    for (const partner of summary.partners) {
      if (!partner.origin || (!partner.protocol.startsWith("http"))) {
        errors.push(`Partner tool "${partner.url}" is not a full http(s) network URL.`);
        continue;
      }
      usedOrigins.add(partner.origin);
      if (partner.protocol === "http:" && !partner.isLoopback) {
        errors.push(
          `Partner URL "${partner.url}" uses insecure HTTP on non-loopback host.`
        );
      } else if (partner.isLoopback) {
        if (options?.requireHttps) {
          warnings.push(
            `Partner URL "${partner.url}" points to local loopback; switch to HTTPS before public deployment.`
          );
        } else {
          notes.push(
            `Partner "${partner.url}" uses local loopback federation (switch to HTTPS for production hosting).`
          );
        }
      }
      if (peerPolicyMode !== "open" && !allowedOriginSet.has(partner.origin)) {
        errors.push(
          `Partner "${partner.url}" origin "${partner.origin}" is missing from manifest allowed_peers.`
        );
      }
      if (!partner.hasExplicitLabel) {
        errors.push(
          `Partner "${partner.url}" has no link_labels entry in network config.`
        );
      }
    }

    for (const mcpUrl of summary.mcpUrls) {
      const parsedMcp = parseExternalNetworkUrl(mcpUrl);
      if (parsedMcp.origin) {
        usedOrigins.add(parsedMcp.origin);
        if (peerPolicyMode !== "open" && !allowedOriginSet.has(parsedMcp.origin)) {
          errors.push(
            `MCP tool "${mcpUrl}" origin "${parsedMcp.origin}" is missing from manifest allowed_peers.`
          );
        }
      }
    }

    for (const allowedOrigin of allowedOriginSet) {
      if (!usedOrigins.has(allowedOrigin)) {
        warnings.push(
          `Manifest allowed_peers lists "${allowedOrigin}", which no agent currently calls.`
        );
      }
    }
  }

  // 6. sly_data wildcard check
  const hasWildcardSlyLeak = summary.slyDataPolicy.explicitDownstreamAllows.some((entry) =>
    entry.keys.includes("*")
  );
  if (hasWildcardSlyLeak) {
    warnings.push(
      'An agent allow.to_downstream.sly_data block contains wildcard "*"; prefer explicit field names.'
    );
  }

  const ready = errors.length === 0;
  const status = errors.length > 0 ? "error" : warnings.length > 0 ? "warning" : "ready";

  return {
    ready,
    ok: ready,
    status,
    profile: "MVP-0.3",
    hasFrontMan,
    frontMan: summary.frontMan,
    peerPolicyMode,
    isPeerPolicyClosed,
    hasActionsBridge: summary.actions.hasActions
      ? Boolean(summary.actions.bridge)
      : false,
    bridgeStandardCompliant: hasActionsBridge,
    bridgePath: summary.actions.bridge,
    topology: summary.topology,
    isMultiAgent: summary.isMultiAgent,
    agentCount: summary.agentCount,
    internalSpecialists: summary.internalSpecialists,
    partnerUrls: summary.partnerUrls,
    hasPartners: summary.partnerUrls.length > 0,
    slyDataProtected: !hasWildcardSlyLeak,
    checks,
    errors,
    warnings,
    notes,
  };
}

/**
 * Resolves a manifest URL or site folder URL into `{ origin, folderUrl, manifestUrl }`.
 */
function resolveSiteBaseUrls(baseInput) {
  let raw = "";
  if (typeof baseInput === "string" && baseInput.trim()) {
    raw = baseInput.trim();
  } else if (baseInput instanceof URL) {
    raw = baseInput.href;
  } else if (typeof location !== "undefined" && location?.href) {
    raw = location.href;
  } else {
    raw = "https://your-site.example/";
  }

  let parsed;
  try {
    const fallbackBase =
      typeof location !== "undefined" && location?.href
        ? location.href
        : "https://your-site.example/";
    parsed = new URL(raw, fallbackBase);
  } catch {
    parsed = new URL("https://your-site.example/");
  }

  const pathname = parsed.pathname || "/";
  let folderUrl;
  let manifestUrl;

  if (pathname.endsWith("/agent-manifest.json") || pathname.endsWith(".json")) {
    manifestUrl = new URL(parsed.pathname, parsed.origin).href;
    folderUrl = new URL(".", manifestUrl).href;
  } else if (/\.[a-z0-9]+$/i.test(pathname.split("/").pop() || "")) {
    // HTML page like /index.html or /policies.html
    folderUrl = new URL(".", parsed.href).href;
    manifestUrl = new URL("agent-manifest.json", folderUrl).href;
  } else {
    const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
    folderUrl = new URL(withSlash, parsed.origin).href;
    manifestUrl = new URL("agent-manifest.json", folderUrl).href;
  }

  return {
    origin: parsed.origin,
    hostname: parsed.hostname,
    folderUrl,
    manifestUrl,
  };
}

/**
 * Generates ready-to-copy `agent-manifest.json` (`allowed_peers`) and `<network>.hocon`
 * (`link_labels` + `tools`) snippets so any other Open Agentic Web site can link to this site.
 *
 * @param {object} manifestOrSummary - Raw `agent-manifest.json` OR output of `parseManifestSummary`.
 * @param {string|object} [options={}] - Site base URL string OR `{ baseUrl, siteUrl, origin, networkName, label }`.
 * @returns {object} Structured peer-linking metadata and copyable JSON/HOCON snippets.
 */
export function buildPeerLinkSnippet(manifestOrSummary, options = {}) {
  const summary =
    isPlainObject(manifestOrSummary) && manifestOrSummary._kind === "manifestSummary"
      ? manifestOrSummary
      : parseManifestSummary(manifestOrSummary);

  const opts =
    typeof options === "string" || options instanceof URL
      ? { baseUrl: String(options) }
      : isPlainObject(options)
        ? options
        : {};

  const networkName =
    (typeof opts.networkName === "string" && opts.networkName.trim()) ||
    summary.networkName ||
    "site_network";
  const label =
    (typeof opts.label === "string" && opts.label.trim()) ||
    (summary.brand && summary.brand !== "Unnamed Agentic Site" ? summary.brand : networkName);

  const rawBase = opts.baseUrl || opts.siteUrl || opts.origin || "";
  let origin;
  let networkUrl;

  if (rawBase && typeof rawBase === "string" && rawBase.endsWith(`/${networkName}`)) {
    const parsedDirect = parseExternalNetworkUrl(rawBase);
    origin = parsedDirect.origin || "https://your-site.example";
    networkUrl = parsedDirect.url;
  } else {
    const resolved = resolveSiteBaseUrls(rawBase);
    origin = resolved.origin;
    networkUrl = new URL(networkName, resolved.folderUrl).href;
  }

  const parsedTarget = parseExternalNetworkUrl(networkUrl, origin);
  const toolName = parsedTarget.toolName;
  const isZh = resolveBeaconLang(opts.lang, "") === "zh-CN";

  const manifestPatch = {
    allowed_peers: [origin],
    peer_policy: {
      mode: "closed",
      deny_origins: [],
      note: isZh
        ? `仅在访客明确授权同意后调用 ${label} (${origin})。`
        : `Calls ${label} (${origin}) only after visitor consent.`,
    },
  };

  const manifestSnippet = JSON.stringify(manifestPatch, null, 2);

  const hoconSnippet = isZh
    ? [
        `# 1. 在调用方 <network>.hocon 顶层声明同意卡显示名称：`,
        `"link_labels": {`,
        `    ${JSON.stringify(networkUrl)}: ${JSON.stringify(label)}`,
        `},`,
        ``,
        `# 2. 将远程网络加入调用方智能体的 "tools" 列表：`,
        `"tools": [`,
        `    ${JSON.stringify(networkUrl)}`,
        `]`,
        ``,
        `# 3. 调用方智能体指令中可见的工具标识符：${toolName}`,
      ].join("\n")
    : [
        `# 1. Top-level consent-card label in your <network>.hocon:`,
        `"link_labels": {`,
        `    ${JSON.stringify(networkUrl)}: ${JSON.stringify(label)}`,
        `},`,
        ``,
        `# 2. Add to your calling agent's "tools" list:`,
        `"tools": [`,
        `    ${JSON.stringify(networkUrl)}`,
        `]`,
        ``,
        `# 3. Tool identifier visible to your calling agent's instructions: ${toolName}`,
      ].join("\n");

  const combinedSnippet = isZh
    ? [
        `// === 添加到调用方 agent-manifest.json ===`,
        manifestSnippet,
        ``,
        `# === 添加到调用方 <network>.hocon ===`,
        hoconSnippet,
      ].join("\n")
    : [
        `// === Add to caller's agent-manifest.json ===`,
        manifestSnippet,
        ``,
        `# === Add to caller's <network>.hocon ===`,
        hoconSnippet,
      ].join("\n");

  return {
    origin,
    networkName,
    networkUrl,
    label,
    toolName,
    manifestPatch,
    manifestSnippet,
    hoconSnippet,
    combinedSnippet,
  };
}

/**
 * Probes the site's public Agentic Web discovery artifacts (`agent-manifest.json`,
 * `<network>.network.json`, `links.json`, `agent-mcp.json`, `.well-known/<protocol>.json`,
 * `.well-known/<protocol>-agent.json`, and optional `.well-known/agent-card.json`)
 * and verifies HTTP status codes and `Access-Control-Allow-Origin` headers.
 *
 * @param {string|URL|object} [manifestUrlOrOptions="./agent-manifest.json"] - Manifest/base URL or options object.
 * @param {object|Function} [options={}] - `{ fetch, fetchImpl, manifest, callerOrigin, pageOrigin }` or custom fetch fn.
 * @returns {Promise<object>} Structured HTTP & CORS audit report.
 */
export async function probeArtifactHeaders(manifestUrlOrOptions = DEFAULT_MANIFEST_ATTR, options = {}) {
  let targetInput = manifestUrlOrOptions;
  let opts = options;

  if (isPlainObject(manifestUrlOrOptions)) {
    opts = manifestUrlOrOptions;
    targetInput = opts.manifestUrl || opts.baseUrl || DEFAULT_MANIFEST_ATTR;
  } else if (typeof options === "function") {
    opts = { fetch: options };
  } else if (!isPlainObject(options)) {
    opts = {};
  }

  const fetchFn = opts.fetch || opts.fetchImpl || globalThis.fetch;
  if (typeof fetchFn !== "function") {
    throw new Error("probeArtifactHeaders requires globalThis.fetch or options.fetch.");
  }

  const { origin, hostname, folderUrl, manifestUrl } = resolveSiteBaseUrls(targetInput);
  const pageOrigin =
    typeof opts.pageOrigin === "string"
      ? opts.pageOrigin
      : typeof location !== "undefined" && location?.origin
        ? location.origin
        : null;

  const isSameOrigin = Boolean(pageOrigin && pageOrigin === origin);
  const isLoopback = LOOPBACK_HOSTS.has(String(hostname || "").toLowerCase());

  const requestInit = {
    method: "GET",
    cache: "no-store",
  };
  if (typeof opts.callerOrigin === "string" && opts.callerOrigin.trim()) {
    requestInit.headers = { Origin: opts.callerOrigin.trim() };
  }

  const readHeader = (headers, name) => {
    if (!headers) return null;
    if (typeof headers.get === "function") {
      return headers.get(name) ?? headers.get(name.toLowerCase()) ?? null;
    }
    if (isPlainObject(headers)) {
      const lower = name.toLowerCase();
      for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === lower) return v != null ? String(v) : null;
      }
    }
    return null;
  };

  const isCorsCompliantHeader = (acaoValue) => {
    if (typeof acaoValue !== "string") return false;
    const trimmed = acaoValue.trim();
    if (!trimmed) return false;
    if (trimmed === "*") return true;
    if (opts.callerOrigin && trimmed === opts.callerOrigin.trim()) return true;
    return false;
  };

  const probeSingle = async (descriptor, parseBodyJson = false) => {
    const url = new URL(descriptor.relPath, folderUrl).href;
    try {
      const res = await fetchFn(url, requestInit);
      const status = typeof res.status === "number" ? res.status : 0;
      const httpOk = Boolean(res.ok ?? (status >= 200 && status < 300));
      const rawCors = readHeader(res.headers, "access-control-allow-origin");
      const corsHeader = rawCors !== null ? String(rawCors).trim() : null;
      const corsPresent = Boolean(corsHeader);
      const corsWildcard = corsHeader === "*";
      const corsCompliant = httpOk && isCorsCompliantHeader(corsHeader);

      let parsedJson = null;
      if (parseBodyJson && httpOk && typeof res.json === "function") {
        try {
          parsedJson = await res.json();
        } catch {
          parsedJson = null;
        }
      } else if (parseBodyJson && httpOk && typeof res.text === "function") {
        try {
          parsedJson = JSON.parse(await res.text());
        } catch {
          parsedJson = null;
        }
      }

      let state;
      let detail;
      if (!httpOk) {
        if (descriptor.optional && status === 404) {
          state = "optional_absent";
          detail = `HTTP 404 · Optional discovery file not published`;
        } else {
          state = "http_error";
          detail = `HTTP ${status} · Required discovery file unavailable`;
        }
      } else if (corsCompliant) {
        state = "pass";
        detail = `HTTP ${status} · Access-Control-Allow-Origin: ${corsHeader}`;
      } else if (descriptor.optional) {
        state = "optional_missing_cors";
        detail = `HTTP ${status} · Present without Access-Control-Allow-Origin: *`;
      } else {
        state = "missing_cors";
        detail = corsPresent
          ? `HTTP ${status} · Restrictive CORS (${corsHeader}); expected "*"`
          : `HTTP ${status} · Missing Access-Control-Allow-Origin header`;
      }

      return {
        result: {
          name: descriptor.name,
          path: descriptor.relPath,
          url,
          required: !descriptor.optional,
          optional: Boolean(descriptor.optional),
          status,
          httpOk,
          corsHeader,
          corsPresent,
          corsWildcard,
          corsOk: corsCompliant,
          corsCompliant,
          state,
          detail,
        },
        parsedJson,
      };
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      return {
        result: {
          name: descriptor.name,
          path: descriptor.relPath,
          url,
          required: !descriptor.optional,
          optional: Boolean(descriptor.optional),
          status: 0,
          httpOk: false,
          corsHeader: null,
          corsPresent: false,
          corsWildcard: false,
          corsOk: false,
          corsCompliant: false,
          state: descriptor.optional ? "optional_absent" : "network_error",
          detail: `Fetch failed: ${msg}`,
        },
        parsedJson: null,
      };
    }
  };

  // Step 1: Probe `agent-manifest.json` first so we can discover `<network>.network.json` and protocol prefix
  const manifestDescriptor = {
    name: "agent-manifest.json",
    relPath: "agent-manifest.json",
    optional: false,
  };
  const firstProbe = await probeSingle(manifestDescriptor, !isPlainObject(opts.manifest));
  const discoveredManifest = isPlainObject(opts.manifest) ? opts.manifest : firstProbe.parsedJson;

  const networkFiles = [];
  if (isPlainObject(discoveredManifest) && Array.isArray(discoveredManifest.networks)) {
    for (const entry of discoveredManifest.networks) {
      if (entry && typeof entry.hocon === "string" && entry.hocon.trim()) {
        const cleaned = entry.hocon.trim().replace(/^(\.\/|\/)+/, "");
        if (cleaned && !/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) {
          networkFiles.push(cleaned);
        }
      } else if (entry && typeof entry.name === "string" && entry.name.trim()) {
        networkFiles.push(`${entry.name.trim()}.network.json`);
      }
    }
  }
  if (networkFiles.length === 0 && typeof opts.networkPath === "string" && opts.networkPath.trim()) {
    networkFiles.push(opts.networkPath.trim().replace(/^(\.\/|\/)+/, ""));
  }

  const protocolPrefix = isPlainObject(discoveredManifest)
    ? extractProtocolPrefix(discoveredManifest?.linking?.protocol)
    : "nsdeploy";

  const remainingDescriptors = [
    ...networkFiles.map((nf) => ({
      name: nf,
      relPath: nf,
      optional: false,
    })),
    { name: "links.json", relPath: "links.json", optional: false },
    { name: "agent-mcp.json", relPath: "agent-mcp.json", optional: false },
    {
      name: `.well-known/${protocolPrefix}.json`,
      relPath: `.well-known/${protocolPrefix}.json`,
      optional: false,
    },
    {
      name: `.well-known/${protocolPrefix}-agent.json`,
      relPath: `.well-known/${protocolPrefix}-agent.json`,
      optional: false,
    },
    {
      name: ".well-known/agent-card.json",
      relPath: ".well-known/agent-card.json",
      optional: true,
    },
  ];

  const remainingProbes = await Promise.all(
    remainingDescriptors.map((desc) => probeSingle(desc, false))
  );

  const artifacts = [firstProbe.result, ...remainingProbes.map((p) => p.result)];
  const requiredArtifacts = artifacts.filter((a) => a.required);
  const optionalArtifacts = artifacts.filter((a) => a.optional);

  const passedRequiredCount = requiredArtifacts.filter((a) => a.httpOk && a.corsCompliant).length;
  const missingCorsCount = requiredArtifacts.filter((a) => a.httpOk && !a.corsCompliant).length;
  const failedHttpCount = requiredArtifacts.filter((a) => !a.httpOk).length;
  const optionalPresentCount = optionalArtifacts.filter((a) => a.httpOk).length;

  const allHttpOk = failedHttpCount === 0 && requiredArtifacts.length > 0;
  const allCorsCompliant = missingCorsCount === 0 && allHttpOk;

  let originNote;
  if (isSameOrigin && isLoopback) {
    originNote =
      "Same-origin loopback probe: same-origin responses expose raw HTTP headers directly, allowing this audit to verify Access-Control-Allow-Origin: * before cross-origin peers (e.g. localhost vs 127.0.0.1) connect.";
  } else if (isSameOrigin) {
    originNote =
      "Same-origin probe: browsers allow same-origin reads even without CORS, so this audit explicitly inspects the Access-Control-Allow-Origin response header required by remote peer sites.";
  } else if (isLoopback) {
    originNote =
      "Cross-origin loopback probe: distinct loopback hostnames/ports (127.0.0.1 vs localhost) enforce full browser CORS rules.";
  } else {
    originNote =
      "Cross-origin probe: both HTTP 200 and Access-Control-Allow-Origin: * are required for browser-resident peer agents to fetch these artifacts.";
  }

  return {
    ok: allCorsCompliant,
    allHttpOk,
    allCorsCompliant,
    origin,
    manifestUrl,
    isSameOrigin,
    isLoopback,
    originNote,
    checkedAt: new Date().toISOString(),
    summary: {
      total: artifacts.length,
      required: requiredArtifacts.length,
      passed: passedRequiredCount,
      missingCors: missingCorsCount,
      failedHttp: failedHttpCount,
      optionalPresent: optionalPresentCount,
    },
    artifacts,
  };
}

// ============================================================================
// Shadow DOM Styles & Trusted-Types-Safe Element Builder (Browser Only)
// ============================================================================

const BEACON_STYLES = `
:host {
  display: inline-block;
  vertical-align: middle;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 13px;
  line-height: 1.45;
  color: #0f172a;
  box-sizing: border-box;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.beacon-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  background: #ffffff;
  color: #0f172a;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  transition: background-color 120ms ease, border-color 120ms ease;
  text-align: left;
  white-space: nowrap;
}

.beacon-trigger:hover {
  background: #f8fafc;
  border-color: #94a3b8;
}

.beacon-trigger:focus-visible {
  outline: 2px solid #0f172a;
  outline-offset: 2px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
  background: #64748b;
}

.status-dot.ready {
  background: #059669;
}

.status-dot.warning {
  background: #d97706;
}

.status-dot.error {
  background: #dc2626;
}

.trigger-label {
  color: #0f172a;
}

.trigger-sep {
  color: #cbd5e1;
  font-weight: 400;
}

.trigger-state {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid #cbd5e1;
  background: #f1f5f9;
  color: #334155;
}

.trigger-state.ready {
  background: #ecfdf5;
  border-color: #a7f3d0;
  color: #065f46;
}

.trigger-state.warning {
  background: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

.trigger-state.error {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}

.trigger-meta {
  color: #475569;
  font-weight: 500;
  font-size: 11.5px;
}

.drawer {
  position: fixed;
  top: 0;
  right: 0;
  width: min(540px, 96vw);
  height: 100vh;
  background: #f8fafc;
  color: #0f172a;
  border-left: 1px solid #cbd5e1;
  box-shadow: -8px 0 28px rgba(15, 23, 42, 0.14);
  z-index: 2147483000;
  display: flex;
  flex-direction: column;
  transform: translateX(100%);
  visibility: hidden;
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), visibility 180ms;
}

.drawer.open {
  transform: translateX(0);
  visibility: visible;
}

.drawer-header {
  padding: 16px 20px 12px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.drawer-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.drawer-eyebrow {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #475569;
  margin: 0 0 3px;
}

.drawer-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.25;
}

.drawer-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: #475569;
}

.drawer-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.lang-btn {
  appearance: none;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 5px;
  padding: 5px 9px;
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  white-space: nowrap;
}

.lang-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.lang-btn:focus-visible {
  outline: 2px solid #0f172a;
  outline-offset: 2px;
}

.close-btn {
  appearance: none;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 5px;
  padding: 5px 10px;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.close-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.close-btn:focus-visible {
  outline: 2px solid #0f172a;
  outline-offset: 2px;
}

.section-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
}

.nav-chip {
  appearance: none;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 4px;
  padding: 3px 8px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.nav-chip:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.nav-chip:focus-visible {
  outline: 2px solid #0f172a;
  outline-offset: 1px;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 14px 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e2e8f0;
}

.panel-title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: 0.01em;
}

.panel-num {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  color: #64748b;
  margin-right: 6px;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 4px;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 600;
  border: 1px solid #cbd5e1;
  background: #f1f5f9;
  color: #334155;
}

.badge.emerald {
  background: #ecfdf5;
  border-color: #a7f3d0;
  color: #065f46;
}

.badge.amber {
  background: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

.badge.crimson {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}

.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
  margin-bottom: 12px;
}

.kv-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 5px;
  padding: 7px 9px;
}

.kv-label {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
  margin-bottom: 2px;
}

.kv-val {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #0f172a;
  overflow-wrap: anywhere;
}

.subhead {
  margin: 10px 0 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #475569;
}

.item-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.item-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 9px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 5px;
  font-size: 12px;
}

.mono {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
}

.muted {
  color: #475569;
  font-size: 11.5px;
}

.note-box {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 5px;
  background: #f8fafc;
  border-left: 3px solid #64748b;
  color: #334155;
  font-size: 11.5px;
}

.note-box.amber {
  background: #fffbeb;
  border-left-color: #d97706;
  color: #78350f;
}

.note-box.crimson {
  background: #fef2f2;
  border-left-color: #dc2626;
  color: #7f1d1d;
}

.note-box.emerald {
  background: #ecfdf5;
  border-left-color: #059669;
  color: #064e3b;
}

.gate-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}

.gate-card {
  padding: 8px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 5px;
  background: #f8fafc;
  font-size: 11.5px;
  color: #334155;
}

.gate-card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 3px;
}

.action-btn {
  appearance: none;
  background: #0f172a;
  color: #ffffff;
  border: 1px solid #0f172a;
  border-radius: 5px;
  padding: 5px 10px;
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.action-btn:hover {
  background: #1e293b;
}

.action-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.action-btn.secondary {
  background: #ffffff;
  color: #0f172a;
  border-color: #cbd5e1;
}

.action-btn.secondary:hover {
  background: #f1f5f9;
}

.audit-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
  font-size: 11.5px;
}

.audit-table th,
.audit-table td {
  text-align: left;
  padding: 6px 7px;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: top;
}

.audit-table th {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
  background: #f8fafc;
}

.code-wrap {
  margin-top: 6px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  overflow: hidden;
  background: #0f172a;
  color: #f8fafc;
}

.code-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 9px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
  font-size: 11px;
  color: #cbd5e1;
}

.copy-btn {
  appearance: none;
  background: #334155;
  color: #f8fafc;
  border: 1px solid #475569;
  border-radius: 4px;
  padding: 2px 8px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.copy-btn:hover {
  background: #475569;
}

.code-pre {
  margin: 0;
  padding: 10px;
  overflow-x: auto;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.45;
  color: #e2e8f0;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.drawer-footer {
  padding: 10px 20px;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  font-size: 11px;
  color: #64748b;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}
`;

function createEl(doc, tag, attrs = null, ...children) {
  const node = doc.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "className") {
        node.className = String(value);
      } else if (key.startsWith("on") && typeof value === "function") {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) {
        node.setAttribute(key, "");
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }
  const appendItem = (item) => {
    if (item === null || item === undefined || item === false) return;
    if (Array.isArray(item)) {
      for (const nested of item) appendItem(nested);
    } else if (typeof item === "string" || typeof item === "number") {
      node.appendChild(doc.createTextNode(String(item)));
    } else {
      node.appendChild(item);
    }
  };
  for (const child of children) appendItem(child);
  return node;
}

const BEACON_I18N = {
  en: {
    defaultLabel: DEFAULT_LABEL_ATTR,
    defaultEyebrow: DEFAULT_LABEL_ATTR,
    eyebrowSuffix: "",
    unnamedSite: "Unnamed Agentic Site",
    inspecting: "Inspecting…",
    manifestError: "Manifest Error",
    stateReady: "Ready",
    stateWarning: "Advisory",
    stateError: "Needs Fixes",
    formatMeta: (agentCount, peerCount) =>
      `${agentCount} agent${agentCount === 1 ? "" : "s"} · ${peerCount} peer${peerCount === 1 ? "" : "s"}`,
    footerLeft: "Zero telemetry · Reads public same-site artifacts only",
    footerRight: "Worldwide Agentic Web · MVP 0.3",
    fallbackBrandTitle: "Agentic Web Site Inspector",
    fallbackSubtitle:
      "Live inspection of agent topology, safety gates, CORS headers, and peer linking.",
    langToggleLabel: "EN / 中文",
    langToggleAria: "Switch inspector language to Simplified Chinese (切换为中文)",
    closeBtn: "Close · Esc",
    closeAria: "Close Agentic Web Inspector",
    navAria: "Inspector sections",
    navTopology: "1. Network Topology",
    navSafety: "2. Safety Gates",
    navCors: "3. CORS Self-Test",
    navLink: "4. Link & Privacy",
    loadingBody: "Loading agent-manifest.json and network graph…",
    formatLoadFailed: (err) => `Manifest load failed: ${err}`,
    secTopologyTitle: "Network Topology",
    formatMultiAgent: (count) => `Multi-Agent (${count})`,
    singleAgent: "Single-Agent",
    manifestOnly: "Manifest Only",
    kvBrand: "Brand",
    kvNetworkName: "Network Name",
    kvFrontAgent: "Front Agent (front_man)",
    kvMissing: "missing",
    kvDefaultModel: "Default Model",
    kvVisitorSelected: "visitor-selected",
    kvDefaultRouter: "Default LLM Router",
    kvByokVisitorRouter: "BYOK / visitor router",
    kvStepLimitCruse: "Step Limit & CRUSE",
    formatStepCruse: (maxSteps, cruseEnabled, cruseVersion) =>
      `max_steps: ${maxSteps} · CRUSE: ${cruseEnabled ? `v${cruseVersion || 1} enabled` : "off"}`,
    subheadSpecialists: "Internal Specialist Agents",
    formatSpecialistSteps: (steps) => `max_steps ${steps}`,
    noSpecialists:
      "None — the front agent handles local reasoning without specialist sub-agents.",
    subheadPartners: "Remote Partner Networks",
    formatPartnerMeta: (toolName, calledBy) =>
      `Tool: ${toolName} · Called by: ${calledBy.join(", ")}`,
    loopbackPeer: "Loopback Peer",
    httpsPeer: "HTTPS Peer",
    noPartners: "No outbound remote partner networks declared in this network.",
    secSafetyTitle: "Capabilities & Safety Gates",
    bridgeUnverifiedBadge: "Bridge Unverified",
    bridgeUnverifiedDesc:
      "No cross-origin action bridge manifest detected at ./bridge/agent-manifest.json.",
    bridgeSharedBadge: "Bridge Active · Shared Actions",
    formatBridgeSharedDesc: (status, mod) =>
      `Verified ./bridge/agent-manifest.json (HTTP ${status || 200}) loading ${mod} for permitted callerOrigins.`,
    bridgeZeroBadge: "Bridge Active · Zero Shared Actions",
    formatBridgeZeroDesc: (status) =>
      `Verified ./bridge/agent-manifest.json (HTTP ${status || 200}); answers remote peers from agent instructions without exposing page code.`,
    bridgeDeclaredBadge: "Bridge Declared",
    formatBridgeDeclaredDesc: (bridgePath, status) =>
      `Manifest declares ${bridgePath}, but ./bridge/agent-manifest.json was not reachable (${status || "offline"}).`,
    noBridgeBadge: "No Bridge",
    formatDeclaredTools: (count) => `Declared Agent Tools (${count})`,
    noAgentTools: "No website_* actions listed in actions.agentTools.",
    subheadSafetyGates: "Action Confirmation & Isolation Semantics",
    gateReadTitle: "Side-Effect-Free Inspection",
    gateReadDesc:
      "Runs immediately on the local page or in a hidden cross-origin bridge iframe when callerOrigins permits the visitor's origin.",
    gateWriteTitle: "Reversible State Mutation",
    gateWriteDesc:
      "Executed only on explicit visitor request. Cross-origin bridge writes open a dedicated partner window so personal inputs never transit the calling agent.",
    gateIrreversibleTitle: "Mandatory Human Confirmation Gate",
    gateIrreversibleDesc:
      "Permanent commitments (submissions, filings, bookings, attestations) require explicit browser dialog or first-party window confirmation before execution.",
    secCorsTitle: "CORS & Discovery Self-Test",
    formatCorsSummary: (passed, required) => `${passed}/${required} Required Ready`,
    corsPending: "Pending",
    corsBtnProbing: "Auditing Discovery Artifacts…",
    corsBtnIdle: "Run Live Origin & CORS Audit",
    formatCorsCheckedAt: (utcTime) => `Checked ${utcTime} UTC`,
    thArtifact: "Artifact",
    thHttp: "HTTP",
    thAcao: "ACAO Header",
    thResult: "Result",
    optionalSuffix: " (optional)",
    corsStatePass: "CORS OK",
    corsStateOptAbsent: "Optional (404)",
    corsStateOptNoCors: "Optional (No CORS)",
    corsStateMissingCors: "Missing CORS",
    corsStateHttpErr: "HTTP Error",
    secLinkTitle: "Link With This Site & Privacy Boundary",
    formatPolicyBadge: (mode) => `peer_policy: ${mode}`,
    linkIntroPrefix: "Other Open Agentic Web sites can delegate to ",
    linkIntroMid: " (model tool ",
    linkIntroSuffix: ") by adding these snippets:",
    codeBarManifest: "agent-manifest.json (caller)",
    codeBarHocon: "<caller_network>.hocon",
    copyJson: "Copy JSON",
    copyHocon: "Copy HOCON",
    copied: "Copied",
    subheadPrivacy: "Privacy & sly_data Trust Boundary",
    kvPeerPolicyMode: "peer_policy.mode",
    formatPeerPolicyVal: (mode) => mode,
    kvSlyBoundary: "sly_data Boundary",
    valSlyBoundary: "Deny-by-default · Redacted across origins",
    kvAllowedPeers: "Allowed Outbound Peers",
    valNoAllowedPeers: "None (local only)",
    kvDeniedOrigins: "Denied Origins",
    valNoDeniedOrigins: "None",
    heldFieldsHeading: "Private Host sly_data Fields Held Locally (Never Sent to Peers):",
    formatLocalOnlyField: (field) => `${field} (local-only)`,
    defaultSlyNote:
      "sly_data private state is isolated to the host page by default; cross-origin partner calls receive only the plain-text request approved on the visitor consent card.",
  },
  "zh-CN": {
    defaultLabel: DEFAULT_LABEL_ATTR_ZH,
    defaultEyebrow: "智能体网络实时检查器 · MVP 0.3",
    eyebrowSuffix: " · 智能体网络检查器",
    unnamedSite: "未命名智能体站点",
    inspecting: "正在检查…",
    manifestError: "需检查",
    stateReady: "就绪",
    stateWarning: "需检查",
    stateError: "需检查",
    formatMeta: (agentCount, peerCount) => `${agentCount} 智能体 · ${peerCount} 伙伴站`,
    footerLeft: "零遥测追踪 · 仅读取本站公开静态发现文件",
    footerRight: "开放智能体网络 · MVP 0.3",
    fallbackBrandTitle: "智能体网络站点检查器",
    fallbackSubtitle:
      "实时核验本站在开放智能体网络（MVP 0.3）中的拓扑结构、安全门禁、跨域响应头与隐私边界。",
    langToggleLabel: "EN / 中文",
    langToggleAria: "切换检查器语言为英文 (Switch to English)",
    closeBtn: "关闭 · Esc",
    closeAria: "关闭智能体网络检查器",
    navAria: "检查器分区导航",
    navTopology: "1. 网络拓扑",
    navSafety: "2. 安全门禁",
    navCors: "3. 跨域自检",
    navLink: "4. 互联与隐私",
    loadingBody: "正在加载 agent-manifest.json 与智能体网络拓扑图…",
    formatLoadFailed: (err) => `清单加载失败：${err}`,
    secTopologyTitle: "网络拓扑",
    formatMultiAgent: (count) => `多智能体 (${count})`,
    singleAgent: "单智能体",
    manifestOnly: "仅清单声明",
    kvBrand: "站点品牌",
    kvNetworkName: "网络标识",
    kvFrontAgent: "入口智能体",
    kvMissing: "缺失",
    kvDefaultModel: "默认模型",
    kvVisitorSelected: "由访客自选",
    kvDefaultRouter: "默认推理路由",
    kvByokVisitorRouter: "BYOK / 访客自带路由",
    kvStepLimitCruse: "步数上限与 CRUSE",
    formatStepCruse: (maxSteps, cruseEnabled, cruseVersion) =>
      `max_steps: ${maxSteps} · CRUSE: ${cruseEnabled ? `v${cruseVersion || 1} 已启用` : "未启用"}`,
    subheadSpecialists: "内部专家智能体",
    formatSpecialistSteps: (steps) => `最大步数 ${steps}`,
    noSpecialists: "无 — 由入口智能体直接完成本地推理，未拆分内部专家子智能体。",
    subheadPartners: "远程协作伙伴站网络",
    formatPartnerMeta: (toolName, calledBy) =>
      `工具名：${toolName} · 调用方：${calledBy.join(", ")}`,
    loopbackPeer: "本地回环伙伴站",
    httpsPeer: "HTTPS 伙伴站",
    noPartners: "当前网络未声明任何出站远程伙伴站。",
    secSafetyTitle: "站点能力与安全门禁",
    bridgeUnverifiedBadge: "桥接未验证",
    bridgeUnverifiedDesc: "未在 ./bridge/agent-manifest.json 检测到跨域动作桥接清单。",
    bridgeSharedBadge: "桥接已就绪 · 共享页面动作",
    formatBridgeSharedDesc: (status, mod) =>
      `已验证 ./bridge/agent-manifest.json（HTTP ${status || 200}），向受许可的 callerOrigins 按需加载 ${mod}。`,
    bridgeZeroBadge: "桥接已就绪 · 零共享动作",
    formatBridgeZeroDesc: (status) =>
      `已验证 ./bridge/agent-manifest.json（HTTP ${status || 200}）；仅凭智能体指令响应远程伙伴站，不暴露任何页面代码。`,
    bridgeDeclaredBadge: "已声明桥接",
    formatBridgeDeclaredDesc: (bridgePath, status) =>
      `清单已声明 ${bridgePath}，但 ./bridge/agent-manifest.json 暂不可达（${status || "离线"}）。`,
    noBridgeBadge: "未配置桥接",
    formatDeclaredTools: (count) => `已声明页面工具 (${count})`,
    noAgentTools: "actions.agentTools 中未声明任何 website_* 页面工具。",
    subheadSafetyGates: "动作确认分级与跨域隔离语义",
    gateReadTitle: "只读无副作用检查",
    gateReadDesc:
      "在本地页面直接执行；当 callerOrigins 允许访客所在源站时，可在隐藏的跨源隔离桥接 iframe 中安全执行。",
    gateWriteTitle: "可逆页面状态变更",
    gateWriteDesc:
      "仅在访客明确请求时执行。跨源桥接写入会打开伙伴站专属第一方窗口，确保个人输入绝不经过调用方智能体中转。",
    gateIrreversibleTitle: "强制人工确认安全门禁",
    gateIrreversibleDesc:
      "永久性承诺操作（如稿件提交、存证签发、备案登记等）在执行前必须通过浏览器原生确认框或第一方窗口获得人工明确授权。",
    secCorsTitle: "跨域与发现文件自检",
    formatCorsSummary: (passed, required) => `${passed}/${required} 必选文件就绪`,
    corsPending: "待检测",
    corsBtnProbing: "正在实时检测发现文件…",
    corsBtnIdle: "运行跨域与发现文件实时自检",
    formatCorsCheckedAt: (utcTime) => `检测时间 ${utcTime} UTC`,
    thArtifact: "发现文件",
    thHttp: "HTTP",
    thAcao: "ACAO 响应头",
    thResult: "检测结果",
    optionalSuffix: "（可选）",
    corsStatePass: "CORS 合规",
    corsStateOptAbsent: "可选（未发布）",
    corsStateOptNoCors: "可选（缺 CORS）",
    corsStateMissingCors: "缺少 CORS 头",
    corsStateHttpErr: "HTTP 错误",
    secLinkTitle: "与本站互联及隐私边界",
    formatPolicyBadge: (mode) => `peer_policy: ${mode}`,
    linkIntroPrefix: "其他开放智能体网络站点可通过添加以下配置片段，安全委派调用 ",
    linkIntroMid: "（模型工具名：",
    linkIntroSuffix: "）：",
    codeBarManifest: "agent-manifest.json（调用方配置）",
    codeBarHocon: "<caller_network>.hocon（调用方网络）",
    copyJson: "复制 JSON",
    copyHocon: "复制 HOCON",
    copied: "已复制",
    subheadPrivacy: "隐私保护与 sly_data 信任边界",
    kvPeerPolicyMode: "peer_policy 策略模式",
    formatPeerPolicyVal: (mode) =>
      mode === "closed"
        ? "closed（白名单封闭模式）"
        : mode === "open"
          ? "open（开放模式）"
          : mode,
    kvSlyBoundary: "sly_data 隐私边界",
    valSlyBoundary: "默认拒绝共享 · 跨源自动剥离脱敏",
    kvAllowedPeers: "允许出站的伙伴源站",
    valNoAllowedPeers: "无（仅限本地运行）",
    kvDeniedOrigins: "显式拒绝源站",
    valNoDeniedOrigins: "无",
    heldFieldsHeading: "宿主页面本地私密 sly_data 字段（绝不发送至远程伙伴站）：",
    formatLocalOnlyField: (field) => `${field}（仅限本地）`,
    defaultSlyNote:
      "sly_data 私有状态默认严格隔离在宿主页面内；跨源调用远程伙伴站时，仅发送经访客同意卡确认的纯文本请求。",
  },
};

function localizeReadinessMessage(msg, lang) {
  if (lang !== "zh-CN" || typeof msg !== "string") return msg;
  if (msg === "Manifest networks[0].name is missing.") {
    return "清单缺少 networks[0].name 网络名称声明。";
  }
  if (msg === "Manifest networks[0].hocon path is missing.") {
    return "清单缺少 networks[0].hocon 网络配置文件路径。";
  }
  if (msg === "Manifest networks[0].front_man is missing.") {
    return "清单缺少 networks[0].front_man 入口智能体声明。";
  }
  if (msg === "Network configuration defines 0 agents in tools[].") {
    return "网络配置 tools[] 中定义了 0 个智能体。";
  }
  if (msg === 'Manifest peer_policy.mode is "open"; prefer "closed" with explicit allowed_peers origins.') {
    return '清单 peer_policy.mode 当前为 "open"（完全开放）；建议设为 "closed" 并配合显式 allowed_peers 白名单。';
  }
  if (msg === 'An agent allow.to_downstream.sly_data block contains wildcard "*"; prefer explicit field names.') {
    return '存在智能体在 allow.to_downstream.sly_data 中使用了通配符 "*"；请改为显式字段名以保护隐私边界。';
  }
  if (msg.startsWith("Manifest actions.bridge is missing;")) {
    return '清单缺少 actions.bridge；请设置 "bridge": "./bridge/action-bridge.html"，避免跨源调用阻塞。';
  }
  let m;
  if ((m = msg.match(/^Manifest front_man "([^"]+)" was not found in network tools\.$/))) {
    return `清单声明的入口智能体 "${m[1]}" 未在网络 tools 列表中找到。`;
  }
  if ((m = msg.match(/^Manifest front_man "([^"]+)" differs from network front agent "([^"]+)"\.$/))) {
    return `清单声明的 front_man "${m[1]}" 与网络实际入口智能体 "${m[2]}" 不一致。`;
  }
  if ((m = msg.match(/^Manifest peer_policy\.mode is "([^"]+)";/))) {
    return `清单 peer_policy.mode 当前为 "${m[1]}"；建议显式声明 { "mode": "closed" }。`;
  }
  if ((m = msg.match(/^Manifest actions\.bridge is "([^"]+)";/))) {
    return `清单 actions.bridge 路径为 "${m[1]}"；MVP 0.3 标准路径为 "${EXPECTED_BRIDGE_PATH}"。`;
  }
  if ((m = msg.match(/^Partner tool "([^"]+)" is not a full http\(s\) network URL\.$/))) {
    return `伙伴站工具 "${m[1]}" 不是完整的 http(s) 网络 URL。`;
  }
  if ((m = msg.match(/^Partner URL "([^"]+)" uses insecure HTTP on non-loopback host\.$/))) {
    return `伙伴站 URL "${m[1]}" 在非本地回环主机上使用了不安全的 HTTP 协议。`;
  }
  if ((m = msg.match(/^Partner URL "([^"]+)" points to local loopback;/))) {
    return `伙伴站 URL "${m[1]}" 指向本地回环地址；公网部署前请切换为 HTTPS。`;
  }
  if ((m = msg.match(/^Partner "([^"]+)" origin "([^"]+)" is missing from manifest allowed_peers\.$/))) {
    return `伙伴站 "${m[1]}" 的源站 "${m[2]}" 未列入清单 allowed_peers 白名单。`;
  }
  if ((m = msg.match(/^Partner "([^"]+)" has no link_labels entry in network config\.$/))) {
    return `伙伴站 "${m[1]}" 未在网络配置 link_labels 中声明同意卡显示名称。`;
  }
  if ((m = msg.match(/^MCP tool "([^"]+)" origin "([^"]+)" is missing from manifest allowed_peers\.$/))) {
    return `MCP 工具 "${m[1]}" 的源站 "${m[2]}" 未列入清单 allowed_peers 白名单。`;
  }
  if ((m = msg.match(/^Manifest allowed_peers lists "([^"]+)", which no agent currently calls\.$/))) {
    return `清单 allowed_peers 列出了 "${m[1]}"，但当前没有任何智能体调用该源站。`;
  }
  return msg;
}

function localizeOriginNote(report, lang) {
  if (!report?.originNote) return "";
  if (lang !== "zh-CN") return report.originNote;
  if (!report.origin && report.artifacts?.length === 0) {
    return `实时检测异常：${report.originNote}`;
  }
  if (report.isSameOrigin && report.isLoopback) {
    return "同源本地回环自检：同源响应可直接读取原始 HTTP 头，便于在跨源伙伴站（如 localhost 与 127.0.0.1）连接前预先核验 Access-Control-Allow-Origin: *。";
  }
  if (report.isSameOrigin) {
    return "同源实时自检：浏览器默认允许同源读取，因此本自检会显式校验远程伙伴站跨域拉取所必需的 Access-Control-Allow-Origin 响应头。";
  }
  if (report.isLoopback) {
    return "跨源本地回环自检：不同的回环主机名或端口（如 127.0.0.1 与 localhost）会强制执行完整的浏览器 CORS 跨域校验规则。";
  }
  return "跨源实时自检：浏览器端伙伴智能体拉取发现文件时，必须同时满足 HTTP 200 与 Access-Control-Allow-Origin: *。";
}

const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};

export class AgentWebBeacon extends BaseElement {
  static get observedAttributes() {
    return ["manifest", "label", "sly-fields", "lang"];
  }

  constructor() {
    super();
    this._open = false;
    this._loading = false;
    this._probing = false;
    this._loadError = null;
    this._manifest = null;
    this._networkConfig = null;
    this._bridgeManifest = null;
    this._bridgeHttpStatus = null;
    this._summary = null;
    this._readiness = null;
    this._probeReport = null;
    this._copiedKey = null;
    this._langOverride = null;

    this._onKeyDown = (event) => {
      if (event.key === "Escape" && this._open) {
        event.stopPropagation();
        this.toggleDrawer(false, true);
      }
    };

    this._onLangChange = (event) => {
      const detailLang = event?.detail?.lang;
      const docLang =
        typeof document !== "undefined" ? document.documentElement?.lang || "" : "";
      const nextLang =
        typeof detailLang === "string" && detailLang.trim() !== ""
          ? resolveBeaconLang(detailLang, "")
          : resolveBeaconLang(null, docLang);
      if (this._langOverride !== nextLang || this.lang !== nextLang) {
        this._langOverride = nextLang;
        this.render();
      }
    };

    if (typeof this.attachShadow === "function") {
      this._root = this.attachShadow({ mode: "open" });
    }
  }

  get lang() {
    if (this._langOverride === "zh-CN" || this._langOverride === "en") {
      return this._langOverride;
    }
    const attrLang = typeof this.getAttribute === "function" ? this.getAttribute("lang") : null;
    const docLang =
      typeof document !== "undefined" ? document.documentElement?.lang || "" : "";
    return resolveBeaconLang(attrLang, docLang);
  }

  set lang(value) {
    const resolved = resolveBeaconLang(String(value ?? ""), "");
    if (typeof this.setAttribute === "function") {
      try {
        this.setAttribute("lang", resolved);
      } catch {
        // Ignore in stubbed non-DOM environments
      }
    }
    this._langOverride = resolved;
    if (this.isConnected) {
      this.render();
    }
  }

  get manifestAttr() {
    return this.getAttribute("manifest") || DEFAULT_MANIFEST_ATTR;
  }

  get labelAttr() {
    const explicit = this.getAttribute("label");
    if (explicit) return explicit;
    return this.lang === "zh-CN" ? DEFAULT_LABEL_ATTR_ZH : DEFAULT_LABEL_ATTR;
  }

  get slyFieldsList() {
    return parseSlyFieldsInput(this.getAttribute("sly-fields") || "");
  }

  connectedCallback() {
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("keydown", this._onKeyDown);
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("openscholar:langchange", this._onLangChange);
    }
    this.render();
    this.refreshSiteMetadata();
  }

  disconnectedCallback() {
    if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
      document.removeEventListener("keydown", this._onKeyDown);
    }
    if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
      window.removeEventListener("openscholar:langchange", this._onLangChange);
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "lang") {
      const prevLang = this.lang;
      this._langOverride = null;
      if (this.isConnected && (oldVal !== newVal || prevLang !== this.lang)) {
        this.render();
      }
      return;
    }
    if (oldVal === newVal || !this.isConnected) return;
    if (name === "manifest") {
      this._probeReport = null;
      this.refreshSiteMetadata();
    } else {
      if (this._manifest) {
        this._recomputeSummary();
      }
      this.render();
    }
  }

  toggleLanguage() {
    const nextLang = this.lang === "zh-CN" ? "en" : "zh-CN";
    if (typeof this.setAttribute === "function") {
      try {
        this.setAttribute("lang", nextLang);
      } catch {
        // Ignore in stubbed non-DOM environments
      }
    }
    this._langOverride = nextLang;
    this.render();

    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      const evt =
        typeof CustomEvent === "function"
          ? new CustomEvent("openscholar:langchange", { detail: { lang: nextLang } })
          : { type: "openscholar:langchange", detail: { lang: nextLang } };
      window.dispatchEvent(evt);
    }

    if (this._open) {
      const langBtn = this._root?.querySelector(".lang-btn");
      if (langBtn && typeof langBtn.focus === "function") {
        langBtn.focus();
      }
    }
    return nextLang;
  }

  _recomputeSummary() {
    this._summary = parseManifestSummary(this._manifest, this._networkConfig, {
      bridgeManifest: this._bridgeManifest,
      slyFields: this.slyFieldsList,
    });
    this._readiness = evaluateMvpReadiness(this._summary);
  }

  async refreshSiteMetadata() {
    if (typeof fetch !== "function") return;
    this._loading = true;
    this._loadError = null;
    this.render();

    try {
      const baseHref =
        typeof location !== "undefined" && location?.href
          ? location.href
          : "http://localhost/";
      const manifestUrl = new URL(this.manifestAttr, baseHref).href;
      const folderUrl = new URL(".", manifestUrl).href;

      const manifestRes = await fetch(manifestUrl, { cache: "no-store" });
      if (!manifestRes.ok) {
        throw new Error(`HTTP ${manifestRes.status} loading ${this.manifestAttr}`);
      }
      const manifestJson = await manifestRes.json();
      this._manifest = manifestJson;

      // Load primary <network>.network.json if declared
      this._networkConfig = null;
      const hoconRel = manifestJson?.networks?.[0]?.hocon;
      if (typeof hoconRel === "string" && hoconRel.trim()) {
        try {
          const networkUrl = new URL(hoconRel.trim(), folderUrl).href;
          const netRes = await fetch(networkUrl, { cache: "no-store" });
          if (netRes.ok) {
            this._networkConfig = await netRes.json();
          }
        } catch {
          this._networkConfig = null;
        }
      }

      // Probe ./bridge/agent-manifest.json if present
      this._bridgeManifest = null;
      this._bridgeHttpStatus = null;
      try {
        const bridgeManifestUrl = new URL("./bridge/agent-manifest.json", folderUrl).href;
        const bridgeRes = await fetch(bridgeManifestUrl, { cache: "no-store" });
        this._bridgeHttpStatus = bridgeRes.status;
        if (bridgeRes.ok) {
          this._bridgeManifest = await bridgeRes.json();
        }
      } catch {
        this._bridgeManifest = null;
      }

      this._recomputeSummary();
    } catch (err) {
      this._loadError = err && err.message ? err.message : String(err);
      this._manifest = null;
      this._summary = null;
      this._readiness = null;
    } finally {
      this._loading = false;
      this.render();
    }
  }

  async runLiveCorsAudit() {
    if (this._probing) return;
    this._probing = true;
    this.render();
    try {
      const baseHref =
        typeof location !== "undefined" && location?.href
          ? location.href
          : "http://localhost/";
      const manifestUrl = new URL(this.manifestAttr, baseHref).href;
      this._probeReport = await probeArtifactHeaders(manifestUrl, {
        manifest: this._manifest || undefined,
      });
    } catch (err) {
      this._probeReport = {
        ok: false,
        allHttpOk: false,
        allCorsCompliant: false,
        originNote: err && err.message ? err.message : String(err),
        summary: { total: 0, required: 0, passed: 0, missingCors: 0, failedHttp: 1, optionalPresent: 0 },
        artifacts: [],
      };
    } finally {
      this._probing = false;
      this.render();
    }
  }

  toggleDrawer(forceState, restoreFocus = false) {
    const next = typeof forceState === "boolean" ? forceState : !this._open;
    this._open = next;
    this.render();

    if (this._open) {
      if (!this._probeReport && !this._probing) {
        this.runLiveCorsAudit();
      }
      const closeBtn = this._root?.querySelector(".close-btn");
      if (closeBtn && typeof closeBtn.focus === "function") {
        closeBtn.focus();
      }
    } else if (restoreFocus) {
      const trigger = this._root?.querySelector(".beacon-trigger");
      if (trigger && typeof trigger.focus === "function") {
        trigger.focus();
      }
    }
  }

  async _copyText(key, text) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      this._copiedKey = key;
      this.render();
      setTimeout(() => {
        if (this._copiedKey === key) {
          this._copiedKey = null;
          this.render();
        }
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; code remains selectable.
    }
  }

  _scrollToSection(sectionId) {
    const target = this._root?.getElementById(sectionId);
    if (target && typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  render() {
    if (!this._root || typeof document === "undefined") return;
    const doc = document;
    const lang = this.lang;
    const t = BEACON_I18N[lang] || BEACON_I18N.en;

    let badgeTone = "";
    let stateLabel = t.inspecting;
    let metaSummary = "";

    if (this._loadError) {
      badgeTone = "error";
      stateLabel = t.manifestError;
    } else if (this._readiness) {
      badgeTone = this._readiness.status;
      stateLabel =
        this._readiness.status === "ready"
          ? t.stateReady
          : this._readiness.status === "warning"
            ? t.stateWarning
            : t.stateError;
      if (this._summary) {
        const agentCount = this._summary.agentCount || 1;
        const peerCount = this._summary.partnerUrls.length;
        metaSummary = t.formatMeta(agentCount, peerCount);
      }
    }

    const styleEl = createEl(doc, "style", null, BEACON_STYLES);

    const triggerBtn = createEl(
      doc,
      "button",
      {
        type: "button",
        className: "beacon-trigger",
        lang,
        "aria-expanded": this._open ? "true" : "false",
        "aria-controls": "beacon-inspector-drawer",
        onClick: () => this.toggleDrawer(),
      },
      createEl(doc, "span", { className: `status-dot ${badgeTone}`, "aria-hidden": "true" }),
      createEl(doc, "span", { className: "trigger-label" }, this.labelAttr),
      createEl(doc, "span", { className: "trigger-sep", "aria-hidden": "true" }, "|"),
      createEl(doc, "span", { className: `trigger-state ${badgeTone}` }, stateLabel),
      metaSummary ? createEl(doc, "span", { className: "trigger-meta" }, metaSummary) : null
    );

    const drawer = createEl(
      doc,
      "aside",
      {
        id: "beacon-inspector-drawer",
        className: `drawer${this._open ? " open" : ""}`,
        lang,
        role: "dialog",
        "aria-modal": "false",
        "aria-labelledby": "beacon-drawer-title",
        "aria-hidden": this._open ? "false" : "true",
      },
      this._renderDrawerHeader(doc, t, lang),
      this._renderDrawerBody(doc, t, lang),
      createEl(
        doc,
        "footer",
        { className: "drawer-footer" },
        createEl(doc, "span", null, t.footerLeft),
        createEl(doc, "span", { className: "mono" }, t.footerRight)
      )
    );

    this._root.replaceChildren(styleEl, triggerBtn, drawer);
  }

  _renderDrawerHeader(doc, t, lang) {
    const explicitLabel = this.getAttribute("label");
    const eyebrowText = explicitLabel
      ? lang === "zh-CN" && explicitLabel !== DEFAULT_LABEL_ATTR
        ? `${explicitLabel}${t.eyebrowSuffix}`
        : lang === "zh-CN"
          ? t.defaultEyebrow
          : explicitLabel
      : t.defaultEyebrow;

    const rawBrand = this._summary?.brand || "";
    const brandTitle =
      rawBrand === "Unnamed Agentic Site"
        ? t.unnamedSite
        : rawBrand || t.fallbackBrandTitle;

    const rawDesc = this._summary?.description || "";
    const subtitle =
      lang === "zh-CN"
        ? /[\u4e00-\u9fff]/.test(rawDesc)
          ? rawDesc
          : t.fallbackSubtitle
        : rawDesc || t.fallbackSubtitle;

    return createEl(
      doc,
      "header",
      { className: "drawer-header" },
      createEl(
        doc,
        "div",
        { className: "drawer-title-row" },
        createEl(
          doc,
          "div",
          null,
          createEl(doc, "p", { className: "drawer-eyebrow" }, eyebrowText),
          createEl(doc, "h2", { id: "beacon-drawer-title", className: "drawer-title" }, brandTitle),
          createEl(doc, "p", { className: "drawer-subtitle" }, subtitle)
        ),
        createEl(
          doc,
          "div",
          { className: "drawer-actions" },
          createEl(
            doc,
            "button",
            {
              type: "button",
              className: "lang-btn",
              "aria-label": t.langToggleAria,
              onClick: () => this.toggleLanguage(),
            },
            t.langToggleLabel
          ),
          createEl(
            doc,
            "button",
            {
              type: "button",
              className: "close-btn",
              "aria-label": t.closeAria,
              onClick: () => this.toggleDrawer(false, true),
            },
            t.closeBtn
          )
        )
      ),
      createEl(
        doc,
        "nav",
        { className: "section-nav", "aria-label": t.navAria },
        createEl(
          doc,
          "button",
          {
            type: "button",
            className: "nav-chip",
            onClick: () => this._scrollToSection("sec-topology"),
          },
          t.navTopology
        ),
        createEl(
          doc,
          "button",
          {
            type: "button",
            className: "nav-chip",
            onClick: () => this._scrollToSection("sec-safety"),
          },
          t.navSafety
        ),
        createEl(
          doc,
          "button",
          {
            type: "button",
            className: "nav-chip",
            onClick: () => this._scrollToSection("sec-cors"),
          },
          t.navCors
        ),
        createEl(
          doc,
          "button",
          {
            type: "button",
            className: "nav-chip",
            onClick: () => this._scrollToSection("sec-link"),
          },
          t.navLink
        )
      )
    );
  }

  _renderDrawerBody(doc, t, lang) {
    if (this._loading) {
      return createEl(
        doc,
        "div",
        { className: "drawer-body" },
        createEl(doc, "div", { className: "panel" }, t.loadingBody)
      );
    }

    if (this._loadError) {
      return createEl(
        doc,
        "div",
        { className: "drawer-body" },
        createEl(
          doc,
          "div",
          { className: "panel" },
          createEl(doc, "div", { className: "note-box crimson" }, t.formatLoadFailed(this._loadError)),
          this._renderCorsSection(doc, t, lang)
        )
      );
    }

    return createEl(
      doc,
      "div",
      { className: "drawer-body" },
      this._renderTopologySection(doc, t, lang),
      this._renderCapabilitiesSection(doc, t),
      this._renderCorsSection(doc, t, lang),
      this._renderLinkingAndPrivacySection(doc, t, lang)
    );
  }

  _renderTopologySection(doc, t, lang) {
    const s = this._summary;
    const r = this._readiness;
    if (!s || !r) return null;

    const topoTone =
      r.status === "ready" ? "emerald" : r.status === "warning" ? "amber" : "crimson";
    const topoLabel = s.isMultiAgent
      ? t.formatMultiAgent(s.agentCount)
      : s.agentCount === 1
        ? t.singleAgent
        : t.manifestOnly;

    const brandDisplay = s.brand === "Unnamed Agentic Site" ? t.unnamedSite : s.brand;

    return createEl(
      doc,
      "section",
      { id: "sec-topology", className: "panel" },
      createEl(
        doc,
        "div",
        { className: "panel-header" },
        createEl(
          doc,
          "h3",
          { className: "panel-title" },
          createEl(doc, "span", { className: "panel-num" }, "01"),
          t.secTopologyTitle
        ),
        createEl(doc, "span", { className: `badge ${topoTone}` }, topoLabel)
      ),
      createEl(
        doc,
        "div",
        { className: "kv-grid" },
        this._kvItem(doc, t.kvBrand, brandDisplay),
        this._kvItem(doc, t.kvNetworkName, s.networkName || "—"),
        this._kvItem(doc, t.kvFrontAgent, s.frontMan || t.kvMissing),
        this._kvItem(doc, t.kvDefaultModel, s.defaultModel || t.kvVisitorSelected),
        this._kvItem(doc, t.kvDefaultRouter, s.routerUrl || t.kvByokVisitorRouter),
        this._kvItem(
          doc,
          t.kvStepLimitCruse,
          t.formatStepCruse(s.maxSteps, s.cruseEnabled, s.cruseVersion)
        )
      ),
      createEl(doc, "h4", { className: "subhead" }, t.subheadSpecialists),
      s.internalSpecialists.length > 0
        ? createEl(
            doc,
            "ul",
            { className: "item-list" },
            s.agents
              .filter((a) => !a.isFrontMan)
              .map((spec) =>
                createEl(
                  doc,
                  "li",
                  { className: "item-row" },
                  createEl(
                    doc,
                    "div",
                    null,
                    createEl(doc, "div", { className: "mono" }, spec.name),
                    spec.description
                      ? createEl(doc, "div", { className: "muted" }, spec.description)
                      : null
                  ),
                  createEl(doc, "span", { className: "badge" }, t.formatSpecialistSteps(spec.maxSteps))
                )
              )
          )
        : createEl(doc, "div", { className: "muted" }, t.noSpecialists),
      createEl(doc, "h4", { className: "subhead" }, t.subheadPartners),
      s.partners.length > 0
        ? createEl(
            doc,
            "ul",
            { className: "item-list" },
            s.partners.map((p) =>
              createEl(
                doc,
                "li",
                { className: "item-row" },
                createEl(
                  doc,
                  "div",
                  null,
                  createEl(doc, "div", null, createEl(doc, "strong", null, p.label || p.toolName)),
                  createEl(doc, "div", { className: "mono muted" }, p.url),
                  createEl(
                    doc,
                    "div",
                    { className: "muted" },
                    t.formatPartnerMeta(p.toolName, p.calledBy)
                  )
                ),
                createEl(
                  doc,
                  "span",
                  { className: `badge ${p.isLoopback ? "amber" : "emerald"}` },
                  p.isLoopback ? t.loopbackPeer : t.httpsPeer
                )
              )
            )
          )
        : createEl(doc, "div", { className: "muted" }, t.noPartners),
      r.errors.map((err) =>
        createEl(doc, "div", { className: "note-box crimson" }, localizeReadinessMessage(err, lang))
      ),
      r.warnings.map((warn) =>
        createEl(doc, "div", { className: "note-box amber" }, localizeReadinessMessage(warn, lang))
      )
    );
  }

  _renderCapabilitiesSection(doc, t) {
    const s = this._summary;
    if (!s) return null;

    let bridgeBadgeTone = "amber";
    let bridgeBadgeText = t.bridgeUnverifiedBadge;
    let bridgeDescription = t.bridgeUnverifiedDesc;

    if (this._bridgeManifest) {
      if (s.actions.bridgeSharesModule) {
        bridgeBadgeTone = "emerald";
        bridgeBadgeText = t.bridgeSharedBadge;
        bridgeDescription = t.formatBridgeSharedDesc(this._bridgeHttpStatus, s.actions.bridgeModule);
      } else {
        bridgeBadgeTone = "emerald";
        bridgeBadgeText = t.bridgeZeroBadge;
        bridgeDescription = t.formatBridgeZeroDesc(this._bridgeHttpStatus);
      }
    } else if (s.actions.hasBridge) {
      bridgeBadgeTone = "amber";
      bridgeBadgeText = t.bridgeDeclaredBadge;
      bridgeDescription = t.formatBridgeDeclaredDesc(s.actions.bridge, this._bridgeHttpStatus);
    } else {
      bridgeBadgeTone = "crimson";
      bridgeBadgeText = t.noBridgeBadge;
    }

    return createEl(
      doc,
      "section",
      { id: "sec-safety", className: "panel" },
      createEl(
        doc,
        "div",
        { className: "panel-header" },
        createEl(
          doc,
          "h3",
          { className: "panel-title" },
          createEl(doc, "span", { className: "panel-num" }, "02"),
          t.secSafetyTitle
        ),
        createEl(doc, "span", { className: `badge ${bridgeBadgeTone}` }, bridgeBadgeText)
      ),
      createEl(doc, "div", { className: "note-box emerald" }, bridgeDescription),
      createEl(
        doc,
        "h4",
        { className: "subhead" },
        t.formatDeclaredTools(s.actions.agentTools.length)
      ),
      s.actions.agentTools.length > 0
        ? createEl(
            doc,
            "div",
            { className: "tag-row" },
            s.actions.agentTools.map((tool) =>
              createEl(doc, "span", { className: "badge mono" }, `website_${tool}`)
            )
          )
        : createEl(doc, "div", { className: "muted" }, t.noAgentTools),
      createEl(doc, "h4", { className: "subhead" }, t.subheadSafetyGates),
      createEl(
        doc,
        "div",
        { className: "gate-grid" },
        createEl(
          doc,
          "div",
          { className: "gate-card" },
          createEl(
            doc,
            "div",
            { className: "gate-card-head" },
            createEl(doc, "span", { className: "badge emerald" }, "read"),
            t.gateReadTitle
          ),
          t.gateReadDesc
        ),
        createEl(
          doc,
          "div",
          { className: "gate-card" },
          createEl(
            doc,
            "div",
            { className: "gate-card-head" },
            createEl(doc, "span", { className: "badge amber" }, "write"),
            t.gateWriteTitle
          ),
          t.gateWriteDesc
        ),
        createEl(
          doc,
          "div",
          { className: "gate-card" },
          createEl(
            doc,
            "div",
            { className: "gate-card-head" },
            createEl(doc, "span", { className: "badge crimson" }, "irreversible"),
            t.gateIrreversibleTitle
          ),
          t.gateIrreversibleDesc
        )
      )
    );
  }

  _renderCorsSection(doc, t, lang) {
    const report = this._probeReport;
    const summaryBadge = report
      ? createEl(
          doc,
          "span",
          { className: `badge ${report.ok ? "emerald" : "crimson"}` },
          t.formatCorsSummary(report.summary.passed, report.summary.required)
        )
      : createEl(doc, "span", { className: "badge" }, t.corsPending);

    const localizedOriginNote = localizeOriginNote(report, lang);

    return createEl(
      doc,
      "section",
      { id: "sec-cors", className: "panel" },
      createEl(
        doc,
        "div",
        { className: "panel-header" },
        createEl(
          doc,
          "h3",
          { className: "panel-title" },
          createEl(doc, "span", { className: "panel-num" }, "03"),
          t.secCorsTitle
        ),
        summaryBadge
      ),
      createEl(
        doc,
        "div",
        { style: "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;" },
        createEl(
          doc,
          "button",
          {
            type: "button",
            className: "action-btn",
            disabled: this._probing,
            onClick: () => this.runLiveCorsAudit(),
          },
          this._probing ? t.corsBtnProbing : t.corsBtnIdle
        ),
        report?.checkedAt
          ? createEl(
              doc,
              "span",
              { className: "muted mono" },
              t.formatCorsCheckedAt(report.checkedAt.slice(11, 19))
            )
          : null
      ),
      localizedOriginNote
        ? createEl(
            doc,
            "div",
            { className: `note-box ${report?.ok ? "emerald" : "amber"}` },
            localizedOriginNote
          )
        : null,
      report && report.artifacts.length > 0
        ? createEl(
            doc,
            "table",
            { className: "audit-table" },
            createEl(
              doc,
              "thead",
              null,
              createEl(
                doc,
                "tr",
                null,
                createEl(doc, "th", null, t.thArtifact),
                createEl(doc, "th", null, t.thHttp),
                createEl(doc, "th", null, t.thAcao),
                createEl(doc, "th", null, t.thResult)
              )
            ),
            createEl(
              doc,
              "tbody",
              null,
              report.artifacts.map((art) => {
                const tone =
                  art.state === "pass"
                    ? "emerald"
                    : art.state === "optional_absent" || art.state === "optional_missing_cors"
                      ? "amber"
                      : "crimson";
                const stateText =
                  art.state === "pass"
                    ? t.corsStatePass
                    : art.state === "optional_absent"
                      ? t.corsStateOptAbsent
                      : art.state === "optional_missing_cors"
                        ? t.corsStateOptNoCors
                        : art.state === "missing_cors"
                          ? t.corsStateMissingCors
                          : t.corsStateHttpErr;

                return createEl(
                  doc,
                  "tr",
                  null,
                  createEl(
                    doc,
                    "td",
                    { className: "mono" },
                    art.name,
                    art.optional
                      ? createEl(doc, "span", { className: "muted" }, t.optionalSuffix)
                      : null
                  ),
                  createEl(doc, "td", { className: "mono" }, art.status ? String(art.status) : "ERR"),
                  createEl(doc, "td", { className: "mono" }, art.corsHeader || "—"),
                  createEl(
                    doc,
                    "td",
                    null,
                    createEl(doc, "span", { className: `badge ${tone}` }, stateText)
                  )
                );
              })
            )
          )
        : null
    );
  }

  _renderLinkingAndPrivacySection(doc, t, lang) {
    const s = this._summary;
    if (!s) return null;

    const baseHref =
      typeof location !== "undefined" && location?.href
        ? new URL(this.manifestAttr, location.href).href
        : "https://your-site.example/agent-manifest.json";
    const snippet = buildPeerLinkSnippet(s, { baseUrl: baseHref, lang });

    const policyTone = s.peerPolicy.mode === "closed" ? "emerald" : "amber";
    const heldFields = s.slyDataPolicy.hostHeldFields;

    return createEl(
      doc,
      "section",
      { id: "sec-link", className: "panel" },
      createEl(
        doc,
        "div",
        { className: "panel-header" },
        createEl(
          doc,
          "h3",
          { className: "panel-title" },
          createEl(doc, "span", { className: "panel-num" }, "04"),
          t.secLinkTitle
        ),
        createEl(
          doc,
          "span",
          { className: `badge ${policyTone}` },
          t.formatPolicyBadge(s.peerPolicy.mode)
        )
      ),
      createEl(
        doc,
        "div",
        { className: "muted" },
        t.linkIntroPrefix,
        createEl(doc, "span", { className: "mono" }, snippet.networkUrl),
        t.linkIntroMid,
        createEl(doc, "span", { className: "mono" }, snippet.toolName),
        t.linkIntroSuffix
      ),
      createEl(
        doc,
        "div",
        { className: "code-wrap" },
        createEl(
          doc,
          "div",
          { className: "code-bar" },
          createEl(doc, "span", { className: "mono" }, t.codeBarManifest),
          createEl(
            doc,
            "button",
            {
              type: "button",
              className: "copy-btn",
              onClick: () => this._copyText("manifest", snippet.manifestSnippet),
            },
            this._copiedKey === "manifest" ? t.copied : t.copyJson
          )
        ),
        createEl(doc, "pre", { className: "code-pre" }, snippet.manifestSnippet)
      ),
      createEl(
        doc,
        "div",
        { className: "code-wrap" },
        createEl(
          doc,
          "div",
          { className: "code-bar" },
          createEl(doc, "span", { className: "mono" }, t.codeBarHocon),
          createEl(
            doc,
            "button",
            {
              type: "button",
              className: "copy-btn",
              onClick: () => this._copyText("hocon", snippet.hoconSnippet),
            },
            this._copiedKey === "hocon" ? t.copied : t.copyHocon
          )
        ),
        createEl(doc, "pre", { className: "code-pre" }, snippet.hoconSnippet)
      ),
      createEl(doc, "h4", { className: "subhead" }, t.subheadPrivacy),
      createEl(
        doc,
        "div",
        { className: "kv-grid" },
        this._kvItem(doc, t.kvPeerPolicyMode, t.formatPeerPolicyVal(s.peerPolicy.mode)),
        this._kvItem(doc, t.kvSlyBoundary, t.valSlyBoundary),
        this._kvItem(
          doc,
          t.kvAllowedPeers,
          s.allowedPeers.length ? s.allowedPeers.join(", ") : t.valNoAllowedPeers
        ),
        this._kvItem(
          doc,
          t.kvDeniedOrigins,
          s.peerPolicy.denyOrigins.length ? s.peerPolicy.denyOrigins.join(", ") : t.valNoDeniedOrigins
        )
      ),
      heldFields.length > 0
        ? createEl(
            doc,
            "div",
            { className: "note-box emerald" },
            createEl(
              doc,
              "div",
              { style: "font-weight:700;margin-bottom:4px;" },
              t.heldFieldsHeading
            ),
            createEl(
              doc,
              "div",
              { className: "tag-row" },
              heldFields.map((field) =>
                createEl(doc, "span", { className: "badge emerald mono" }, t.formatLocalOnlyField(field))
              )
            )
          )
        : createEl(doc, "div", { className: "note-box" }, t.defaultSlyNote)
    );
  }

  _kvItem(doc, label, value) {
    return createEl(
      doc,
      "div",
      { className: "kv-item" },
      createEl(doc, "div", { className: "kv-label" }, label),
      createEl(doc, "div", { className: "kv-val" }, value)
    );
  }
}

// Guard custom element registration so importing this module in Node 22+ never throws.
if (
  typeof customElements !== "undefined" &&
  typeof HTMLElement !== "undefined" &&
  !customElements.get("agent-web-beacon")
) {
  customElements.define("agent-web-beacon", AgentWebBeacon);
}
