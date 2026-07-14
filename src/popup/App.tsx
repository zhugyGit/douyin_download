import { useEffect, useState } from "react";
import { MessageType, type RuntimeMessage } from "../shared/messages";
import { getPreferences, savePreferences } from "../shared/storage";

const QQ_GROUP_URL =
  "https://qun.qq.com/universal-share/share?ac=1&authKey=vsmY81UvlgA8Z%2FykqfcmdtPHm6rsIUmnjQGjkXJALctjkfzmCJjLI2UI0EKAJF1p&busi_data=eyJncm91cENvZGUiOiI2ODA2NjE0ODciLCJ0b2tlbiI6IkdKNUJjVkFhRmw3N2Jhb2orMVNuZllLajNzSmJscmJ0OGVPRmNUQjF2aGxsRVMvUmpJUGlxL3ZweXNRMytvTDIiLCJ1aW4iOiI2NzM3NDkxMDIifQ%3D%3D&data=SGCdcfbk7LzjXPWQi35id4sty5gqY96KL8QGn4VMN4cHPYPugQw4skZpUrNiSBJnv5vXZT_U9p-w0YwoZozrvQ&svctype=4&tempid=h5_group_info";

type CurrentVideoInfo = {
  title: string;
  vid?: string;
  canDownload: boolean;
};

export default function App() {
  const [videoInfo, setVideoInfo] = useState<CurrentVideoInfo>({
    title: "正在识别当前视频...",
    canDownload: false,
  });
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadCover, setDownloadCover] = useState(false);

  useEffect(() => {
    void loadCurrentVideoInfo();
    const intervalId = window.setInterval(() => {
      void loadCurrentVideoInfo();
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    void getPreferences().then((preferences) => {
      setDownloadCover(preferences.downloadCover);
    });
  }, []);

  async function loadCurrentVideoInfo() {
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tabId = activeTab?.id;

    if (!tabId || !activeTab.url?.includes("douyin.com")) {
      setActiveTabId(null);
      setVideoInfo({
        title: "当前页面不是抖音视频页",
        canDownload: false,
      });
      return;
    }

    setActiveTabId(tabId);

    try {
      const response = (await chrome.tabs.sendMessage(tabId, {
        type: MessageType.GetCurrentVideoInfoRequest,
      } satisfies RuntimeMessage)) as
        | {
            data?: {
              title?: string;
              canDownload?: boolean;
              vid?: string;
            };
          }
        | undefined;

      setVideoInfo({
        title: response?.data?.title || activeTab.title || "未识别视频名称",
        vid: response?.data?.vid,
        canDownload: Boolean(response?.data?.canDownload),
      });
    } catch {
      setVideoInfo({
        title: activeTab.title || "未识别视频名称",
        canDownload: false,
      });
    }
  }

  async function handleDownload() {
    if (!activeTabId) {
      return;
    }

    setIsDownloading(true);
    try {
      await loadCurrentVideoInfo();
      await chrome.tabs.sendMessage(activeTabId, {
        type: MessageType.DownloadCurrentVideoRequest,
      } satisfies RuntimeMessage);
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleOpenOptions() {
    await chrome.runtime.openOptionsPage();
  }

  async function handleToggleDownloadCover(checked: boolean) {
    setDownloadCover(checked);
    const preferences = await getPreferences();
    await savePreferences({
      ...preferences,
      downloadCover: checked,
    });
  }

  return (
    <main className="page-shell popup-shell">
      <section className="panel panel--compact panel--popup panel--popup-simple">
        <h1 className="popup-main-title">抖音下载工具</h1>

        <div className="popup-video-name" title={videoInfo.title}>
          {videoInfo.title}
        </div>

        <button
          className="button button--download"
          type="button"
          onClick={() => void handleDownload()}
          disabled={!videoInfo.canDownload || isDownloading}
        >
          {isDownloading ? "下载中..." : "下载"}
        </button>

        <label className="popup-checkbox">
          <input
            type="checkbox"
            checked={downloadCover}
            onChange={(event) => void handleToggleDownloadCover(event.target.checked)}
          />
          <span>下载封面图</span>
        </label>

        <div className="popup-footer-row">
          <a
            id="qq-group-link"
            className="popup-qq popup-qq-link"
            href={QQ_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            QQ交流群
          </a>
          <button className="button button--secondary" type="button" onClick={() => void handleOpenOptions()}>
            配置
          </button>
        </div>
      </section>
    </main>
  );
}
