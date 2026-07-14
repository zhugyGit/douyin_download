# Douyin Download Extension

这是一个用于 Chrome 扩展的本地工程骨架，用于下载抖音视频和封面的插件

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

### 用户安装方式

1. 从 GitHub Releases 下载 `douyin-download-vX.Y.Z-dist.zip`
2. 解压压缩包
3. 打开 Chrome 扩展管理页：`chrome://extensions/`
4. 打开右上角的`开发者模式`
5. 点击`加载已解压的扩展程序`
6. 选择解压后的扩展目录

### 自动化工作流

项目内已经包含两套 GitHub Actions：

- `.github/workflows/ci.yml`
  用于每次提交自动构建和生成发布产物
- `.github/workflows/release.yml`
  用于在推送 `v*` 标签时自动创建 GitHub Release

## 使用教程

### 1. 安装插件

1. 获取安装包

请选择以下任意一种方式：

### 方式一：直接下载安装包（推荐）

- 前往 [Releases](https://github.com/zhugyGit/douyin_download/releases)
- 下载最新版本的安装包
- 解压后按下方“安装插件”步骤加载使用

### 方式二：本地构建安装包

```bash
1. 下载或克隆本项目到本地
2. 在项目根目录执行：

npm install
npm run build

```

2. 打开 Chrome 浏览器，进入扩展管理页：`chrome://extensions/`
3. 打开右上角的`开发者模式`
4. 点击`加载已解压的扩展程序`
5. 选择本项目构建后的 `dist/` 目录

![安装插件截图占位](./images/t1.png)

### 2. 打开抖音视频页面

1. 进入抖音网站
2. 打开你要下载的视频详情页，或停留在当前正在播放的视频页面
3. 确认页面已经正常播放视频

![打开抖音视频页截图占位](./images/t2.png)

### 3. 点击插件图标打开面板

1. 点击浏览器右上角扩展图标
2. 打开本插件弹窗面板
3. 面板中会显示：
   - `抖音下载工具` 标题
   - 当前视频名称
   - `下载` 按钮
   - `下载封面图` 复选框
   - `QQ交流群`
   - `配置` 按钮

![插件面板截图占位](./images/t3.png)

### 4. 下载视频

1. 确认面板中显示的是当前想下载的视频名称
2. 如果你还想一起下载封面图，勾选`下载封面图`
3. 点击`下载`
4. 等待浏览器开始下载文件

默认情况下：

- 视频会按当前下载规则命名
- 如果勾选了`下载封面图`，会额外下载一张同名封面图片

![下载操作截图占位](./images/t4.png)

### 5. 修改下载设置

1. 在插件面板中点击`配置`
2. 进入配置页面后，可调整原有下载规则
3. 保存后，再次下载会按新的配置生效

![配置页面截图占位](./images/t5.png)

### 6. 常见说明

- 如果弹窗里提示当前页面不是抖音视频页，请先切换到抖音页面后再使用
- 如果切换了视频，建议等待弹窗中的视频名称刷新后再点击下载
- 如果下载失败，可刷新页面后重试一次
- 配置页中的设置会影响后续下载的文件名和下载行为

## 赞赏

<div>开发维护不易，请我喝杯咖啡☕️吧~</div>

| 支付宝                             | 微信                                 |
| ---------------------------------- | ------------------------------------ |
| ![支付宝扫码](./images/alipay.JPG) | ![微信扫码](./images/appreciate.JPG) |

## 关注

微信公众号搜索 **AI开发提效实验室**，或扫码，接收更新推送、学习更多使用技巧：

![微信公众号](./images/wechatCode.jpg)

## QQ 交流群

[进入QQ技术交流群](https://qun.qq.com/universal-share/share?ac=1&authKey=vsmY81UvlgA8Z/ykqfcmdtPHm6rsIUmnjQGjkXJALctjkfzmCJjLI2UI0EKAJF1p&busi_data=eyJncm91cENvZGUiOiI2ODA2NjE0ODciLCJ0b2tlbiI6IkdKNUJjVkFhRmw3N2Jhb2orMVNuZllLajNzSmJscmJ0OGVPRmNUQjF2aGxsRVMvUmpJUGlxL3ZweXNRMytvTDIiLCJ1aW4iOiI2NzM3NDkxMDIifQ==&data=SGCdcfbk7LzjXPWQi35id4sty5gqY96KL8QGn4VMN4cHPYPugQw4skZpUrNiSBJnv5vXZT_U9p-w0YwoZozrvQ&svctype=4&tempid=h5_group_info) 与技术爱好者一起讨论前沿技术

## License

MIT License. See [LICENSE](/douyin_download/LICENSE).
