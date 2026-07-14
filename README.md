# Douyin Download Extension

这是一个用于二次开发 Chrome 扩展的本地工程骨架，当前已经把原扩展的 `options` 页面按 1:1 资源结构接入到工程里。

## 技术栈

- Vite
- React 18
- TypeScript
- Chrome Extension Manifest V3
- CRXJS Vite Plugin

## 已包含内容

- 原扩展 `options.html` 及其依赖的 `chunks/`、`assets/`、`_locales/` 资源
- `dev-options.html` 对应之前搭好的 React 调试设置页
- `popup.html` 对应的弹窗页
- `src/background/index.ts` 服务工作线程
- `src/content/index.ts` 内容脚本注入点
- `src/shared/storage.ts` 扩展设置读写封装

## 开发方式

```bash
npm install
npm run dev
```

或构建正式包：

```bash
npm install
npm run build
```

然后在 Chrome 的扩展管理页打开“开发者模式”，加载 `dist/` 目录。

默认的扩展设置页现在会打开原扩展样式的 `options.html`。如果你想继续看我们自己的 React 调试页，可以直接访问扩展内的 `dev-options.html`。

## 当前默认约定

- 当前工程里的 `options` 页使用的是从本机已安装扩展 `2.0.9_0` 提取出来的原始前端资源。
- 这是“静态资源级别”的 1:1 接入，优先保证页面结构、交互和文案完全一致。
- 下一步如果你要继续做可维护化改造，我可以再把这套压缩后的前端逐块还原成源码结构。
