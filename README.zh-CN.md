# OpenScholar Mesh（开放学术智能体联邦网格）

**[English](README.md) | [简体中文](README.zh-CN.md)**

**跨源学术论文实证核查台、机器学习复现基准注册库与 `<agent-web-beacon>` 社区自检组件**  
*专为 [The Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) 构建 · 完整遵循 [Worldwide Agentic Web MVP Profile 0.3](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) 规范 · 原生支持 `English / 简体中文` 双语切换 · Apache-2.0 开源协议*

> **线上正式部署地址（HTTPS · 免 Key 即用 + BYOK 多智能体跨源联调）**：
> - **Origin A — CiteAudit 学术论文核查台**：[https://citeaudit-mesh.pages.dev/](https://citeaudit-mesh.pages.dev/)（[`.network.json`](https://citeaudit-mesh.pages.dev/citeaudit_network.network.json) · [`agent-manifest.json`](https://citeaudit-mesh.pages.dev/agent-manifest.json)）
> - **Origin B — ReproHub 复现基准注册库**：[https://reprohub-mesh.pages.dev/](https://reprohub-mesh.pages.dev/)（[`.network.json`](https://reprohub-mesh.pages.dev/reprohub_network.network.json) · [`agent-manifest.json`](https://reprohub-mesh.pages.dev/agent-manifest.json)）

---

## 项目简介

当前人工智能与机器学习实证论文在投稿与同行评议中普遍面临三类隐蔽痛点：**幻觉或元数据漂移的 BibTeX 引文**、**实验结果表中的均值/差值（`Δ`）算术错误与错标最优粗体**、以及**被低估或超参不一致的 Baseline 对比**。与此同时，审稿人和作者无法将未发表手稿上传至封闭的中心化 SaaS 平台，开源学术注册库也难以承担高昂的访客大模型推理账单。

**OpenScholar Mesh** 基于开放智能体网络（Open Agentic Web）规范，通过部署在**两个独立域名（Origin）上的纯静态智能体网站**与一个**面向社区开源的零依赖 Web Component** 彻底解决上述问题：

1. **Origin A — CiteAudit 学术论文核查台（`sites/citeaudit/`）**
   - **免 API Key 即时确定性核查工作台**：无需配置任何大模型密钥，访客即可载入 3 组典型 AI 论文核查案例（或粘贴自定义 BibTeX 与 Markdown/JSON 实验表），在浏览器本地完成 DOI 格式与元数据一致性校验（支持实时查询 **CrossRef** 与 **OpenAlex** 公开接口）、行均值与相对 Baseline `Δ` 增益重算、列方向最优值粗体错标检测、随机采样 `±0.00` 零方差异常提示，并可通过浏览器原生 Web Crypto 签发 **SHA-256 核查签章证书**。
   - **双智能体 Neuro SAN 协作网络（`citeaudit_network`）**：入口智能体 `citeaudit_assistant`（`front_man`）负责调用本地 `website_*` 工具、渲染 CRUSE 可视化图表/表单，并将实验方法论审查（随机种子数、误差棒、显著性检验与数据泄漏风险）委派给内部专职智能体 `methodology_reviewer`；在获得访客同意卡片授权后，可跨源调用 `ReproHub` 比对权威基准。
   - **同源隔离的私密草稿仓（`sly_data`）**：未发表手稿原文与审稿私密批注仅保存在本地内存保险箱中，绝不暴露给 `get_audit_state`、跨站 `bridge-actions.js` 或外部伙伴站点。

2. **Origin B — ReproHub 复现基准与算力注册库（`sites/reprohub/`）**
   - **免 API Key 复现基准与算力估算工作台**：收录涵盖视觉（`ImageNet-1K ResNet-50 TorchVision v2`）、大语言模型（`MMLU Llama-3-8B 5-shot`）、网页智能体（`GAIA Validation`）、自然语言理解（`GLUE DeBERTa-v3`）、软件工程（`SWE-bench Verified`）与时间序列（`ETTh1 PatchTST`）的 6 组权威超参配方与常见复现陷阱阈值，并提供精确到美分的 **多随机种子 GPU 显存与云成本计算器**。
   - **双向跨源动作桥接（共享只读 + 独立窗口确认写入）**：通过沙箱 iframe 向所有站点（`"*"`）共享 3 个无状态只读接口（`get_reprohub_state`、`search_baselines`、`estimate_repro_compute`），并仅向 `CiteAudit` 精确域名开放跨站不可逆工单接口 `open_discrepancy_ticket`（`confirmsInWindow: true`）——在 `ReproHub` 自身独立窗口收集报告人联系方式，仅向调用方返回工单编号（`RH-...`），实现跨站个人隐私零回传。

3. **社区共享组件 — `<agent-web-beacon>`（`packages/agent-web-beacon/`）**
   - 零依赖、Shadow DOM 样式隔离的原生 Web Component，任何 Open Agentic Web 开发者只需 **2 行 HTML** 即可嵌入自己的网站：
     ```html
     <script type="module" src="./vendor/agent-web-beacon.js"></script>
     <agent-web-beacon manifest="./agent-manifest.json"></agent-web-beacon>
     ```
   - 点击徽章即可滑出交互式审查抽屉（支持 `EN / 中文` 实时切换），直观展示当前站点的 `agent-manifest.json`、`.network.json` 智能体拓扑、`read`/`write`/`irreversible` 安全分级、CORS 与 `.well-known/` 实时响应头检测、`sly_data` 隐私声明，以及可供其他开发者一键复制的 `.hocon` + `allowed_peers` 互联配置片段。

---

## 系统架构图

```mermaid
flowchart LR
    subgraph OriginA["Origin A: CiteAudit (citeaudit_network)"]
        PageA["免 Key 论文核查工作台\n(BibTeX/DOI + 表格算术 + SHA-256 签章)"]
        FrontA["citeaudit_assistant (入口智能体)"]
        SpecA["methodology_reviewer (方法论专职智能体)"]
        SlyA["本地私密草稿仓 (sly_data)\n跨源零外发"]
        BridgeA["Action Bridge (bridge/)\n开放 2 个公开只读工具 (*)"]
        FrontA -->|单参数文本委派| SpecA
        FrontA <-->|共用 App.page| PageA
    end

    subgraph OriginB["Origin B: ReproHub (reprohub_network)"]
        PageB["权威基准库与多随机种子 GPU 成本工作台"]
        FrontB["reprohub_assistant (入口智能体)"]
        BridgeB["Action Bridge + ticket-window.js\n3 个公开只读 (*) + 1 个独立窗口写入"]
        FrontB <-->|共用 App.page| PageB
    end

    Beacon["<agent-web-beacon>\n2 行代码社区自检抽屉 (双语)"]

    FrontA ==>|"访客同意卡片 (<140 字符)\n沙箱读取 / ReproHub 窗口提单"| BridgeB
    FrontB ==>|"访客同意卡片\n沙箱读取表格核查"| BridgeA
    Beacon -.-> OriginA
    Beacon -.-> OriginB
```

完整技术细节与安全模型请参阅 [`docs/architecture.zh-CN.md`](docs/architecture.zh-CN.md)（英文版：[`docs/architecture.md`](docs/architecture.md)）。

---

## 实机界面截图（支持 `EN | 简体中文` 一键切换）

| CiteAudit 简体中文核查工作台 | ReproHub 简体中文基准与算力工作台 |
| --- | --- |
| ![CiteAudit 中文工作台](docs/screenshots/06-citeaudit-zh-cn.png) | ![ReproHub 中文工作台](docs/screenshots/07-reprohub-zh-cn.png) |

| `<agent-web-beacon>` 滑出式拓扑与 CORS 自检抽屉 | 跨源联邦调用同意卡片（`CiteAudit` → `ReproHub`） |
| --- | --- |
| ![Agent Web Beacon 抽屉](docs/screenshots/03-agent-web-beacon-inspector.png) | ![跨源同意卡片](docs/screenshots/04-cross-origin-consent-and-live-turn.png) |

---

## 快速开始（本地双域名跨源联调）

环境要求：**Node.js 22+**（零第三方 `npm` 依赖，开箱即用）。

### 1. 运行官方规范静态校验与全套自动化测试

```bash
npm run check
npm test
```

- `npm run check`：校验双站 `<agent-web-beacon>` 同步一致性，并对 `CiteAudit` 与 `ReproHub` 执行官方 `build_network.mjs --check`（**0 Error / 0 Warning**）。
- `npm test`：运行全部 4 套自动化测试（`<agent-web-beacon>`、`CiteAudit`、`ReproHub` 与跨源双向联邦测试 `federation.test.mjs`）。

### 2. 在两个独立本地主机名上启动双站点

为避免本地回环测试时不同端口共享 BYOK Cookie（遵循官方 `linking.md` 规范），请在两个终端分别使用 `127.0.0.1:8080` 与 `localhost:8081` 启动服务：

```bash
# 终端 1 — Origin A (CiteAudit) -> http://127.0.0.1:8080/
npm run serve:citeaudit

# 终端 2 — Origin B (ReproHub)  -> http://localhost:8081/
npm run serve:reprohub
```

打开页面后，点击顶部导航栏右侧的 **`EN | 简体中文`** 按钮即可随时切换中英文界面；智能体助手同样支持直接使用简体中文或英文提问。

### 3. 运行官方跨源互操作检测（`check_partner.mjs`）

```bash
node tools/agentify-website/scripts/check_partner.mjs http://localhost:8081/reprohub_network --origin http://127.0.0.1:8080
node tools/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8080/citeaudit_network --origin http://localhost:8081
```

---

## 生产环境 HTTPS 部署（Cloudflare Pages）

1. 使用内置脚本将双站伙伴链接切换为线上 HTTPS 域名并自动重新编译网络产物：
   ```bash
   node tools/switch-origins.mjs prod https://<citeaudit项目名>.pages.dev https://<reprohub项目名>.pages.dev
   npm run check
   ```
2. 在 Cloudflare Pages 创建两个免费静态项目连接本仓库：
   - **项目 1（CiteAudit）**：Root directory = `sites/citeaudit`，构建命令留空，输出目录 `.`
   - **项目 2（ReproHub）**：Root directory = `sites/reprohub`，构建命令留空，输出目录 `.`
   - 各站点根目录下的 `_headers` 会自动为公开智能体与发现文件配置 `Access-Control-Allow-Origin: *` 以及 `sandbox-worker.js` 严格 CSP 策略。

*(如需切回本地开发模式，随时运行 `node tools/switch-origins.mjs local` 即可。)*

---

## 开源许可与 AI 辅助研发声明

本项目由单人参赛者主导构思、架构决策、测试核验与实机演示，研发过程采用 Google Gemini 编程智能体结合官方 `agentify-website` 技能与校验工具协同构建，并以 [Apache License 2.0](LICENSE) 开源发布。
