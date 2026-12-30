# 架构说明

《葵花宝典》对读者依然是一本零依赖、零外部请求的单文件离线交互书（根目录 `index.html`）；对维护者，它使用纯 Node 24 ESM 从 `src/` 确定性生成 `index.html`，确保内容数据、样式与脚本可维护且不漂移。

## 工程组织

| 路径 | 职责 |
| --- | --- |
| `src/data/book.json` | 书名、元数据、四卷定义、五张趋势卡与六条权威按语 |
| `src/data/masters/*.json` | 四卷共 25 位宗师、81 式秘技的单一真源（SSOT） |
| `src/data/en/` | 与主数据一一对应的英文编辑语料（封面、目录、趋势、名家按语、25 位宗师简介/原则/引语及 81 式标题与编者注） |
| `src/styles/{tokens,base,directory,interactive,responsive}.css` | 令牌、纸本与封面、目录与趋势板、交互组件、响应式与打印 |
| `src/scripts/{utils,lang,copy,router,search,aids}.js` | 坐标滚动工具、默认语言切换、事件委托复制、路由与深链、检索弹层、阅读辅助 |
| `src/template.mjs` | 纯函数 `renderBook(rootDir)`，自动计算卷统计、中文大写印章、近三月标记与 `lang-tag` |
| `fonts/`、`licenses.html` | 自托管 `STIX Two Text` 与 `LXGW Neo ZhiSong` 子集 WOFF2、`charset.txt`、协议全文及 IPA 原始字体切换页 |
| `scripts/subset-fonts.mjs` | 基于 `uvx fonttools[woff]` 按本书实际用字重新生成 `lxgw-neo-zhisong-400.woff2` 与 `charset.txt` |
| `scripts/build.mjs` | 生成 `index.html`；`--check` 校验成品与 `src/` 逐字节一致 |
| `scripts/preview.mjs` | 复用 `tests/lib/cdp.mjs` 生成 1280×800 封面、名录页与人物页预览图 |
| `tests/lib/cdp.mjs` | 零依赖 Chrome DevTools Protocol 公共会话封装 |

运行时 `index.html` 仍将全部 CSS 与 JS 内联为单个 IIFE，无构建产物目录、无 npm 依赖、无外链字体或脚本。

## 内容模型

- **27 个 `leaf`**：1 张封面（`#cover`）、1 张独立宗师名录（`#directory`，`.editorial-leaf`）与 25 张人物页（`.master-leaf`，`#theo` 等）。
- **25 位宗师、81 式秘技**。人物页以 `data-page`、`data-title`、`data-progress` 和 `aria-labelledby` 接入导航；路由支持封面、`#directory`、人物 ID 与 `#prompt-*` 单招深链。
- **67 式属于近三月窗口**（构建时按发布日期 `>= 2026-09-27` 渲染 `.prompt-recent`）；**全部 81 张卡**在 `.prompt-foot` 右侧单行显示 `.prompt-signal`（64 张带 X/GitHub 公开快照，17 张标明来源平台无公开计数）；**54 条 `.prompt-note`** 写明归属、依赖与限制，另有 1 条 Tibo 额度警告。
- **四卷映射**：工程交付（6 位 23 式）、上下文与验证（6 位 21 式）、产品与协作（6 位 14 式）、知识与表达（7 位 23 式）。
- **人物页结构**：`.folio-line` → `.master-head`（印章、姓名、账号、身份、心法）→ `.master-dossier`（流派与式数、两段深描、三条原则、可选引语）→ 招式目录（≥2 式时出现，共 16 页 72 项，桌面带左右滑动按钮与滚轮横滑，移动端支持触控横滑）→ `.moves` 中的 `.prompt` 卡。卡内顺序为粘性 `.prompt-head`、双语正文（带 `.lang-tag` 原文/译文标识）、超长卡 `.prompt-fold-bar`、可选警告/编者注、单行 `.prompt-foot`。

## 样式与视觉中心对齐

- 根变量集中在 `src/styles/tokens.css`：`--lacquer`/`--lacquer-deep` 为封面深绛红漆面，`--gold` 系列为鎏金，`--paper`/`--sheet` 为宣纸，`--cinnabar` 为朱砂印章，`--ink` 为墨色；字体采用同源 `./fonts/` 自托管 `STIX Two Text`（正体/斜体，`font-display: fallback`、`size-adjust: 108%`、`ascent-override: 86%`、`descent-override: 22%`、`line-gap-override: 0%`）与 `LXGW Neo ZhiSong` 子集（`font-display: fallback`、`size-adjust: 95%`、`ascent-override: 95%`、`descent-override: 19%`、`line-gap-override: 0%`），仅预加载高频两份 WOFF2（`stix-two-text-latin.woff2` 与 `lxgw-neo-zhisong-400.woff2`），并配套度量匹配的本地回退字面 `"STIX Fallback"`（400/700）与 `"LXGW Fallback"`（400）消除刷新与弱网加载时的字体跳变。`--font-cjk` 与 `--font-english` 分离，切换英文时在 `html[lang="en"]` 上覆盖 `--font-serif: var(--font-english)`，`html[data-font-source="ipa"]` 切回本机 `IPAexMincho` / `IPAmjMincho`。`licenses.html` 的全部 6 条 `@font-face` 声明由 `tests/book.test.mjs` 强制与 `src/styles/tokens.css` 一致。
- `.book` 外壳改用两行 CSS Grid（`grid-template-rows: minmax(0, 1fr) minmax(62px, auto)`，移动端 `64px`）预先为底部 `.book-bar` 预留高度，防止单文件流式解析时封面先撑满视口再上跳。`<head>` 内联脚本在首帧前恢复 `font-source`、`lang` 与内页路由标记（`data-pending-lang` / `data-initial-route`），并在 `lang.js` 与 `router.js` 首屏渲染后立即清除，消除英文模式或深链刷新时的封面与语言闪切。
- `.book-bar` 使用三列 CSS Grid（`minmax(0, 1fr) auto minmax(0, 1fr)`）确保中间进度指示器与「目录 · 检索」链接精确位于页面水平中轴；左侧 `.bar-start` 固定将「首页」（`#home-page`）锚定在最外侧，内侧放「上一页」（目录页隐藏 `#prev-page` 避免双返封面按钮）；右侧 `.bar-end` 对称地将翻页按钮 `#next-page` 置于内侧，固定宽度的 `[ 中 | EN ]` 分段切换控件（`lang.js` 以纯文本/属性方式替换 `[data-en*]`，联动双语栏次序、复制菜单首项、检索摘要、标签页与打印布局）锚定在最右边缘，全书 27 页翻页时不发生横跳。封面底栏仅保留最右的语言切换。封面将主按钮「开卷研读」（`Open Book`）置于金色焦点中轴，左右外侧「宗师名录」与「检索全书」等宽对称（桌面中文 `124px` / 英文 `132px`）。
- `.cover-frame` 采用上下对称内边距；带 `letter-spacing` 的封面标题、副题、说明行与按钮通过对称 `padding-left` 补偿末字字距，消除光学右偏或左偏。
- `.prompt-head` 使用 `align-items: center` 与粘性吸顶（`position: sticky; top: 0`）；`.master-creed` 采用 `flex` 悬挂排布将 `.creed-tag` 锁在第一行中轴；中英双语徽章与按钮（`.creed-tag`、`.prompt-no`、`.prompt-recent`、`.lang-tag`、`.warning-label`、`.page-btn`、`.lang-opt`）均直接依赖配平后的 `@font-face` 行高度量与上下对称 `0` 内边距完成 `inline-flex` 居中，不再堆叠局部 `padding-top` 或 `top` 偏移补丁；`.move-jump` 使用 `line-height: 1.4` 防止西文下伸笔画在省略截断时被裁切；`.moves-nav`、`.directory-group-head` 与 `.search-bar` 均采用 `align-items: center`。
- 手机端底栏链接使用 `text-decoration: underline; text-underline-offset: 3px;` 代替 `border-bottom`，保证 44px 触控热区下划线依然紧贴文字；`.prompt-foot a` 同样改用 `text-decoration: underline` 避免单边边框引发的垂直位移。
- 所有滚动容器通过 `scrollbar-width: none !important` 与 `::-webkit-scrollbar` 隐藏滚动条，保留完整滚轮、触控、键盘与程序化滚动；`.moves-nav-list` 在溢出侧通过 `mask-image` 提供边缘渐隐提示，桌面端自动显示左右 `.moves-nav-arrow` 滑动按钮并支持滚轮转横向滚动。
- 窄栏 `.trend-card p` 使用左对齐避免英文长词撑出空白缝隙，`.trend-card h4` 使用 `text-wrap: balance`。

## 导航与路由

- `showPage(id, options)` 是唯一切页入口，切页后将焦点落在 `.page-scroll`（全部 27 个均带 `tabindex="-1"`），确保键盘翻页后可立即用 `PageDown`、`ArrowDown` 或 `Space` 滚动正文。
- `scrollElementIntoView(targetEl, offset)` 通过累加 `offsetParent` 计算滚动偏移，不受 3D `rotateY` 翻页动画影响，用于检索直达、页内招式跳转、封面卷卡跳转与 `#prompt-*` 深链。
- `openPrompt(promptId)` 与初始/`popstate` 路由支持 `#prompt-*` 单招直达；无效 hash（含已移除人物）回退 `#cover` 并 `replaceState`。
- `popstate` 同步关闭可能打开的 `#search-layer`，避免浏览器后退时背景持续处于 `inert` 状态。
- `#back-top` 在除封面外的全部可滚动页面（含 `#directory` 与人物页）滚动超过 520px 后出现。

## 双语文案、折叠与复制

- 超长招式（`foldable: true`，共 5 张）使用纯 CSS `max-height: 620px` + 渐隐遮罩折叠，底部提供 `.prompt-fold-btn` 展开/收起；完整 DOM 始终留在 `.body.zh` 与 `.body.en` 中，折叠态下仍可 100% 完整复制与检索，打印样式自动展开。
- `copy.js` 使用 `#leaves` 事件委托代替每卡独立闭包；打开菜单后若滚动 `.page-scroll` 自动收起，防止离屏菜单静默阻断左右翻页键。
- `blockText()` / `listText()` 采用 Markdown 友好的纯文本输出：无序列表使用 `- `，`prompt-heading-h1/h2/h3` 还原为 `# ` / `## ` / `### `，代码块与列表内粗体/行内元素完整保留。

## 检索弹层

- 内联检索脚本从 `.master-leaf` 与 `#directory` 动态建立索引，覆盖宗师全名、目录常用名（如 `Tibo`、`steipete`、`Dex`、`poteto`）、handle、身份、心法、招式标题、日期、中英正文与编者注。
- 命中摘要按匹配字段定位窗口并使用安全的 DOM `<mark class="search-hit">` 高亮；支持 `/` 唤起、`Enter` 直达首条、`ArrowDown`/`ArrowUp`/`Home`/`End` 列表导航、`Tab`/`Shift+Tab` 焦点循环、`Esc` 关闭并归还焦点，且输入框聚焦时保留左右键光标移动。

## 验证与发布

- `.github/workflows/deploy.yml` 依次运行 `node scripts/build.mjs --check` 与 `node --test tests/*.test.mjs`，通过后将 `index.html`、`favicon.svg`、`licenses.html`、`fonts/*`、`LICENSE`、`NOTICE`、`.nojekyll`、`docs/preview*.jpg` 与 `docs/sources.md` 复制到 `_site/` 并发布至 GitHub Pages。
- `tests/book.test.mjs` 校验 `renderBook()` 与提交的 `index.html` 逐字节一致、全部内容/样式/归属契约；`tests/release.test.mjs` 校验版本、双语 README、预览图、工作流与许可；`tests/browser.test.mjs` 基于 `tests/lib/cdp.mjs` 运行真实 Chromium 回归（含 162 次复制逐字比对、键盘滚动、居中精度、81 条单行页脚、深链、检索导航、折叠复制、七档视口与打印）。
- 版本约束：`VERSION`、`package.json`、`index.html` 的 `<meta name="version">`、`CHANGELOG.md` 当前小节与两份 README 保持一致；`_site/` 仅在 CI 生成并被忽略。
