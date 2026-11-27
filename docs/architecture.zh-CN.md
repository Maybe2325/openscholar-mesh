# OpenScholar Mesh — 技术架构与跨源安全模型说明

**[English](architecture.md) | [简体中文](architecture.zh-CN.md)**

> **规范遵循版本**：[Minimum Viable Specification for a Worldwide Agentic Web (MVP Profile 0.3)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)

## 1. 设计背景与总体架构

机器学习与人工智能论文中常见的三类隐蔽瑕疵——**幻觉或年份/作者漂移的引文**、**实验表均值/差值（`Δ`）/最优粗体计算错误**、以及**被低估或超参失配的 Baseline 对比**——往往跨越「稿件审查」与「权威基准复现」两个独立角色。

**OpenScholar Mesh** 将这两个角色构建为部署在不同源（Origin）上的两个独立纯静态智能体网站（`CiteAudit` 与 `ReproHub`），并配套提供零依赖双语社区自检组件 **`<agent-web-beacon>`**。所有智能体编排均在访客自己的浏览器中执行，推理请求仅发往访客自选的模型网关（默认支持 Mozilla Otari `alibaba/qwen3.8-flash`、OpenRouter OAuth PKCE、OpenAI 与 Google Gemini），站点托管方零后端推理成本。

---

## 2. 对照三大核心准则（MVP Profile 0.3）的实现

### 准则一：通用多智能体声明式表示（Neuro SAN HOCON / JSON）
- `citeaudit_network.hocon` 与 `reprohub_network.hocon` 均通过官方 `build_network.mjs` 编译为纯数据 `.network.json` 产物，无本地文件 `include` 或环境变量依赖。
- **双智能体内部协作（满足 `MVP Spec §6`）**：`CiteAudit` 包含入口智能体 `citeaudit_assistant` 与内部方法论专职智能体 `methodology_reviewer`（负责随机种子数、随机解码零方差异常、误差棒与数据泄漏规程审查），采用单字符串 `request` 轻量委派（不使用高开销 AAOSA），单次调用提示词与工具 Schema 总长度严格控制在 `16,000` 字符预算内。
- **中英双语交互**：双站前端界面均支持 `EN | 简体中文` 一键切换（持久化于 `localStorage` 并支持 `?lang=zh` 参数），智能体指令原生支持按访客提问语言（中文或英文）作答。

### 准则二：浏览器端执行与跨源安全组合
- **原版运行时零修改**：双站 `runtime/` 目录与官方 `skills/agentify-website/runtime/` 逐字节完全一致（由 `federation.test.mjs` 中的 `F1/L8` 自动校验）。
- **单一事实源 `App.page` 与乐观并发版本号 `version`**：页面原生按钮/表单与 `site-actions.js` 共用同一 `App.page` 实例；业务拒绝统一返回 `{ ok: false, reason, field }` 而非抛出异常；所有不可逆操作（SHA-256 核查签章、复现回执登记）均强制校验 `expectedVersion` 并在弹窗前执行只读预检。
- **双向 Action Bridge（跨站只读 + 跨站独立窗口确认写入）**：
  - `CiteAudit` 与 `ReproHub` 均通过沙箱隐藏 iframe（`allow-scripts allow-same-origin`）向外部站点开放无状态只读工具（内部使用 `DOMParser` + `trustedHtml` 兼容 Trusted Types）。
  - `ReproHub` 额外通过 `bridge/ticket-window.js` 向 `CiteAudit` 精确域名开放跨站工单写入 `open_discrepancy_ticket`（`confirmsInWindow: true`，严禁设为 `"*"`）：在 `ReproHub` 独立窗口内由访客填写联系信息并确认，仅将工单号回传给 `CiteAudit`，杜绝跨站隐私透传。

### 准则三：可插拔推理与免 Key 确定性兜底
- 即使访客未配置任何 API Key，两个网站的全部确定性核查引擎（BibTeX/DOI 校验、表格算术与粗体核查、SHA-256 签章、6 大基准检索对比、GPU 显存与成本估算、`<agent-web-beacon>` 自检抽屉）均可 100% 离线/浏览器直连运行。
- 当访客配置 BYOK 密钥后，跨源加载的伙伴网络自动继承调用方的推理网关、模型与步数上限，密钥绝不发往伙伴站点。

---

## 3. 隐私与安全边界矩阵

| 安全维度 | 机制设计 | 自动化测试覆盖 |
| --- | --- | --- |
| **伙伴白名单策略** | 双站均设为 `peer_policy.mode = "closed"`，未列入 `allowed_peers` 的域名在发起请求前直接阻断 | `federation.test.mjs` (`F6`) |
| **联系前显式同意** | 跨源请求前必弹同意卡片（展示伙伴名称、域名及前 140 字符请求），点击拒绝时对伙伴站发送 0 个请求 | `federation.test.mjs` (`F3`, `F4`) |
| **私有上下文隔离 (`sly_data`)** | 未公开手稿草稿与审稿人私密备注仅驻留本地内存仓，跨源调用 `sly_data` 默认清空，且不进入 `get_audit_state` 与桥接模块 | `citeaudit/tests/agentified.test.mjs` & `federation.test.mjs` |
| **跨站写入隐私保护** | `open_discrepancy_ticket` 在 `ReproHub` 独立窗口内收集报告人姓名/邮箱，回执仅含工单编号与指标差值 | `reprohub/tests/agentified.test.mjs` |
| **Worker 沙箱与 Trusted Types** | `/runtime/sandbox-worker.js` 配置严格 `default-src 'none'; script-src blob:` CSP；`<agent-web-beacon>` 全程零 `innerHTML` | `_headers` & `beacon.test.mjs` |
