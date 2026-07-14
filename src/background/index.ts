import { getPreferences, type DownloaderPreferences, type FileNamePart } from "../shared/storage";
import { MessageType, type PageType, type RuntimeMessage } from "../shared/messages";

type ParamEntry = [string, string];

type BitRateOption = {
  bitRate: number;
  dataSize: number;
  width: number;
  height: number;
  format: string;
  resolutionString: string;
  resolutionNumber: number;
  urlList: string[];
};

type VideoDetail = {
  vid: string;
  creator: string;
  description: string;
  tagList: string[];
  coverUrl?: string;
  bitRateList: BitRateOption[];
};

type DownloadableFile = {
  filename: string;
  url: string;
};

const PARAM_CACHE_KEY = "param_cache";
const PARAM_PATTERNS = ["https://*.douyin.com/aweme/v1/web/*"];
const IGNORED_PARAMS = new Set(["a_bogus", "fp", "verifyFp", "msToken"]);
const INVALID_FILENAME_CHARS = /[<>:"/\\|?*\n]+/g;
const INVISIBLE_CHARS = /[\u200B-\u200D\uFEFF\u200C\u2028\u2029\u200E\u200F\u000B]/g;
const SPACES = /\s+/g;
const MAX_CACHE_ITEMS = 10;

const paramCache = new Map<number, ParamEntry[]>();

chrome.runtime.onInstalled.addListener(() => {
  void restoreParamCache();
});

void restoreParamCache();
registerWebRequestCapture();

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (message.type === MessageType.DownloadVideoRequest) {
    void handleDownloadRequest(message.data.vid, message.data.page, message.data.url, sender.tab?.id)
      .then(() => {
        sendResponse({ type: MessageType.DownloadVideoResponse, success: true });
      })
      .catch((error: unknown) => {
        sendResponse({
          type: MessageType.DownloadVideoResponse,
          error: error instanceof Error ? error.message : "unknown_error",
        });
      });

    return true;
  }

  if (message.type === MessageType.ErrorFindVidRequest) {
    console.warn("[Douyin Download Dev] failed to find vid", message.data);
    return false;
  }

  return false;
});

function registerWebRequestCapture() {
  chrome.webRequest.onBeforeRequest.addListener(
    (details) => {
      if (details.initiator?.includes("extension://")) {
        return;
      }

      if (!details.url) {
        return;
      }

      const params = [...new URL(details.url).searchParams.entries()];
      if (params.length < 20) {
        return;
      }

      paramCache.set(Date.now(), params);
      trimParamCache();
      void persistParamCache();
    },
    { urls: PARAM_PATTERNS },
  );
}

async function handleDownloadRequest(vid: string, page: PageType, sourceUrl: string, tabId?: number) {
  await notifyParseStarted(vid, tabId);

  const awemeDetail = await fetchAwemeDetail(vid, tabId);
  if (!awemeDetail) {
    await notifyParseFailed(vid, tabId);
    throw new Error(`failed_to_fetch_aweme_detail:${vid}`);
  }

  const parsed = parseVideoDetail(awemeDetail);
  if (!parsed) {
    await notifyParseFailed(vid, tabId);
    throw new Error(`failed_to_build_video_detail:${vid}`);
  }

  const preferred = await choosePreferredBitrate(parsed);
  const preferences = await getPreferences();
  const downloadable = await buildDownloadableFile(preferred, preferences);
  const downloadId = await chrome.downloads.download({
    url: downloadable.url,
    filename: downloadable.filename,
    conflictAction: "uniquify",
  });

  if (downloadId == null) {
    throw new Error("download_start_failed");
  }

  watchDownload(downloadId, downloadable.filename, page, vid, sourceUrl, tabId);

  if (preferences.downloadCover) {
    await downloadCoverImage(preferred, downloadable.filename, page, vid, sourceUrl, tabId);
  }
}

function watchDownload(
  downloadId: number,
  filename: string,
  page: PageType,
  vid: string,
  sourceUrl: string,
  tabId?: number,
) {
  const listener = (delta: chrome.downloads.DownloadDelta) => {
    if (delta.id !== downloadId) {
      return;
    }

    if (delta.error?.current && delta.error.current !== "NETWORK_FAILED" && delta.error.current !== "USER_CANCELED") {
      console.warn("[Douyin Download Dev] download failed", { page, vid, sourceUrl, error: delta.error.current });
      void sendStatus(tabId, `${filename}\n下载失败`, "error");
      chrome.downloads.onChanged.removeListener(listener);
      return;
    }

    if (delta.filename?.current) {
      void notifyDownloadStarted(filename, tabId);
    }

    if (delta.state?.current === "complete") {
      void notifyDownloadCompleted(filename, tabId);
      chrome.downloads.onChanged.removeListener(listener);
    }
  };

  chrome.downloads.onChanged.addListener(listener);
}

async function fetchAwemeDetail(vid: string, tabId?: number) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const latest = getLatestParamEntry();
    if (!latest) {
      await delay(100);
      continue;
    }

    const [cacheKey, params] = latest;
    const requestUrl = buildAwemeDetailUrl(vid, params);

    try {
      const response = await fetch(requestUrl);
      if (!response.ok) {
        paramCache.delete(cacheKey);
        await retriggerAwemeFetch(vid, params, tabId);
        await delay(100);
        continue;
      }

      const text = await response.text();
      if (!text) {
        paramCache.delete(cacheKey);
        await retriggerAwemeFetch(vid, params, tabId);
        await delay(100);
        continue;
      }

      const parsed = JSON.parse(text) as { aweme_detail?: unknown };
      if (parsed.aweme_detail) {
        return parsed.aweme_detail;
      }
    } catch {
      paramCache.delete(cacheKey);
      await retriggerAwemeFetch(vid, params, tabId);
      await delay(100);
    }
  }

  return null;
}

function buildAwemeDetailUrl(vid: string, params: ParamEntry[]) {
  const url = new URL("https://www.douyin.com/aweme/v1/web/aweme/detail/");
  for (const [key, value] of params) {
    if (key === "aweme_id") {
      url.searchParams.append("aweme_id", vid);
    } else {
      url.searchParams.append(key, value);
    }
  }

  if (!url.searchParams.has("aweme_id")) {
    url.searchParams.append("aweme_id", vid);
  }

  return url.toString();
}

async function retriggerAwemeFetch(vid: string, params: ParamEntry[], tabId?: number) {
  if (!tabId) {
    return;
  }

  const filtered = params.filter(([key]) => !IGNORED_PARAMS.has(key));
  await sendMessageToTab(tabId, {
    type: MessageType.FetchAwemeDetailRequest,
    data: {
      url: buildAwemeDetailUrl(vid, filtered),
    },
  });
}

function parseVideoDetail(awemeDetail: unknown): VideoDetail | null {
  try {
    const detail = awemeDetail as {
      aweme_id: string;
      author: { nickname: string };
      desc: string;
      text_extra: Array<{ hashtag_name?: string }>;
      video: {
        cover?: { url_list?: string[] };
        origin_cover?: { url_list?: string[] };
        dynamic_cover?: { url_list?: string[] };
        bit_rate: Array<{
          bit_rate: number;
          gear_name: string;
          format: string;
          play_addr: {
            width: number;
            height: number;
            data_size: number;
            url_list: string[];
          };
        }>;
      };
    };

    const bitRateList = detail.video.bit_rate
      .filter((item) => item.format === "mp4")
      .map((item) => {
        const shortestSide = Math.min(item.play_addr.width, item.play_addr.height);
        const resolutionNumber = inferResolutionNumber(item.gear_name, shortestSide);
        return {
          bitRate: item.bit_rate,
          dataSize: item.play_addr.data_size,
          width: item.play_addr.width,
          height: item.play_addr.height,
          format: item.format,
          resolutionString: formatResolutionLabel(resolutionNumber),
          resolutionNumber,
          urlList: [...item.play_addr.url_list],
        };
      });

    const tagList = detail.text_extra
      .filter((item) => item.hashtag_name)
      .map((item) => `#${item.hashtag_name as string}`);

    return {
      vid: detail.aweme_id,
      creator: detail.author.nickname,
      description: detail.desc,
      tagList,
      coverUrl:
        detail.video.origin_cover?.url_list?.[0] ??
        detail.video.cover?.url_list?.[0] ??
        detail.video.dynamic_cover?.url_list?.[0],
      bitRateList,
    };
  } catch {
    return null;
  }
}

async function choosePreferredBitrate(detail: VideoDetail): Promise<VideoDetail> {
  const preferences = await getPreferences();
  const compare = getBitrateComparator(preferences);
  const bitRateList = [...detail.bitRateList].sort(compare);
  const [best] = bitRateList;

  if (!best) {
    throw new Error("no_mp4_bitrate_found");
  }

  best.urlList.sort((left, right) => left.length - right.length);

  return {
    ...detail,
    bitRateList,
  };
}

function getBitrateComparator(preferences: DownloaderPreferences) {
  switch (preferences.videoQuality) {
    case "HighestBitrate":
      return (left: BitRateOption, right: BitRateOption) => right.bitRate - left.bitRate;
    case "LargestFileSize":
      return (left: BitRateOption, right: BitRateOption) => right.dataSize - left.dataSize;
    case "HighestResolution":
    default:
      return (left: BitRateOption, right: BitRateOption) =>
        left.resolutionNumber === right.resolutionNumber
          ? right.bitRate - left.bitRate
          : right.resolutionNumber - left.resolutionNumber;
  }
}

async function buildDownloadableFile(
  detail: VideoDetail,
  preferences: DownloaderPreferences,
): Promise<DownloadableFile> {
  const best = detail.bitRateList[0];
  const url = best.urlList[0];

  if (!url) {
    throw new Error("empty_download_url");
  }

  const parts = buildFileNameParts(detail, best.resolutionString, preferences.videoFileName.scheme, preferences);
  let filename = parts.join(" ").trim();
  filename = filename.replace(INVALID_FILENAME_CHARS, " ");
  filename = filename.replace(INVISIBLE_CHARS, " ");
  filename = filename.replace(SPACES, " ").trim();

  if (!filename) {
    filename = detail.vid;
  }

  filename = `${filename}.${best.format}`;

  if (preferences.enableSubdirectory && preferences.subdirectory.trim()) {
    filename = `${preferences.subdirectory.trim()}/${filename}`;
  }

  return { filename, url };
}

async function downloadCoverImage(
  detail: VideoDetail,
  videoFilename: string,
  page: PageType,
  vid: string,
  sourceUrl: string,
  tabId?: number,
) {
  if (!detail.coverUrl) {
    console.warn("[Douyin Download Dev] cover url missing", { page, vid, sourceUrl });
    return;
  }

  const coverFilename = buildCoverFilename(videoFilename);
  const coverDownloadId = await chrome.downloads.download({
    url: detail.coverUrl,
    filename: coverFilename,
    conflictAction: "uniquify",
  });

  if (coverDownloadId == null) {
    throw new Error("cover_download_start_failed");
  }

  watchDownload(coverDownloadId, coverFilename, page, vid, sourceUrl, tabId);
}

function buildCoverFilename(videoFilename: string) {
  const extensionIndex = videoFilename.lastIndexOf(".");
  if (extensionIndex === -1) {
    return `${videoFilename} 封面.jpg`;
  }

  const baseName = videoFilename.slice(0, extensionIndex);
  return `${baseName} 封面.jpg`;
}

function buildFileNameParts(
  detail: VideoDetail,
  resolution: string,
  scheme: FileNamePart[],
  preferences: DownloaderPreferences,
) {
  const parts: string[] = [];

  for (const item of scheme) {
    if (item === "Creator") {
      const creator = preferences.videoFileName.creatorWithAt ? `@${detail.creator}` : detail.creator;
      parts.push(creator);
    }

    if (item === "Description") {
      let description = detail.description;
      if (!preferences.videoFileName.descriptionWithHashtag) {
        for (const tag of detail.tagList) {
          description = description.replace(new RegExp(tag, "ig"), "");
        }
      }
      parts.push(description);
    }

    if (item === "Resolution") {
      parts.push(resolution);
    }

    if (item === "Vid") {
      parts.push(detail.vid);
    }
  }

  return parts;
}

function inferResolutionNumber(gearName: string, fallback: number) {
  if (gearName.includes("1440")) return 1440;
  if (gearName.includes("1080")) return 1080;
  if (gearName.includes("720")) return 720;
  if (gearName.includes("540")) return 540;
  if (gearName.includes("480")) return 480;
  if (gearName.includes("360")) return 360;
  if (gearName.includes("4_")) return 2160;

  const first = gearName.match(/(\d{3,4})_/);
  if (first?.[1]) return Number.parseInt(first[1], 10);

  const second = gearName.match(/(\d{3,4})/);
  if (second?.[1]) return Number.parseInt(second[1], 10);

  return fallback;
}

function formatResolutionLabel(value: number) {
  if (value === 2160) return "4K";
  if (value === 1440) return "2K";
  return `${value}P`;
}

function getLatestParamEntry(): [number, ParamEntry[]] | null {
  const entries = [...paramCache.entries()].sort((left, right) => right[0] - left[0]);
  if (!entries.length) {
    return null;
  }

  trimParamCache();
  return entries[0];
}

function trimParamCache() {
  const sortedKeys = [...paramCache.keys()].sort((left, right) => right - left);
  for (const staleKey of sortedKeys.slice(100)) {
    paramCache.delete(staleKey);
  }
}

async function persistParamCache() {
  const latestEntries = [...paramCache.entries()]
    .sort((left, right) => right[0] - left[0])
    .slice(0, MAX_CACHE_ITEMS);
  await chrome.storage.local.set({ [PARAM_CACHE_KEY]: latestEntries });
}

async function restoreParamCache() {
  const result = await chrome.storage.local.get(PARAM_CACHE_KEY);
  const cached = result[PARAM_CACHE_KEY] as Array<[number, ParamEntry[]]> | undefined;

  if (!cached) {
    return;
  }

  for (const [timestamp, params] of cached) {
    paramCache.set(timestamp, params);
  }
}

async function notifyParseStarted(vid: string | undefined, tabId?: number) {
  const preferences = await getPreferences();
  if (!preferences.snackbarTip.parseVideo) {
    return;
  }

  await sendStatus(tabId, vid ? `正在解析视频信息\n${vid}` : "正在解析视频信息", "info");
}

async function notifyParseFailed(vid: string | undefined, tabId?: number) {
  await sendStatus(tabId, vid ? `解析视频信息失败\n${vid}` : "解析视频信息失败", "error");
}

async function notifyDownloadStarted(filename: string, tabId?: number) {
  const preferences = await getPreferences();
  if (!preferences.snackbarTip.startDownload) {
    return;
  }

  await sendStatus(tabId, `开始下载\n${filename}`, "info");
}

async function notifyDownloadCompleted(filename: string, tabId?: number) {
  const preferences = await getPreferences();
  if (!preferences.snackbarTip.completeDownload) {
    return;
  }

  await sendStatus(tabId, `下载完成\n${filename}`, "success");
}

async function sendStatus(tabId: number | undefined, text: string, status: "info" | "success" | "error") {
  if (!tabId) {
    return;
  }

  await sendMessageToTab(tabId, {
    type: MessageType.DownloadStatus,
    status,
    data: {
      text,
      timeout: 2000,
    },
  });
}

async function sendMessageToTab(tabId: number, message: RuntimeMessage) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    chrome.runtime.lastError;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
