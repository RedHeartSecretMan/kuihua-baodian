<h1 align="center">葵花宝典 · Kuihua Baodian</h1>

<p align="center"><b>一本可离线阅读的交互式 AI Prompt 选集。</b></p>

<p align="center">
  <a href="https://redheartsecretman.github.io/kuihua-baodian/">在线研读</a> ·
  <a href="https://github.com/RedHeartSecretMan/kuihua-baodian">GitHub</a> ·
  <a href="README.en.md">English</a> ·
  <a href="docs/sources.md">来源与校勘</a>
</p>

<p align="center">
  <a href="https://redheartsecretman.github.io/kuihua-baodian/"><img src="docs/preview.jpg" alt="《葵花宝典》漆红封面与四卷导览" width="800"></a>
</p>

《葵花宝典》是一本可在浏览器直接离线阅读的交互式 AI Prompt 选集，收录 **25 位宗师、81 式秘技**（其中 **67 式**发布于 2026-09-27 至 2026-12-27）。从深绛红漆面封面进入，经四卷「宗师名录」按主题寻人，再一页一位细读人物深描、心法要点与中英对照原文，逐式一键复制。

## 这本书有什么

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://redheartsecretman.github.io/kuihua-baodian/#directory"><img src="docs/preview-zh-CN.jpg" alt="《葵花宝典》宗师名录页：四卷分组与二十五位宗师的名录" width="100%"></a><br>
      <sub><b>宗师名录页</b> · 四卷分组、25 位宗师与全库检索</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://redheartsecretman.github.io/kuihua-baodian/#theo"><img src="docs/preview-master.jpg" alt="《葵花宝典》宗师人物页：招式目录、中英对照招式卡与单行数据页脚" width="100%"></a><br>
      <sub><b>宗师人物页</b> · 招式目录、中英对照与逐语复制</sub>
    </td>
  </tr>
</table>

- **一页一位宗师（25 页）**：朱砂印章、账号与身份、一句入页心法、两段人物深描与三条核心原则，串联该宗师的全部代表招式。
- **81 式中英对照，162 项纯净复制与全站双语切换**：中文与 English 各自独立复制，只输出选中语言的正文并保留标题、列表与强调格式，不混入日期、热度或编者注；底栏提供 `[ 中 | EN ]` 默认语言切换，默认中文为主，切换英文后整本书（封面、目录、25 位宗师简介/原则/引语、81 式标题与编者注、底栏、检索弹层、复制反馈及标签页）同步切换为英文为主、中文为次，并本地记忆偏好。5 张超长招式默认折叠，折叠态下仍可完整复制全文。
- **四卷主题与名录导览**：按工程交付、上下文与验证、产品与协作、知识与表达分卷；「宗师名录」页汇聚近三月五股实践风向与六条权威按语（取自 Anthropic、OpenAI、Google DeepMind、Microsoft Research、Ethan Mollick 与 Simon Willison）。
- **来源与边界可回查**：67 式带「近三月」标记，全部 81 式在页脚单行展示原始日期、原帖链接与公开数据快照（无公开计数平台如实注明），54 条编者注交代改编脉络、协作署名、工具依赖与适用前提。
- **全库检索与页内直达**：封面、名录与底栏均可打开单行命令式检索栏（快捷键 `/`），覆盖中英姓名、常用名、账号、心法、编者注与双语正文并高亮命中片段；多招宗师页（≥ 2 式，共 16 页）配「招式目录」横滑栏，底栏左侧常驻「首页」直达封面，并支持 `#prompt-*` 单招深链。
- **同源离线字体，适配多端与打印**：自托管 `STIX Two Text` 与按书裁切的 `LXGW Neo ZhiSong` 子集（共 3 份 WOFF2，约 332 KB），零第三方运行时请求，跨 macOS / Windows / Linux 保持中西文基线与数字高度一致；目录页脚提供 `许可`（`licenses.html`）可查看字体协议并切换本机原始 IPA 字体。手机端主要按钮满足 44px 触控高度，打印自动展开全部 27 页。

## 四卷 · 25 位宗师

| 卷 | 宗师 | 式数 |
| --- | --- | ---: |
| 壹 · 工程交付 | Theo、steipete、DHH、Addy Osmani、Bruno Volpato、Emil Kowalski | 23 |
| 贰 · 上下文与验证 | poteto、Tibo、Dex Horthy、Matt Pocock、Vox、Steve Ruiz | 21 |
| 叁 · 产品与协作 | Boris Cherny、Cat Wu、Thariq、Corey Ganim、David Attias、Riley Brown | 14 |
| 肆 · 知识与表达 | Andrej Karpathy、数字生命卡兹克、Ethan Mollick、宝玉、歸藏、Jane Street、Alex Albert | 23 |

每式按原始语言呈现，另一侧为参考译文或译校；完整来源链接、公开数据快照、归属说明与使用边界见每张招式卡页脚及 [`docs/sources.md`](docs/sources.md)。

## 快速开始

无需安装依赖或构建，直接双击根目录 `index.html` 即可阅读。如需通过本地 HTTP 服务打开：

```bash
python3 -m http.server 4173
```

随后访问 <http://localhost:4173/>。

## 文件说明

| 路径 | 职责 |
| --- | --- |
| `index.html` | 生成后的完整单文件交互书，内联全部样式、结构、脚本与内容 |
| `src/` | 单一真源数据（`src/data/`，含英文语料 `src/data/en/`）、模块化样式（`src/styles/`）、交互脚本（`src/scripts/`）与模板（`src/template.mjs`） |
| `fonts/` | 自托管 `STIX Two Text`、`LXGW Neo ZhiSong` 子集 WOFF2、`charset.txt` 与字体许可全文 |
| `licenses.html` | 字体与代码许可说明页，含 IPA 原始字体（`IPAexMincho` / `IPAmjMincho`）切换开关 |
| `scripts/` | 构建与一致性校验（`build.mjs`）、预览图生成（`preview.mjs`）及字体子集脚本（`subset-fonts.mjs`） |
| `package.json` | 常用命令入口（`build`、`build:check`、`preview`、`test`） |
| `favicon.svg` | 与封面葵花徽记呼应的漆红金字图标 |
| `docs/architecture.md` | 工程组织、页面模型、路由、检索、复制逻辑与发布约束 |
| `docs/sources.md` | 全书 25 位宗师、81 式秘技的来源、公开数据快照与归属说明 |
| `docs/preview.jpg`、`docs/preview-zh-CN.jpg`、`docs/preview-master.jpg` | 封面、宗师名录页与人物招式页预览图（1280×800） |
| `tests/lib/cdp.mjs` | 零依赖 Chrome CDP 公共会话封装（供浏览器测试与预览脚本复用） |
| `tests/book.test.mjs` | 静态内容契约：构建一致性、27 页、25 位、81 式与样式约束 |
| `tests/release.test.mjs` | 发布契约：版本、文档、预览图顺序、来源索引完整性、工作流与许可 |
| `tests/browser.test.mjs` | 可选的真实 Chromium 回归：复制、检索、对齐精度、单行页脚、深链、折叠与打印 |
| `.github/workflows/deploy.yml` | 测试、构建 `_site/` 并发布至 GitHub Pages |
| `CHANGELOG.md`、`VERSION` | 更新记录与当前版本号 |
| `LICENSE`、`NOTICE` | 代码许可与第三方原文、原创编辑内容的权属边界 |

更细的页面结构、事件流与发布契约见 [`docs/architecture.md`](docs/architecture.md)。

## 验证

需要 Node.js 24：

```bash
node scripts/build.mjs --check
node --test tests/book.test.mjs tests/release.test.mjs
node --test tests/browser.test.mjs
git diff --check
```

前两组为零依赖静态契约测试，每次推送都会运行。浏览器回归直接调用系统 Chrome（无 `npm install`），找不到浏览器时自动跳过，可通过 `CHROME_PATH` 指定可执行文件；覆盖 162 项复制逐字比对、键盘导航与焦点循环、无效 hash 回退、7 档视口、触控高度与打印输出。

## 部署

推送 `main` 或手动触发工作流会发布至 <https://redheartsecretman.github.io/kuihua-baodian/>：

```bash
gh workflow run deploy.yml --ref main -R RedHeartSecretMan/kuihua-baodian
```

工作流依次执行三个阶段：

1. **test** — 校验 `index.html` 与 `src/` 一致，并运行静态契约与浏览器回归测试；
2. **build** — 将 `index.html`、`favicon.svg`、`licenses.html`、`fonts/`、`LICENSE`、`NOTICE`、`.nojekyll`、三张预览图与 `docs/sources.md` 复制到 `_site/`；
3. **deploy** — 通过官方 GitHub Pages actions 发布。

## 来源、归属与许可

- **原文与译文**：各作者的英文原文按公开推文、博客、论文或开源仓库录入，中文为参考译文；中文原文的英文为译校。原始链接与日期列在每张招式卡页脚及 [`docs/sources.md`](docs/sources.md)。
- **权利与边界**：本项目与收录作者无隶属关系。原作者保留对原文的权利；中文译文、英文译校、人物深描、编者注与版式属编辑性整理。再分发或商业使用前，请核对原作者授权与来源平台条款。
- **零第三方运行时请求**：页面不请求外部字体、脚本或图片，仅使用同源 `./fonts/` 下的自托管子集字体。

许可范围：

- HTML 结构、CSS、JavaScript、模板、构建脚本、测试与部署配置：[MIT](LICENSE)。
- 第三方 prompt 原文、姓名、账号与引用：权利归原作者，不在 MIT 授权范围内。
- 原创编辑内容、译文、预览图与品牌徽记：见 [`NOTICE`](NOTICE)。

## 版本

当前版本是 **0.1.1**，变更见 [`CHANGELOG.md`](CHANGELOG.md)。
