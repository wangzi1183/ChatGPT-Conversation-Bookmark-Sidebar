# ChatGPT Conversation Bookmark Sidebar

这是一个基于 Manifest V3 的 Microsoft Edge 扩展项目，已经整理成适合直接发布到 GitHub 的仓库结构。

它会在 ChatGPT 对话页面右侧注入一个可折叠的书签侧栏，按轮次展示“我的提问 + GPT 回复”的缩略摘要，并支持快速跳转到对应位置。

## 功能特性

- 自动识别 ChatGPT 对话轮次
- 侧栏展示问题摘要与回复摘要
- 点击侧栏项平滑滚动到对应位置
- 当前视口轮次自动高亮
- 新消息、流式回复、会话切换时自动刷新
- 无需构建，直接以解压扩展方式加载

## 项目结构

```text
.
├─ manifest.json
├─ README.md
├─ .editorconfig
├─ .gitattributes
├─ .gitignore
└─ src
   └─ content
      ├─ debug.js
      ├─ index.js
      ├─ message-extractor.js
      ├─ page-sync.js
      ├─ scroll-manager.js
      └─ sidebar-renderer.js
```

## 本地加载

1. 打开 `edge://extensions/`
2. 开启右上角“开发人员模式”
3. 点击“加载解压缩的扩展”
4. 选择当前项目根目录

加载成功后，打开或刷新 ChatGPT 对话页即可看到右侧书签侧栏。
