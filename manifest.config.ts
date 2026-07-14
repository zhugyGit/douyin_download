import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "Douyin Download Dev",
  description: "用于二次开发抖音下载类扩展的本地工程骨架。",
  version: "0.1.0",
  default_locale: "zh_CN",
  action: {
    default_title: "Douyin Download Dev",
    default_popup: "popup.html",
  },
  options_ui: {
    page: "options.html",
    open_in_tab: true,
  },
  permissions: ["storage", "tabs", "scripting", "activeTab", "downloads", "webRequest"],
  host_permissions: ["https://*.douyin.com/*", "https://*.douyinvod.com/*", "https://*.iesdouyin.com/*"],
  icons: {
    16: "icon/16.png",
    32: "icon/32.png",
    48: "icon/48.png",
    128: "icon/128.png",
  },
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["https://*.douyin.com/*"],
      js: ["src/content/index.ts"],
      run_at: "document_idle",
    },
  ],
  web_accessible_resources: [
    {
      resources: ["*.svg", "*.js.map", "fetcher.js"],
      matches: ["https://*.douyin.com/*"],
    },
  ],
});
