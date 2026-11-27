import { copyFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "packages/agent-web-beacon/agent-web-beacon.js");
const TARGETS = [
  path.join(ROOT, "sites/citeaudit/vendor/agent-web-beacon.js"),
  path.join(ROOT, "sites/reprohub/vendor/agent-web-beacon.js"),
];

const checkOnly = process.argv.includes("--check");
const srcContent = await readFile(SRC, "utf8");

for (const target of TARGETS) {
  if (checkOnly) {
    let existing = "";
    try {
      existing = await readFile(target, "utf8");
    } catch {
      console.error(`ERROR: Missing synced file: ${path.relative(ROOT, target)}`);
      process.exit(1);
    }
    if (existing !== srcContent) {
      console.error(`ERROR: Stale synced file: ${path.relative(ROOT, target)} (run npm run sync:beacon)`);
      process.exit(1);
    }
  } else {
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(SRC, target);
    console.log(`Synced: ${path.relative(ROOT, target)}`);
  }
}

if (checkOnly) {
  console.log("OK: agent-web-beacon vendor copies are byte-for-byte in sync.");
}
