# AI Navigator · AI 工具导航

在 17 个分类中检索、收藏和对比 AI 工具。当前随仓库提供的目录包含 404 款工具，热门榜去重后有 27 款。目录来自 [AI 工具集](https://ai-bot.cn/)，显示的是收录时的信息，当前功能与价格请以工具官网为准。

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
