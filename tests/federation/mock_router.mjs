// Scripted OpenAI-compatible SSE router for deterministic federation tests (zero LLM calls).
// Adapted from cognizant-ai-labs/agentic-web tests/linking/chrome/mock_router.mjs (Apache-2.0).
import { once } from "node:events";
import http from "node:http";

export class MockRouter {
  static HANDOFF = "Hand off to the ";
  static WEBSITE_TOOL = "website_";
  static NO_ACTIONS_NOTE = "No browser actions are registered for this network";
  static MODELS = [
    "alibaba/qwen3.8-flash",
    "gpt-4.1-mini",
    "gpt-4.1-nano",
    "gpt-4o-mini",
    "gpt-5.2",
  ];

  constructor(key, request, handoffs, delayMs = 0) {
    this.key = key;
    this.request = request;
    this.handoffs = handoffs;
    this.delayMs = delayMs;
    this.records = [];
    this.toolCalls = 0;
    this.server = null;
    this.callerTool = null;
    this.partnerRead = null;
    this.watched = [];
  }

  watch(texts) {
    this.watched = texts;
  }

  read(tool, args) {
    this.partnerRead = tool === null ? null : { tool, args };
  }

  aim(callerTool) {
    this.callerTool = callerTool;
  }

  respond(method, path, headers, body) {
    const authorization = typeof headers.authorization === "string" ? headers.authorization : null;
    const record = {
      time: Date.now(),
      method,
      path,
      origin: headers.origin || null,
      authorization: authorization !== null,
      keyOk: authorization === `Bearer ${this.key}`,
    };
    this.records.push(record);
    if (method === "OPTIONS") {
      return MockRouter.answer(204, "text/plain", "");
    }
    if (method === "GET" && path === "/v1/models") {
      record.kind = "models";
      return MockRouter.answer(200, "application/json", JSON.stringify({
        object: "list",
        data: MockRouter.MODELS.map((id) => ({ id, object: "model" })),
      }));
    }
    if (method === "POST" && path === "/v1/chat/completions") {
      record.kind = "chat";
      return this.chat(record, body);
    }
    record.kind = "other";
    return MockRouter.answer(404, "text/plain", "Not found");
  }

  chat(record, body) {
    let parsed = null;
    try {
      parsed = JSON.parse(body);
    } catch {
      return MockRouter.answer(400, "text/plain", "Invalid JSON body.");
    }
    const messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    const tools = Array.isArray(parsed.tools) ? parsed.tools : [];
    const system = messages.length && typeof messages[0].content === "string" ? messages[0].content : "";
    const roles = [];
    const results = [];
    let lastUser = null;
    for (const message of messages) {
      roles.push(message.role);
      if (message.role === "user") {
        lastUser = message.content;
      } else if (message.role === "tool") {
        results.push(String(message.content));
      }
    }
    const toolNames = tools.map((t) => String((t.function || {}).name));
    record.model = parsed.model;
    record.watchedSeen = this.watched.filter((text) => body.includes(text));
    record.role = lastUser === this.request ? "partner" : "caller";
    record.roles = roles;
    record.tools = toolNames;
    record.websiteTools = toolNames.filter((n) => n.startsWith(MockRouter.WEBSITE_TOOL));
    record.noActionsNote = system.includes(MockRouter.NO_ACTIONS_NOTE);
    record.toolResults = results.map((r) => r.slice(0, 400));
    record.lastToolResult = results.length ? results[results.length - 1] : null;
    record.reply = this.decide(record.role, tools, results, record);
    return MockRouter.answer(200, "text/event-stream", this.stream(parsed.model, record.reply));
  }

  decide(role, tools, results, record) {
    const flags = MockRouter.flags(record);
    if (role === "partner" && this.partnerRead !== null && record.websiteTools.includes(this.partnerRead.tool)) {
      if (results.length === 0) {
        return { tool: this.partnerRead.tool, args: this.partnerRead.args };
      }
      return { text: `PARTNER_ANSWER: ${this.partnerRead.tool} said ${MockRouter.resultSummary(results[results.length - 1])}` };
    }
    if (role === "partner") {
      return { text: `PARTNER_ANSWER: ${flags}` };
    }
    const handoff = MockRouter.handoffTool(tools, this.callerTool);
    if (handoff !== null && results.length < this.handoffs) {
      return { tool: handoff, request: this.request };
    }
    if (results.length) {
      return { text: `CALLER_FINAL: ${MockRouter.partnerText(results[results.length - 1])}` };
    }
    return { text: "CALLER_FINAL: no partner tool was offered." };
  }

  static flags(record) {
    const tools = record.websiteTools.length ? record.websiteTools.join(", ") : "none";
    return `website tools ${tools}; no-actions note ${record.noActionsNote ? "yes" : "no"}.`;
  }

  static resultSummary(content) {
    try {
      const receipt = JSON.parse(content);
      if (receipt && typeof receipt === "object" && typeof receipt.status === "string") {
        const result = receipt.result && typeof receipt.result === "object" ? receipt.result : {};
        return `status ${receipt.status}; result keys ${Object.keys(result).join(",")}`;
      }
    } catch {
      // plain text
    }
    return String(content).slice(0, 200);
  }

  static handoffTool(tools, name) {
    for (const tool of tools) {
      const fn = tool.function || {};
      if (String(fn.description || "").startsWith(MockRouter.HANDOFF) && (name === null || fn.name === name)) {
        return fn.name;
      }
    }
    return null;
  }

  static partnerText(content) {
    try {
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed.text === "string") {
        return parsed.text;
      }
    } catch {
      // plain text
    }
    return content;
  }

  stream(model, reply) {
    let delta = null;
    if (reply.tool) {
      this.toolCalls += 1;
      const args = reply.args === undefined ? { request: reply.request } : reply.args;
      delta = {
        role: "assistant",
        tool_calls: [{
          index: 0,
          id: `call_mock_${this.toolCalls}`,
          type: "function",
          function: { name: reply.tool, arguments: JSON.stringify(args) },
        }],
      };
    } else {
      delta = { role: "assistant", content: reply.text };
    }
    const chunk = {
      id: "chatcmpl-mock",
      object: "chat.completion.chunk",
      model,
      choices: [{ index: 0, delta, finish_reason: reply.tool ? "tool_calls" : "stop" }],
    };
    const usage = {
      id: "chatcmpl-mock",
      object: "chat.completion.chunk",
      model,
      choices: [],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    };
    return `data: ${JSON.stringify(chunk)}\n\ndata: ${JSON.stringify(usage)}\n\ndata: [DONE]\n\n`;
  }

  static answer(status, type, body) {
    return { status, type, body };
  }

  partnerChats() {
    return this.records.filter((r) => r.kind === "chat" && r.role === "partner");
  }

  callerChats() {
    return this.records.filter((r) => r.kind === "chat" && r.role === "caller");
  }

  async listen(port = 0) {
    this.server = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString("utf8");
      const answer = this.respond(req.method, new URL(req.url, "http://127.0.0.1").pathname, req.headers, body);
      res.writeHead(answer.status, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, content-type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Cache-Control": "no-store",
        "Content-Type": answer.type,
      });
      res.end(answer.body);
    });
    this.server.listen(port, "127.0.0.1");
    await once(this.server, "listening");
    return this.server.address().port;
  }

  async close() {
    if (!this.server) return;
    const closed = once(this.server, "close");
    this.server.close();
    this.server.closeAllConnections();
    await closed;
    this.server = null;
  }
}
