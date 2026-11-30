// Switches cross-origin peer URLs across CiteAudit, ReproHub, and test suites between local
// development (http://127.0.0.1:8080 <-> http://localhost:8081) and production HTTPS origins
// (e.g. https://citeaudit-mesh.pages.dev <-> https://reprohub-mesh.pages.dev), then rebuilds
// both published networks.
//
// Usage:
//   node tools/switch-origins.mjs local
//   node tools/switch-origins.mjs prod https://citeaudit-mesh.pages.dev https://reprohub-mesh.pages.dev

import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2];

const DEFAULT_LOCAL_A = "http://127.0.0.1:8080";
const DEFAULT_LOCAL_B = "http://localhost:8081";

let targetA;
let targetB;

if (mode === "local") {
  targetA = DEFAULT_LOCAL_A;
  targetB = DEFAULT_LOCAL_B;
} else if (mode === "prod") {
  targetA = (process.argv[3] || "").replace(/\/+$/, "");
  targetB = (process.argv[4] || "").replace(/\/+$/, "");
  if (!targetA.startsWith("https://") || !targetB.startsWith("https://")) {
    console.error("Usage: node tools/switch-origins.mjs prod https://<citeaudit-host> https://<reprohub-host>");
    process.exit(1);
  }
} else {
  console.error("Usage:\n  node tools/switch-origins.mjs local\n  node tools/switch-origins.mjs prod https://<citeaudit-host> https://<reprohub-host>");
  process.exit(1);
}

const manifestAPath = path.join(ROOT, "sites/citeaudit/agent-manifest.json");
const manifestBPath = path.join(ROOT, "sites/reprohub/agent-manifest.json");
const manifestA = JSON.parse(await readFile(manifestAPath, "utf8"));
const manifestB = JSON.parse(await readFile(manifestBPath, "utf8"));

const currentB = (manifestA.allowed_peers && manifestA.allowed_peers[0]) || DEFAULT_LOCAL_B;
const currentA = (manifestB.allowed_peers && manifestB.allowed_peers[0]) || DEFAULT_LOCAL_A;

const currentHostA = new URL(currentA).host;
const currentHostB = new URL(currentB).host;
const targetHostA = new URL(targetA).host;
const targetHostB = new URL(targetB).host;

const FILES_TO_UPDATE = [
  "sites/citeaudit/agent-manifest.json",
  "sites/citeaudit/citeaudit_network.hocon",
  "sites/citeaudit/index.html",
  "sites/citeaudit/policies.html",
  "sites/citeaudit/js/audit-data.js",
  "sites/citeaudit/js/citeaudit-page.js",
  "sites/citeaudit/js/i18n.js",
  "sites/citeaudit/.well-known/agent-card.json",
  "sites/citeaudit/tests/agentified.test.mjs",
  "sites/reprohub/agent-manifest.json",
  "sites/reprohub/reprohub_network.hocon",
  "sites/reprohub/index.html",
  "sites/reprohub/guidelines.html",
  "sites/reprohub/js/benchmark-catalog.js",
  "sites/reprohub/js/reprohub-page.js",
  "sites/reprohub/js/i18n.js",
  "sites/reprohub/bridge/bridge-actions.js",
  "sites/reprohub/bridge/ticket-window.js",
  "sites/reprohub/.well-known/agent-card.json",
  "sites/reprohub/tests/agentified.test.mjs",
  "tests/federation/federation.test.mjs",
];

for (const rel of FILES_TO_UPDATE) {
  const full = path.join(ROOT, rel);
  try {
    let text = await readFile(full, "utf8");
    const before = text;
    if (currentA && currentA !== targetA) {
      text = text.split(currentA).join(targetA);
      text = text.split(`"${currentHostA}"`).join(`"${targetHostA}"`);
      text = text.split(`'${currentHostA}'`).join(`'${targetHostA}'`);
    }
    if (currentB && currentB !== targetB) {
      text = text.split(currentB).join(targetB);
      text = text.split(`"${currentHostB}"`).join(`"${targetHostB}"`);
      text = text.split(`'${currentHostB}'`).join(`'${targetHostB}'`);
    }
    if (text !== before) {
      await writeFile(full, text, "utf8");
      console.log(`Updated origins in ${rel}`);
    }
  } catch {
    // Optional file may not exist.
  }
}

execFileSync("node", [
  "tools/agentify-website/scripts/build_network.mjs",
  "sites/citeaudit/citeaudit_network.hocon",
  "--manifest",
  "sites/citeaudit/agent-manifest.json",
], { cwd: ROOT, stdio: "inherit" });

execFileSync("node", [
  "tools/agentify-website/scripts/build_network.mjs",
  "sites/reprohub/reprohub_network.hocon",
  "--manifest",
  "sites/reprohub/agent-manifest.json",
], { cwd: ROOT, stdio: "inherit" });

console.log(`\nSwitched peer origins:\n  CiteAudit: ${targetA}\n  ReproHub:  ${targetB}`);
