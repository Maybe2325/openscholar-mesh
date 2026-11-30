// Cross-origin bidirectional federation tests for OpenScholar Mesh (CiteAudit <-> ReproHub).
// Verifies MVP Profile 0.3 Interoperability Checks (§6) and official linking invariants:
// - Runtime byte-for-byte integrity (L8)
// - Consent card before any partner contact, with zero requests on decline (L1, L3)
// - Visitor BYOK key sent ONLY to LLM router, never to peer site (L1, L2)
// - Partner network runs on caller/visitor model and inherits caller budget (L1, L2)
// - Empty sly_data across origins (deny-by-default private context)
// - Callback loop suppression (L5) and closed peer_policy enforcement (L7)
// - Cross-origin shared bridge read execution on both ReproHub and CiteAudit (L11)

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Engine } from "../../tools/agentify-website/runtime/engine.js";
import { parseHocon } from "../../tools/agentify-website/runtime/hocon.js";
import { AgentNetwork, parseExternalAgent } from "../../tools/agentify-website/runtime/kernel.js";
import { safeName } from "../../tools/agentify-website/runtime/runner.js";
import { ExampleWeb } from "./example_web.mjs";
import { MockRouter } from "./mock_router.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const FAKE_KEY = "sk-test-not-a-real-key";
const ROUTER_URL = "http://127.0.0.1:8791/v1";
const VISITOR_MODEL = "gpt-5.2";

const SITES = {
  citeaudit: {
    origin: "https://citeaudit-mesh.pages.dev",
    folder: path.join(ROOT, "sites/citeaudit"),
    networkUrl: "https://citeaudit-mesh.pages.dev/citeaudit_network",
  },
  reprohub: {
    origin: "https://reprohub-mesh.pages.dev",
    folder: path.join(ROOT, "sites/reprohub"),
    networkUrl: "https://reprohub-mesh.pages.dev/reprohub_network",
  },
};

const DIRECTIONS = {
  "citeaudit-to-reprohub": {
    caller: "citeaudit",
    partner: "reprohub",
    message: "Check ReproHub for the canonical ImageNet-1K ResNet-50 baseline vs 75.2%.",
    request: "What is the canonical ImageNet-1K ResNet-50 accuracy vs claimed 75.2%?",
    bridgeRead: {
      tool: "website_search_baselines",
      args: { benchmarkId: "imagenet1k-resnet50-torch2", claimedScore: 75.2 },
    },
  },
  "reprohub-to-citeaudit": {
    caller: "reprohub",
    partner: "citeaudit",
    message: "Ask CiteAudit to run its table arithmetic check on case-vision-distill.",
    request: "Run table arithmetic verification on case-vision-distill and report issues.",
    bridgeRead: {
      tool: "website_check_results_table",
      args: { caseId: "case-vision-distill" },
    },
  },
};

async function readSite(folder) {
  const manifest = JSON.parse(await readFile(path.join(folder, "agent-manifest.json"), "utf8"));
  const entry = manifest.networks[0];
  const file = entry.hocon.replace(/^\.\//, "");
  const config = parseHocon(await readFile(path.join(folder, file), "utf8"));
  return {
    manifest,
    config,
    file,
    name: entry.name,
    network: new AgentNetwork(config, entry.name),
  };
}

async function sharedWith(folder, callerOrigin, agentTools) {
  const shared = { actions: [], tools: [] };
  const bridge = JSON.parse(await readFile(path.join(folder, "bridge/agent-manifest.json"), "utf8"));
  const moduleName = (bridge.actions || {}).module;
  if (!moduleName) return shared;
  const loaded = await import(pathToFileURL(path.join(folder, "bridge", moduleName)).href);
  const definitions = [];
  await loaded.registerActions({ register: definitions.push.bind(definitions) });
  for (const definition of definitions) {
    const origins = definition.callerOrigins || [];
    if ((definition.availability || "local-only") === "local-only") continue;
    if (!(origins.includes(callerOrigin) || origins.includes("*"))) continue;
    shared.actions.push(definition.name);
    if (definition.availability === "bridge" && agentTools.includes(definition.name)) {
      shared.tools.push(`website_${definition.name}`);
    }
  }
  return shared;
}

async function setUpDirection(directionName, handoffs = 1) {
  const dir = DIRECTIONS[directionName];
  const callerSite = SITES[dir.caller];
  const partnerSite = SITES[dir.partner];
  const router = new MockRouter(FAKE_KEY, dir.request, handoffs, 0);
  const web = new ExampleWeb(router, new URL(ROUTER_URL).origin, FAKE_KEY);
  web.serve(SITES.citeaudit.origin, SITES.citeaudit.folder);
  web.serve(SITES.reprohub.origin, SITES.reprohub.folder);

  const caller = await readSite(callerSite.folder);
  const partner = await readSite(partnerSite.folder);
  const tool = safeName(parseExternalAgent(partnerSite.networkUrl, callerSite.origin).agentName);
  router.aim(tool);

  const servedCallerManifest = structuredClone(caller.manifest);
  delete servedCallerManifest.actions;
  web.replace(`${callerSite.origin}/agent-manifest.json`, servedCallerManifest);

  const front = caller.network.getAgentSpec(caller.network.findFrontMan());
  const agentTools = (partner.manifest.actions || {}).agentTools || [];
  return {
    dir,
    web,
    router,
    caller,
    partner,
    callerOrigin: callerSite.origin,
    partnerOrigin: partnerSite.origin,
    partnerHost: new URL(partnerSite.origin).host,
    partnerUrl: partnerSite.networkUrl,
    label: (caller.network.linkLabels || {})[partnerSite.networkUrl] || "",
    callerModel: String((front.llm_config || {}).model_name || (caller.config.llm_config || {}).model_name || ""),
    shared: await sharedWith(partnerSite.folder, callerSite.origin, agentTools),
  };
}

async function runTurn(setup, visitorModel, decision) {
  const cards = [];
  let trace = [];
  let result = null;
  setup.web.setPage(setup.callerOrigin);
  setup.web.install();
  try {
    const engine = new Engine({
      originUrl: setup.callerOrigin,
      byokKey: FAKE_KEY,
      routerOverride: ROUTER_URL,
      modelOverride: visitorModel,
    });
    engine.onConsent = async (info) => {
      cards.push({
        kind: info.kind,
        peerLabel: info.peerLabel,
        peerOrigin: info.peerOrigin,
        requestText: info.requestText,
        beforeCount: setup.web.requests.length,
      });
      return decision;
    };
    trace = engine.trace.events;
    result = await engine.runTurn(setup.dir.message);
  } finally {
    setup.web.restore();
  }
  return { cards, trace, result };
}

test("F1 (L8): Both sites keep runtime/ byte-for-byte identical to official skill runtime", async () => {
  const refDir = path.join(ROOT, "tools/agentify-website/runtime");
  const listFiles = async (dir) => {
    const entries = await readdir(dir, { recursive: true, withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => path.relative(dir, path.join(e.parentPath || e.path, e.name)))
      .sort();
  };
  const refFiles = await listFiles(refDir);
  assert.ok(refFiles.length > 10);

  for (const role of ["citeaudit", "reprohub"]) {
    const siteRuntime = path.join(SITES[role].folder, "runtime");
    const siteFiles = await listFiles(siteRuntime);
    assert.deepEqual(siteFiles, refFiles, `${role}/runtime file list differs from official runtime`);
    for (const file of refFiles) {
      const a = await readFile(path.join(refDir, file));
      const b = await readFile(path.join(siteRuntime, file));
      assert.equal(Buffer.compare(a, b), 0, `${role}/runtime/${file} was modified`);
    }
  }
});

test("F2 (MVP §6): CiteAudit publishes a 2-agent network with an internal specialist", async () => {
  const citeaudit = await readSite(SITES.citeaudit.folder);
  const agentNames = (citeaudit.config.tools || []).map((a) => a.name);
  assert.ok(agentNames.includes("citeaudit_assistant"));
  assert.ok(agentNames.includes("methodology_reviewer"));
  assert.equal(agentNames.length, 2, "CiteAudit should publish a clean 2-agent network");
});

for (const directionName of Object.keys(DIRECTIONS)) {
  test(`F3 (${directionName}): Consent card precedes partner contact, BYOK key & sly_data stay isolated, and callback loop is suppressed`, async () => {
    const setup = await setUpDirection(directionName, 1);
    const otherModel = setup.callerModel === "gpt-4o-mini" ? "gpt-4.1-nano" : "gpt-4o-mini";
    const modifiedPartnerConfig = structuredClone(setup.partner.config);
    modifiedPartnerConfig.llm_config = { model_name: otherModel };
    setup.web.replace(`${setup.partnerOrigin}/${setup.partner.file}`, modifiedPartnerConfig);

    const run = await runTurn(setup, "", "allow");
    assert.equal(run.cards.length, 1, "Expected 1 consent card");
    const card = run.cards[0];
    assert.equal(card.peerLabel, setup.label);
    assert.equal(card.peerOrigin, setup.partnerHost);
    assert.ok(card.requestText.length <= 140, "Partner request must fit 140-char consent preview");

    const preConsentPartnerReqs = setup.web.requests
      .slice(0, card.beforeCount)
      .filter((r) => r.origin === setup.partnerOrigin);
    assert.deepEqual(preConsentPartnerReqs, [], "No request may reach partner before visitor consent");

    for (const req of setup.web.requests) {
      if (req.origin !== new URL(ROUTER_URL).origin) {
        assert.equal(req.keySent, false, `Key leaked to ${req.url}`);
        assert.equal(req.authorization, false, `Authorization header sent to ${req.url}`);
      }
    }

    const remoteStarts = run.trace.filter((e) => e.kind === "remote_call" && e.phase === "start");
    assert.equal(remoteStarts.length, 1);
    assert.deepEqual(Object.keys(remoteStarts[0].requestPayload.sly_data || {}), [], "sly_data must be empty across origins");

    const partnerChats = setup.router.partnerChats();
    assert.ok(partnerChats.length >= 1);
    for (const chat of partnerChats) {
      assert.equal(chat.model, setup.callerModel, "Partner must inherit caller model");
    }

    const callerUrl = `${setup.callerOrigin}/${setup.caller.name}`;
    const callBackTool = safeName(parseExternalAgent(callerUrl, setup.partnerOrigin).agentName);
    assert.ok(!partnerChats[0].tools.includes(callBackTool), "Partner must not be offered a callback loop tool");
  });

  test(`F4 (${directionName}): Visitor model override applies to both caller and peer, and declining consent sends zero partner requests`, async () => {
    const setupAllow = await setUpDirection(directionName, 1);
    await runTurn(setupAllow, VISITOR_MODEL, "allow");
    for (const rec of setupAllow.router.records.filter((r) => r.kind === "chat")) {
      assert.equal(rec.model, VISITOR_MODEL);
    }

    const setupDecline = await setUpDirection(directionName, 1);
    const declined = await runTurn(setupDecline, "", "decline");
    assert.equal(declined.cards.length, 1);
    assert.deepEqual(setupDecline.web.requestsTo(setupDecline.partnerOrigin, null), []);
    assert.deepEqual(setupDecline.router.partnerChats(), []);
  });

  test(`F5 (${directionName}): Partner executes shared read action through sandboxed bridge frame on its own origin`, async () => {
    const setup = await setUpDirection(directionName, 1);
    const readSpec = setup.dir.bridgeRead;
    setup.router.read(readSpec.tool, readSpec.args);
    const run = await runTurn(setup, VISITOR_MODEL, "allow");
    assert.equal(setup.web.frames.length, 2, "Expected 2 bridge frames (catalog + read execution)");
    assert.equal(setup.web.frames[0].sandbox, "allow-scripts allow-same-origin");
    assert.equal(setup.web.frames[1].sandbox, "allow-scripts allow-same-origin");
    assert.deepEqual(setup.web.frames[1].executed, [readSpec.tool.replace(/^website_/, "")]);
    assert.match(run.result.text, /status succeeded/);
  });

  test(`F6 (${directionName}): Missing origin in allowed_peers is refused fail-closed`, async () => {
    const setup = await setUpDirection(directionName, 1);
    const lockedManifest = structuredClone(setup.caller.manifest);
    delete lockedManifest.actions;
    lockedManifest.allowed_peers = [];
    setup.web.replace(`${setup.callerOrigin}/agent-manifest.json`, lockedManifest);

    await runTurn(setup, "", "allow");
    assert.deepEqual(setup.web.requestsTo(setup.partnerOrigin, null), [], "Disallowed peer origin must never be fetched");
    assert.deepEqual(setup.router.partnerChats(), []);
  });
}
