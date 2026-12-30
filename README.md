# AI Navigator · AI 工具导航

在 17 个分类中检索、收藏和对比 AI 工具。当前随仓库提供的目录包含 404 款工具，热门榜去重后有 27 款。目录显示的是收录时的信息，当前功能与价格请以工具官网为准。

[打开在线导航](https://fadacai.ai.studio/navigator.html) · [对比三款写作工具](https://fadacai.ai.studio/navigator.html#/compare?ids=8204,6242,22626) · [查看 AI 快讯](https://fadacai.ai.studio/navigator.html#/news)

## 静态版

在线导航使用单文件静态版。无需登录、模型密钥或 Python 服务，支持分类浏览、多词检索、本地收藏、工具对比和快讯。桌面端使用左侧栏，移动端从左上角打开分类菜单。收藏保存在浏览器中。分享链接使用哈希路由，无需服务器重写路径。

在 macOS 或 Linux 上安装 Node.js 20+、npm 和 Python 3 后，从仓库根目录运行以下命令。

```bash
npm ci --prefix frontend
python3 static/build.py
python3 static/test_release.py -v
python3 -m http.server 8714 --bind 127.0.0.1 --directory static/release
```

打开[静态预览](http://127.0.0.1:8714/navigator.html)。发布时将 `static/release/navigator.html` 放到网站的公开目录，或使用 `static/navigator-only.zip` 中的 `public/navigator.html`。只需部署这一个文件。顶部实验室链接和快讯中的日报链接分别指向宿主站的 `/` 和 `/daily.html`。迁移到其他域名时请在 `static/main.tsx` 和 `static/build.py` 中调整这些链接及 canonical 地址。

静态构建读取 `backend/data.json` 和 `static/news.json`。快讯按整理日期从新到旧排列，同一期的条目放在一起。更新后需要重新构建和发布。工具图标采用本地文字标记。构建输出、临时目录及依赖均不入库。

## 本地运行

需要 Node.js 20 或更高版本、npm、Python 3.8+。在仓库根目录执行以下命令。

```bash
npm ci --prefix frontend
./start.sh
```

打开 [本机首页](http://127.0.0.1:5174/)。按 Ctrl+C 关闭本次启动的服务。脚本需要 Bash，如果端口被占用会提示并退出。也可以在两个终端分别运行以下命令。

```bash
python3 backend/server.py
npm run dev --prefix frontend -- --host 127.0.0.1
```

前端使用 React、TypeScript 和 Vite，通过开发代理请求本机 3001 端口的 Python 服务。基础目录、收藏和对比不需要 API 密钥。首页使用仓库快照，GitHub 和快讯独立页面可选装 `requests` 和 `beautifulsoup4` 获取更新，抓取失败时回退到快照。

AI 推荐、反向解析、成本评估和脚手架生成需要另外配置模型。调用可能产生费用。模型配置写入本地 `backend/llm_config.json`，仅适合本机单用户开发，勿公开暴露服务或提交密钥。

## 使用示例

- [多词搜索](http://127.0.0.1:5174/tools?search=蛙蛙%20写作) 支持工具名、分类、简介和标签。空格分隔的词需要全部命中，可以继续按分类、热门或收藏缩小范围。
- 点击卡片上的书签图标保存工具。在[我的收藏](http://127.0.0.1:5174/tools?filter=saved)中可再次筛选。收藏只存放在当前浏览器，不会上传。
- 点击分栏图标，跨分类选取 2 至 3 款工具。在底部打开[工具对比](http://127.0.0.1:5174/compare?ids=8204,6242,22626)，查看分类、标签、功能和官网。复制的链接只含所选工具 ID。其他人需能访问同一服务，本机地址仅适用于本机。

## 目录 API

所有接口返回 JSON，成功时包含 `success` 和 `data`，失败时包含 `success` 和 `message`。

| GET 路径 | 行为 |
| --- | --- |
| `/api/home?snapshot=1` | 首页分类、热门、资讯、项目和统计。省略 snapshot 时尝试更新资讯与项目 |
| `/api/categories` | 列出分类及工具 |
| `/api/category?slug=7` | 支持分类 ID、slug 或名称 |
| `/api/tools?category=7&filter=hot&keyword=写作` | 三个条件均可省略，默认列出全部工具 |
| `/api/search?keyword=写作` | 同一套匹配规则，空关键词返回空列表 |
| `/api/tool?id=8204` | 工具详情。兼容可确定对应关系的热门旧 ID，不存在时返回 404 |
| `/api/hot-tools` | 去重后的热门榜，保留首次出现的排名 |

## 验证

```bash
python3 -m unittest discover -s backend -v
npm run build --prefix frontend
```

后端测试通过临时回环端口验证接口，无需启动开发服务器。详见[工具发现与选型需求及验收用例](docs/catalog.md)。

## 许可范围

本仓库中由项目作者拥有版权的源代码、测试和构建脚本采用 [MIT 许可证](LICENSE)。

本项目的 MIT 授权不覆盖第三方数据、素材和依赖。包括 `backend/data.json`、`backend/scraped_sites.json`、`static/news.json` 中收录的第三方内容，以及截图中出现的第三方标识、图像和文字。构建产物中嵌入的这些内容仍受各自的许可或使用条款约束。第三方软件包沿用各自的许可证。
