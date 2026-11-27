# `<agent-web-beacon>`

**[English](README.md) | [简体中文](README.zh-CN.md)**

面向 **Worldwide Agentic Web（开放智能体网络 · MVP Profile 0.3）** 静态站点的零依赖、可嵌入式 **信任边界、智能体拓扑与 CORS 跨域就绪度实时检查器**，原生内置 **中英双语（`en` / `zh-CN`）** 界面切换支持。

`<agent-web-beacon>` 在隔离的 Shadow DOM 内渲染紧凑的状态徽章，点击后展开无障碍侧滑检查抽屉（`role="dialog"`，`aria-modal="false"`），实时核验站点的 `agent-manifest.json`、已编译发布的 `<network>.network.json`、跨源动作桥接（Action Bridge）、CORS 响应头以及 `sly_data` 隐私信任边界。

---

## 快速接入（仅需 2 行 HTML）

将 `agent-web-beacon.js` 复制到你的静态站点目录（例如 `./vendor/agent-web-beacon.js`），并在页头、工具栏或页脚任意位置嵌入以下两行代码：

```html
<script type="module" src="./vendor/agent-web-beacon.js"></script>
<agent-web-beacon manifest="./agent-manifest.json"></agent-web-beacon>
```

---

## 支持的 HTML 属性

| 属性 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `manifest` | `"./agent-manifest.json"` | 站点 `agent-manifest.json` 的相对路径或完整 URL。 |
| `label` | `"Agentic Web · MVP 0.3"`（中文模式下默认为 `"智能体网络 · MVP 0.3"`） | 紧凑状态徽章与抽屉顶部前缀标签文本。 |
| `sly-fields` | `""` | 可选的逗号分隔字段列表，声明宿主页面仅保留在本地的私密 `sly_data` 字段名（例如 `"manuscriptPrivateDraft,reviewerConfidentialNotes"`），在“隐私保护与 `sly_data` 信任边界”面板中以本地隔离标签清晰展示，绝不跨源传输。 |
| `lang` | `"en"` | 界面显示语言（默认 `"en"`；设为 `"zh"`、`"zh-CN"` 或 `"zh-Hans"` 时切换为简体中文 `"zh-CN"`）。若未在组件上显式声明 `lang` 属性，则自动读取 `document.documentElement.lang`（以 `"zh"` 开头则启用 `"zh-CN"`，否则保持默认 `"en"`）。 |

### 自定义属性示例

```html
<agent-web-beacon
  manifest="./agent-manifest.json"
  label="OpenScholar · MVP 0.3"
  sly-fields="manuscriptPrivateDraft,reviewerConfidentialNotes"
  lang="zh-CN"
></agent-web-beacon>
```

### 中英双语实时联动（`en` / `zh-CN`）

- **宿主页面联动组件**：当宿主页面（如 CiteAudit 或 ReproHub）切换语言并派发 `window.dispatchEvent(new CustomEvent("openscholar:langchange", { detail: { lang: "zh-CN" } }))`（或 `"en"`）时，`<agent-web-beacon>` 会立即无刷新切换徽章与抽屉全文语言。
- **抽屉内置切换按钮**：检查抽屉页头（位于 **关闭 · Esc** / **Close · Esc** 旁）内置紧凑的 **`EN / 中文`** 按钮，点击即可切换组件语言并同步向 `window` 派发 `openscholar:langchange` 事件，驱动宿主站点联动更新。

---

## 检查抽屉四大核心面板

点击 `<agent-web-beacon>` 状态徽章即可展开支持键盘导航的侧滑抽屉（按 `Escape` 或点击 **关闭 · Esc** 自动将焦点归还至触发按钮），内置四大检查分区：

1. **1. 网络拓扑（Network Topology）** — 展示站点品牌（`brand`）、网络标识（`name`）、入口智能体（`front_man`）、内部专家子智能体与跨源远程伙伴站网络 URL（直接解析自 `<network>.network.json`）、默认推理路由与模型、步数上限（`max_steps`）以及 CRUSE 支持状态。
2. **2. 安全门禁（Capabilities & Safety Gates）** — 列出 `actions.agentTools` 页面工具，主动探测 `./bridge/agent-manifest.json` 以验证跨源动作桥接是否已就绪（区分共享动作模块或零共享动作纯指令模式），并清晰说明 `read`（只读无副作用）、`write`（可逆状态变更）与 `irreversible`（强制人工确认门禁）三级安全语义。
3. **3. 跨域自检（CORS & Discovery Self-Test）** — 打开抽屉时自动检测（并可通过 **运行跨域与发现文件实时自检** 按钮随时重跑）`agent-manifest.json`、`<network>.network.json`、`links.json`、`agent-mcp.json`、`.well-known/nsdeploy.json`、`.well-known/nsdeploy-agent.json` 及可选的 `.well-known/agent-card.json`，逐项核验 HTTP 状态码与 `Access-Control-Allow-Origin` 响应头（并针对同源及本地回环场景给出明确说明）。
4. **4. 互联与隐私（Link & Privacy Boundary）** — 自动生成一键可复制的调用方 `agent-manifest.json`（`allowed_peers` + `peer_policy`）与 `<network>.hocon`（`link_labels` + `tools`）配置片段，方便其他开放智能体网络开发者在数秒内与本站建立受控联邦协作；同时集中展示 `peer_policy.mode` 与 `sly_data` 默认拒绝共享、跨源自动剥离脱敏的隐私边界状态。

---

## 编程式 ES Module API（支持浏览器与 Node.js >= 22）

`agent-web-beacon.js` 对自定义元素注册做了严格环境守卫（`typeof customElements !== "undefined" && typeof HTMLElement !== "undefined"`），无需任何 DOM polyfill 即可在 Node.js 测试套件与 CI 脚本中直接导入使用：

```js
import {
  parseManifestSummary,
  evaluateMvpReadiness,
  buildPeerLinkSnippet,
  probeArtifactHeaders,
  resolveBeaconLang,
} from "./agent-web-beacon.js";

const summary = parseManifestSummary(manifestJson, networkJson, {
  slyFields: "manuscriptPrivateDraft,reviewerConfidentialNotes",
});

const readiness = evaluateMvpReadiness(summary);
// -> { ready: true, status: "ready", topology: "multi-agent", isPeerPolicyClosed: true, ... }

const snippet = buildPeerLinkSnippet(summary, {
  baseUrl: "https://citeaudit-mesh.pages.dev/",
  lang: "zh-CN",
});
// -> { origin, networkUrl, toolName, manifestSnippet, hoconSnippet, combinedSnippet }

const corsReport = await probeArtifactHeaders("https://citeaudit-mesh.pages.dev/agent-manifest.json");
// -> { ok: true, allCorsCompliant: true, artifacts: [...], summary: { ... } }
```

---

## 安全与隐私保障

- **零遥测追踪、零第三方请求**：`<agent-web-beacon>` 绝不连接任何外部统计服务、CDN、字体源或模型路由，所有 `fetch()` 请求严格限定在当前清单所属站点目录内（`.`、`./bridge/`、`./.well-known/`）。
- **仅读取公开静态发现文件**：仅读取站点公开的智能体发现清单（`agent-manifest.json`、`<network>.network.json`、`links.json`、`agent-mcp.json`、`.well-known/*` 与 `./bridge/agent-manifest.json`），绝不读取 Cookie、`localStorage`、访客 BYOK API 密钥或表单输入内容。
- **100% 兼容 Trusted Types 与防 XSS**：全程仅使用标准 DOM 创建 API（`document.createElement` + `textContent`），零 `innerHTML` 赋值，原生兼容严格的 `require-trusted-types-for 'script'` 内容安全策略（CSP）。
- **隔离的 Shadow DOM 样式封装**：组件样式完全封装在 Shadow DOM 内部，既不会污染宿主站点样式，也不会被外部 CSS 框架覆盖。
