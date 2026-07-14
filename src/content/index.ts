import "./styles.css";
import { MessageType, type PageType, type RuntimeMessage } from "../shared/messages";

injectFetcherScript();
ensureSnackbarArea();

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (message.type === MessageType.DownloadStatus) {
    showSnackbar(message.data.text, message.status, message.data.timeout ?? 2000);
    return false;
  }

  if (message.type === MessageType.FetchAwemeDetailRequest) {
    window.postMessage(
      {
        type: MessageType.FetchAwemeDetailRequest,
        data: {
          url: message.data.url,
        },
      },
      "*",
    );
    return false;
  }

  if (message.type === MessageType.GetCurrentVideoInfoRequest) {
    sendResponse({
      type: MessageType.GetCurrentVideoInfoResponse,
      data: getCurrentVideoInfo(),
    });
    return false;
  }

  if (message.type === MessageType.DownloadCurrentVideoRequest) {
    void triggerCurrentVideoDownload().then(sendResponse);
    return true;
  }

  return false;
});

async function triggerCurrentVideoDownload() {
  const info = getCurrentVideoInfo();

  if (!info.vid) {
    showSnackbar("未能识别当前视频 ID", "error");
    await chrome.runtime.sendMessage({
      type: MessageType.ErrorFindVidRequest,
      data: {
        page: info.page,
        url: info.url,
      },
    });
    return { success: false, error: "missing_vid" };
  }

  const response = (await chrome.runtime.sendMessage({
    type: MessageType.DownloadVideoRequest,
    data: {
      vid: info.vid,
      page: info.page,
      url: info.url,
    },
  })) as { success?: boolean; error?: string } | undefined;

  return response ?? { success: true };
}

function getCurrentVideoInfo() {
  const page = detectPageType();
  const url = getCurrentUrl();
  const vid = findCurrentVideoId();

  return {
    title: getCurrentVideoTitle(),
    vid,
    page,
    url,
    canDownload: Boolean(vid),
  };
}

function findCurrentVideoId() {
  const activeVideoElement = pickActiveVideoElement();
  if (activeVideoElement) {
    const candidate = findVideoIdFromElement(activeVideoElement);
    if (candidate) {
      return candidate;
    }
  }

  if (detectPageType() === "video") {
    const segments = window.location.pathname.split("/");
    for (let index = segments.length - 1; index >= 0; index -= 1) {
      if (/^\d+$/.test(segments[index])) {
        return segments[index];
      }
    }
  }

  const directDatasetNode = document.querySelector<HTMLElement>("[data-e2e-vid]");
  if (directDatasetNode?.dataset.e2eVid) {
    return directDatasetNode.dataset.e2eVid;
  }

  const searchCard = document.querySelector(".search-result-card");
  if (searchCard) {
    const candidate = findVideoIdFromElement(searchCard);
    if (candidate) {
      return candidate;
    }
  }

  return undefined;
}

function pickActiveVideoElement() {
  const videos = [...document.querySelectorAll<HTMLVideoElement>("#root video")];
  if (!videos.length) {
    return undefined;
  }

  const rankedVideos = videos
    .map((video) => {
      const rect = video.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
      const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      const visibleArea = visibleWidth * visibleHeight;
      const totalArea = Math.max(rect.width * rect.height, 1);
      const visibleRatio = visibleArea / totalArea;
      const isActuallyPlaying = !video.paused && !video.ended && video.readyState >= 2;

      return {
        video,
        visibleArea,
        visibleRatio,
        isActuallyPlaying,
        currentTime: video.currentTime,
      };
    })
    .filter((item) => item.visibleArea > 0 && item.visibleRatio > 0.15)
    .sort((left, right) => {
      if (left.isActuallyPlaying !== right.isActuallyPlaying) {
        return Number(right.isActuallyPlaying) - Number(left.isActuallyPlaying);
      }
      if (left.visibleArea !== right.visibleArea) {
        return right.visibleArea - left.visibleArea;
      }
      return right.currentTime - left.currentTime;
    });

  return rankedVideos[0]?.video;
}

function findVideoIdFromElement(element: Element) {
  const datasetNode = closestMatch(element, "[data-e2e-vid]");
  if (datasetNode instanceof HTMLElement && datasetNode.dataset.e2eVid) {
    return datasetNode.dataset.e2eVid;
  }

  const anchorNode = closestMatch(element, "a");
  if (anchorNode instanceof HTMLAnchorElement) {
    const candidate = takeTrailingDigits(anchorNode.getAttribute("href"));
    if (candidate) {
      return candidate;
    }
  }

  const hrefDiv = closestMatch(element, "div[href]");
  if (hrefDiv instanceof HTMLElement) {
    const candidate = takeTrailingDigits(hrefDiv.getAttribute("href"));
    if (candidate) {
      return candidate;
    }
  }

  const searchCard = closestMatch(element, ".search-result-card");
  if (searchCard) {
    const player = searchCard.querySelector<HTMLElement>(".basePlayerContainer");
    if (player) {
      for (const className of player.classList) {
        const match = className.match(/video_(\d+)/);
        if (match?.[1]) {
          return match[1];
        }
      }
    }
  }

  return undefined;
}

function getCurrentVideoTitle() {
  const metaDescription = document
    .querySelector<HTMLMetaElement>('meta[name="description"]')
    ?.content?.trim();
  if (metaDescription) {
    return metaDescription;
  }

  const heading = document.querySelector("h1");
  if (heading?.textContent?.trim()) {
    return heading.textContent.trim();
  }

  const title = document.title.trim();
  return title.replace(/\s*-\s*抖音$/u, "").replace(/\s*-\s*Douyin$/u, "") || "未识别视频名称";
}

function takeTrailingDigits(input: string | null) {
  if (!input) {
    return undefined;
  }

  const segments = input.split("/");
  const candidate = segments[segments.length - 1];
  return /^\d+$/.test(candidate) ? candidate : undefined;
}

function detectPageType(): PageType {
  const { host, pathname, search } = window.location;
  const segments = pathname.slice(1).split("/");

  if (host === "live.douyin.com") return "live";
  if (segments[0] === "jingxuan") return segments[1] === "search" ? "search" : "jingxuan";
  if (segments[0] === "discover") return segments[1] === "search" ? "search" : "discover";
  if (segments[0] === "follow") return segments[1] === "search" ? "search" : "follow";
  if (segments[0] === "friend") return segments[1] === "search" ? "search" : "friend";
  if (segments[0] === "user") return segments[2] === "search" ? "search" : "user";
  if (segments[0] === "vs") return segments[1] === "search" ? "search" : "vs";
  if (segments[0] === "lvdetail") return segments[2] === "search" ? "search" : "lvdetail";
  if (segments[0] === "series") return segments[1] === "search" ? "search" : "series";
  if (segments[0] === "video") return segments[2] === "search" ? "search" : "video";
  if (segments[0] === "search" || (segments[0] === "root" && segments[1] === "search")) return "search";
  if (search.includes("recommend=1") || (search.length === 0 && host === "www.douyin.com" && !segments[0])) {
    return "recommend";
  }
  return "unknown";
}

function getCurrentUrl() {
  const raw = window.location.href;

  try {
    return decodeURIComponent(raw).replace(/ /g, "+");
  } catch {
    // fall through
  }

  try {
    return decodeURI(raw).replace(/ /g, "+");
  } catch {
    return raw;
  }
}

function ensureSnackbarArea() {
  if (document.querySelector(".douyin-video-downloader-snackbar-area")) {
    return;
  }

  const area = document.createElement("div");
  area.classList.add("douyin-video-downloader-snackbar-area");
  document.body.appendChild(area);
}

function showSnackbar(text: string, type: "info" | "success" | "error", timeout = 2000) {
  const area = document.querySelector(".douyin-video-downloader-snackbar-area");
  if (!area) {
    return;
  }

  const snackbar = document.createElement("div");
  snackbar.classList.add("douyin-video-downloader-snackbar", `douyin-video-downloader-snackbar-${type}`);
  snackbar.innerText = text;
  area.appendChild(snackbar);
  window.setTimeout(() => {
    snackbar.remove();
  }, timeout);
}

function injectFetcherScript() {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("/fetcher.js");
  document.documentElement.appendChild(script);
}

function closestMatch(element: Element, selector: string) {
  let current: Element | null = element;
  while (current && !current.matches(selector)) {
    current = current.parentElement;
  }
  return current;
}
