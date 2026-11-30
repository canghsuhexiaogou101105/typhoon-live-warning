# 台风实况与分级预警网站

面向沿海居民的信息服务项目。目标是在一个清晰、可快速扫读的页面中回答四个核心问题：

- 台风叫什么？
- 台风现在在哪里？
- 台风往哪里走？
- 当前风力有多大？

路径与强度数据自动同步自浙江省台风路径实时发布系统。页面保留蓝、黄、橙、红预警图例，但不会在数据源未提供预警等级时自行推断颜色。

> 本项目定位为官方信息的汇总与可视化平台，不是预警发布机关。实际预警等级、影响范围和避险要求，必须以中央气象台、当地气象部门及属地政府发布的信息为准。

## 当前阶段

已接入浙江省台风路径实时发布系统，并通过 GitHub Actions 每 15 分钟抓取、验证和部署到 GitHub Pages。

## 页面预览

- 在线页面：<https://canghsuhexiaogou101105.github.io/typhoon-live-warning/>
- 直接打开根目录下的 `index.html` 也可浏览。

## 数据更新

```bash
node scripts/fetch-typhoon-data.mjs
node scripts/validate-typhoon-data.mjs
node scripts/build-pages.mjs
```

工作流 `.github/workflows/update-and-deploy.yml` 每 15 分钟运行一次，也会在主分支推送和手动触发时运行。GitHub Actions 的定时调度可能因平台队列产生延迟。

浙江省接口未公开蓝、黄、橙、红预警等级、发布单位和有效期，因此页面只展示源接口原值“官方关注标记”，并引导用户查看官方预警渠道。

## 计划书

- [项目计划书](docs/TYPHOON_LIVE_SITE_PLAN.md)
- [真实数据接入说明](docs/DATA_SOURCE_NOTES.md)

## 仓库结构

```text
.
├── .github/
│   └── workflows/
│       └── update-and-deploy.yml
├── app.js
├── data/
│   ├── typhoon-data.js
│   └── typhoon.json
├── index.html
├── README.md
├── scripts/
│   ├── build-pages.mjs
│   ├── fetch-typhoon-data.mjs
│   └── validate-typhoon-data.mjs
├── styles.css
└── docs/
    ├── DATA_SOURCE_NOTES.md
    └── TYPHOON_LIVE_SITE_PLAN.md
```

## 关键原则

1. 先核实官方来源与使用权限，再开发实时数据能力。
2. 页面必须同时显示数据来源、发布时间和当前新鲜度。
3. 不根据台风风力自行推算或替代官方预警等级。
4. 数据延迟、冲突或中断时明确提示，不把旧数据伪装成实况。
5. 预警颜色同时配合文字、图标和行动建议，避免只靠颜色传达信息。

最后更新:2026-11-30
