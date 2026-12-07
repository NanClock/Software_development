# 缓缓 · 身心日常（开发中）

公网发布：运行 `npm.cmd run build` 生成静态站点。已配置 GitHub Pages 发布工作流；仓库所有者需先在 Settings → Pages 中将 Source 设为 GitHub Actions。具体说明及不同用户的数据边界见 [公网部署](docs/PUBLIC-HOSTING.md)。

按 [产品需求](PRD.md) 实现的浏览器本地健康记录与日常规划应用。无需登录，数据保存在当前浏览器 IndexedDB，可选模型直连。

需要 Node.js 24。首次安装 `npm install`，然后运行 `npm start`，浏览器打开 http://127.0.0.1:4173 。后续离线运行只需 `npm start`，不依赖外部字体或 CDN。

新建档案后可载入六类演示样本；“数据与档案”提供补录、CSV/JSON导入和备份恢复；“自主控制”配置可选模型与隐私授权。

验证命令：`npm test`、`npm run test:browser`。浏览器测试使用本机 Microsoft Edge。

当前不是八阶段全量验收完成的交付版本。已验证内容与剩余工作见 [验证记录](docs/VALIDATION.md)，平台迁移契约见 [架构说明](docs/ARCHITECTURE.md)。原有 fruite.txt 保持不变。
