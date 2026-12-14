# 拾句 · PaperLines

拾句是一个中文界面的论文摘录工具。读论文时，记下值得借鉴的原句、出处和批注。写作时，按「摘要」「研究背景」「方法描述」等分类找回它们。

**[下载离线版 PaperLines.html](https://github.com/Dihero888/PaperLines/raw/refs/heads/main/download/PaperLines.html)**　·　[查看源码](app/)　·　[反馈问题](https://github.com/Dihero888/PaperLines/issues)

![拾句主界面，展示写作分类、每日回顾和带有高亮短语的示例卡片](docs/preview.png)

## 三步开始使用

1. 将上方的 HTML 文件保存到电脑，用浏览器打开。如果浏览器显示了源代码，请进入 [文件页](download/PaperLines.html) 点击右上角的 **Download raw file**。也可以下载整个仓库并解压，打开 `download/PaperLines.html`。
2. 点「添加摘录」或按 `N`，粘贴原句即可保存。首次打开时看到的论文和原句均为虚构示例，保存第一条个人摘录后会自动隐藏。
3. 点「数据与备份」下载 JSON 备份。换设备时，打开同一个版本或新版拾句，选择「从备份导入」，再确认合并。

离线版无需安装、注册或联网。建议使用近期版本的桌面浏览器。手机上的文件预览器可能无法运行本地 HTML。

## 从阅读到写作

| 使用场景 | 操作 |
| --- | --- |
| 从 PDF 摘录 | 点「整理换行」合并分行，核对原文中的连字符、公式和专有名词。选中一个短语，点「划重点」。 |
| 标记出处 | 记录论文标题、作者与年份、页码或章节、DOI 或网址。已有论文可复用来源信息。 |
| 整理句式 | 可选摘要、研究背景、相关工作、方法描述、实验结果、讨论分析、总结展望，也可自定义分类、添加标签和批注。 |
| 查找和回顾 | 按 `/` 搜索原句、论文、作者或批注。还可按标签筛选、查看论文索引、收藏、切换列表与卡片视图。 |
| 导出 | 支持单条、当前筛选结果或全部摘录。Markdown 便于编辑，PDF 可直接下载图像版。需要选择或搜索文字时，可用「打印 / 另存为 PDF」。 |
| 恢复误删 | 从回收站恢复。彻底删除前请确认已有备份。 |

整理表达时建议保留上下文，引用原句时请标明出处。

## 数据保存在哪里？

**离线版把修改保存在当前浏览器的 IndexedDB 中。** 它不会自动改写你下载的 HTML，也不会将摘录上传到 GitHub。清理浏览器数据、使用隐私窗口、移动文件或更换设备可能导致原记录不可见。

- **JSON 备份**包含个人摘录、批注、分类、标签和回收站。导入时跳过内容相同的记录，保留有差异的版本。
- **随身版 HTML**将网页与下载时的个人数据保存在一个文件中。之后有新修改，请重新下载。建议定期保留一份独立备份。
- 这两种文件都含有明文个人内容。请勿将它们提交到公开仓库，反馈问题时也请隐去个人信息和未发表内容。

## 从源码构建

需要 Node.js 22.13 或更高版本和 npm。只运行离线版时无需执行这些命令。

```sh
git clone https://github.com/Dihero888/PaperLines.git
cd PaperLines
npm ci
npm run typecheck
npm run build:offline
```

完成后打开 `download/PaperLines.html`。离线版由 `scripts/make-portable.mjs` 从 React 组件和样式生成，更新时请先修改源码再构建。

<details>
<summary>开发可选的账号同步功能</summary>

仓库包含使用 Vinext、Cloudflare Workers 和 D1 的同步服务代码。运行离线版不需要这套服务。若要在本机开发同步功能，请先按上面的步骤安装依赖，再运行以下命令。

```sh
npm run build
# 仅在首次创建本地测试数据库时执行下一行
npm run db:init
npm run dev
```

访问 [本地模拟登录入口](http://127.0.0.1:5173/signin-with-chatgpt?return_to=/)。开发环境使用独立测试账号和本地数据库。不要把本地开发服务器暴露到公网。

线上部署需自行配置可信的身份验证、D1 绑定 `DB` 和 `drizzle/` 下的迁移。接口依赖由可信代理写入的 `oai-authenticated-user-id`。代理应清除客户端提交的身份头，并禁止绕过代理直接访问服务。仓库只提供不含站点标识的示例配置，真实托管配置保留在本机。

</details>

## 项目结构

| 路径 | 内容 |
| --- | --- |
| [app/](app/) | 页面、编辑器、插画、样式和同步接口 |
| [lib/](lib/) | 数据模型、离线存储、同步和导出 |
| [scripts/](scripts/) | 构建与本地开发脚本 |
| [drizzle/](drizzle/) | 数据库迁移 |
| [download/](download/) | 可直接打开的单文件离线版 |

## 反馈与许可

欢迎通过 [Issues](https://github.com/Dihero888/PaperLines/issues) 提交使用反馈，附上浏览器、操作步骤和预期结果，方便复现。

项目源码公开，暂未添加项目许可证。第三方组件保留各自的许可声明，离线文件内附 React、React DOM、Scheduler 和 Lucide 的声明。
