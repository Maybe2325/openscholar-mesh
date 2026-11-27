// In-process multi-origin web and sandboxed bridge simulator for federation tests.
// Adapted from cognizant-ai-labs/agentic-web tests/linking/example_web.mjs (Apache-2.0).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ActionRegistry } from "../../tools/agentify-website/runtime/actions.js";

export class ExampleWeb {
  static PROTOCOL = "nsdeploy-actions-v1";

  static TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
  };

  constructor(router, routerOrigin, key) {
    this.router = router;
    this.routerOrigin = routerOrigin;
    this.key = key;
    this.sites = new Map();
    this.replaced = new Map();
    this.requests = [];
    this.unexpected = [];
    this.frames = [];
    this.dialogs = [];
    this.listeners = [];
    this.saved = null;
    this.pageOrigin = null;
  }

  setPage(origin) {
    this.pageOrigin = origin;
  }

  serve(origin, folder) {
    this.sites.set(origin, path.resolve(folder));
  }

  replace(url, value) {
    this.replaced.set(new URL(url).href, value);
  }

  async readJson(url) {
    const parsed = new URL(url);
    const folder = this.sites.get(parsed.origin);
    if (folder === undefined) {
      throw new Error(`No site is served at ${parsed.origin}.`);
    }
    return JSON.parse(await readFile(path.join(folder, decodeURIComponent(parsed.pathname)), "utf8"));
  }

  install() {
    this.saved = {
      fetch: globalThis.fetch,
      document: globalThis.document,
      window: globalThis.window,
    };
    globalThis.fetch = this.fetch.bind(this);
    globalThis.document = {
      createElement: this.createElement.bind(this),
      body: {
        append: this.appendToBody.bind(this),
      },
    };
    globalThis.window = {
      addEventListener: this.addListener.bind(this),
      removeEventListener: this.removeListener.bind(this),
      open: ExampleWeb.blockPopup,
    };
  }

  restore() {
    ExampleWeb.putGlobal("fetch", this.saved.fetch);
    ExampleWeb.putGlobal("document", this.saved.document);
    ExampleWeb.putGlobal("window", this.saved.window);
  }

  static putGlobal(name, value) {
    if (value === undefined) {
      delete globalThis[name];
    } else {
      globalThis[name] = value;
    }
  }

  fetch(input, init) {
    return this.load(new URL(String(input)), "runtime", init || {});
  }

  async load(url, from, init) {
    const headers = ExampleWeb.lowerHeaders(init.headers);
    const record = {
      seq: this.requests.length,
      from,
      method: String(init.method || "GET").toUpperCase(),
      url: url.href,
      origin: url.origin,
      path: url.pathname,
      authorization: headers.authorization !== undefined,
      keySent: this.holdsKey(headers),
      status: 0,
    };
    this.requests.push(record);
    if (url.origin === this.routerOrigin) {
      const body = typeof init.body === "string" ? init.body : "";
      const answer = this.router.respond(record.method, url.pathname, headers, body);
      record.status = answer.status;
      return new Response(answer.status === 204 ? null : answer.body, {
        status: answer.status,
        headers: { "Content-Type": answer.type },
      });
    }
    if (this.replaced.has(url.href)) {
      record.status = 200;
      return ExampleWeb.respond(200, ExampleWeb.TYPES[".json"], JSON.stringify(this.replaced.get(url.href)));
    }
    const folder = this.sites.get(url.origin);
    if (folder === undefined) {
      this.unexpected.push(url.href);
      record.status = 404;
      return ExampleWeb.respond(404, "text/plain", "Not found");
    }
    const file = path.resolve(folder, `.${decodeURIComponent(url.pathname)}`);
    if (!file.startsWith(`${folder}${path.sep}`)) {
      record.status = 403;
      return ExampleWeb.respond(403, "text/plain", "Forbidden");
    }
    let body = null;
    try {
      body = await readFile(file);
    } catch {
      record.status = 404;
      return ExampleWeb.respond(404, "text/plain", "Not found");
    }
    record.status = 200;
    return ExampleWeb.respond(200, ExampleWeb.TYPES[path.extname(file)] || "application/octet-stream", body);
  }

  static respond(status, type, body) {
    return new Response(body, {
      status,
      headers: { "Content-Type": type },
    });
  }

  static lowerHeaders(headers) {
    const lower = {};
    for (const [name, value] of new Headers(headers || {})) {
      lower[name] = value;
    }
    return lower;
  }

  holdsKey(headers) {
    for (const value of Object.values(headers)) {
      if (value.includes(this.key) || value.includes(encodeURIComponent(this.key))) {
        return true;
      }
    }
    return false;
  }

  createElement(tag) {
    const node = {
      tag,
      style: {},
      children: [],
      textContent: "",
      record: null,
    };
    node.append = this.appendChildren.bind(this, node);
    node.remove = this.removeNode.bind(this, node);
    node.showModal = this.showDialog.bind(this, node);
    node.close = ExampleWeb.ignore;
    node.addEventListener = ExampleWeb.ignore;
    node.removeEventListener = ExampleWeb.ignore;
    if (tag === "iframe") {
      node.contentWindow = {
        postMessage: this.frameMessage.bind(this, node),
      };
    }
    return node;
  }

  appendChildren(node, ...children) {
    for (const child of children) {
      node.children.push(child);
    }
  }

  removeNode(node) {
    if (node.record !== null) {
      node.record.removed = true;
    }
  }

  appendToBody(node) {
    if (node.tag !== "iframe") {
      return;
    }
    node.record = {
      src: node.src,
      sandbox: node.sandbox,
      hidden: node.hidden,
      seq: this.requests.length,
      ready: false,
      error: null,
      removed: false,
    };
    this.frames.push(node.record);
    this.loadFrame(node).catch(this.frameFailed.bind(this, node));
  }

  frameFailed(node, error) {
    node.record.error = String(error.message || error);
  }

  async loadFrame(node) {
    const page = await this.load(new URL(node.src), "frame", {});
    if (!page.ok) {
      throw new Error(`The bridge page answered ${page.status}.`);
    }
    const response = await this.load(new URL("agent-manifest.json", node.src), "frame", {});
    if (!response.ok) {
      throw new Error(`The bridge's agent-manifest.json answered ${response.status}.`);
    }
    const manifest = await response.json();
    const actions = manifest.actions || {};
    if (actions.modules || actions.catalog || actions.pages || actions.hostPage) {
      throw new Error("The bridge's manifest names unsupported action entries.");
    }
    if (!Array.isArray(manifest.networks) || !manifest.networks.length || typeof manifest.networks[0].name !== "string") {
      throw new Error("The bridge's manifest has no networks[0].name.");
    }
    node.registry = new ActionRegistry();
    if (actions.module) {
      await this.loadModule(node, actions.module, manifest.networks[0].name);
    }
    if (node.record.removed) {
      return;
    }
    node.record.ready = true;
    const event = {
      source: node.contentWindow,
      origin: new URL(node.src).origin,
      data: { protocol: ExampleWeb.PROTOCOL, type: "ready" },
      ports: [],
    };
    for (const listener of this.listeners.slice()) {
      listener(event);
    }
  }

  async loadModule(node, module, network) {
    const url = new URL(module, node.src);
    const folder = this.sites.get(url.origin);
    if (folder === undefined) {
      throw new Error(`No site is served at ${url.origin}.`);
    }
    this.requests.push({
      seq: this.requests.length,
      from: "frame",
      method: "GET",
      url: url.href,
      origin: url.origin,
      path: url.pathname,
      authorization: false,
      keySent: false,
      status: 200,
    });
    const loaded = await import(pathToFileURL(path.join(folder, decodeURIComponent(url.pathname))).href);
    if (typeof loaded.registerActions !== "function") {
      throw new Error("Action modules must export registerActions.");
    }
    const scope = {
      base: new URL("./", node.src).href.replace(/\/$/, ""),
      network,
    };
    await loaded.registerActions({ register: node.registry.register.bind(node.registry, scope) });
  }

  frameMessage(node, message, targetOrigin, transfer) {
    if (message.protocol !== ExampleWeb.PROTOCOL || message.type !== "connect" || !Array.isArray(transfer) || transfer.length !== 1) {
      return;
    }
    node.record.connectedFor = targetOrigin;
    const allowed = [];
    for (const entry of node.registry.entries.values()) {
      const listed = entry.callerOrigins.includes(this.pageOrigin) || entry.callerOrigins.includes("*");
      if (entry.availability !== "local-only" && listed) {
        allowed.push(entry);
      }
    }
    node.record.shared = allowed.map((e) => e.name);
    node.record.executed = [];
    const port = transfer[0];
    port.onmessage = this.answerBridge.bind(this, node, port, allowed);
  }

  async answerBridge(node, port, allowed, event) {
    const data = event.data || {};
    if (data.type === "catalog") {
      const value = allowed.map((entry) => ({
        name: entry.name,
        description: entry.description,
        inputSchema: entry.inputSchema,
        outputSchema: entry.outputSchema,
        effect: entry.effect,
        availability: entry.availability,
      }));
      port.postMessage({ id: data.id, ok: true, value });
      return;
    }
    const found = allowed.find((entry) => data.type === "execute" && entry.name === data.name) || null;
    if (found === null) {
      port.postMessage({ id: data.id, ok: false, error: "Action is not exposed to this caller." });
      return;
    }
    if (found.effect !== "read" || found.availability === "top-level") {
      port.postMessage({ id: data.id, ok: false, error: "This action requires its own confirmation window." });
      return;
    }
    node.record.executed.push(found.name);
    try {
      const value = await found.execute(data.args, {
        requestId: data.requestId,
        callerOrigin: this.pageOrigin,
      });
      port.postMessage({ id: data.id, ok: true, value: JSON.parse(JSON.stringify(value)) });
    } catch (error) {
      port.postMessage({ id: data.id, ok: false, error: String(error.message || error) });
    }
  }

  showDialog(node) {
    const parts = [];
    let cancel = null;
    for (const child of node.children) {
      parts.push(String(child.textContent || ""));
      if (child.textContent === "Cancel" && typeof child.onclick === "function") {
        cancel = child.onclick;
      }
    }
    this.dialogs.push(parts.join(" "));
    if (cancel !== null) {
      setTimeout(cancel, 0);
    }
  }

  addListener(type, handler) {
    if (type === "message") {
      this.listeners.push(handler);
    }
  }

  removeListener(type, handler) {
    const index = this.listeners.indexOf(handler);
    if (type === "message" && index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  static blockPopup() {
    return null;
  }

  static ignore() {}

  requestsTo(origin, from) {
    return this.requests.filter((record) => record.origin === origin && (from === null || record.from === from));
  }
}
