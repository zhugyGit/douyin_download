export type ExtensionSettings = {
  downloadFolder: string;
  filenameTemplate: string;
  injectDebugPanel: boolean;
  notes: string;
};

export const defaultSettings: ExtensionSettings = {
  downloadFolder: "douyin_download",
  filenameTemplate: "{author}_{desc}_{id}",
  injectDebugPanel: true,
  notes: "",
};

const STORAGE_KEY = "settings";

export type FileNamePart = "Creator" | "Description" | "Resolution" | "Vid";
export type VideoQuality = "HighestResolution" | "HighestBitrate" | "LargestFileSize";

export type DownloaderPreferences = {
  downloadCover: boolean;
  videoFileName: {
    scheme: FileNamePart[];
    creatorWithAt: boolean;
    descriptionWithHashtag: boolean;
  };
  videoQuality: VideoQuality;
  enableSubdirectory: boolean;
  subdirectory: string;
  snackbarTip: {
    parseVideo: boolean;
    startDownload: boolean;
    completeDownload: boolean;
  };
};

export const defaultPreferences: DownloaderPreferences = {
  downloadCover: false,
  videoFileName: {
    scheme: ["Creator", "Description", "Resolution"],
    creatorWithAt: true,
    descriptionWithHashtag: false,
  },
  videoQuality: "HighestResolution",
  enableSubdirectory: true,
  subdirectory: "douyin",
  snackbarTip: {
    parseVideo: true,
    startDownload: true,
    completeDownload: true,
  },
};

const PREFERENCES_KEY = "preferences";

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  return { ...defaultSettings, ...(result[STORAGE_KEY] as Partial<ExtensionSettings> | undefined) };
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
}

export async function getPreferences(): Promise<DownloaderPreferences> {
  const result = await chrome.storage.local.get(PREFERENCES_KEY);
  return mergePreferences(result[PREFERENCES_KEY] as Partial<DownloaderPreferences> | undefined);
}

export async function savePreferences(preferences: DownloaderPreferences): Promise<void> {
  await chrome.storage.local.set({ [PREFERENCES_KEY]: preferences });
}

function mergePreferences(input: Partial<DownloaderPreferences> | undefined): DownloaderPreferences {
  return {
    downloadCover: input?.downloadCover ?? defaultPreferences.downloadCover,
    videoFileName: {
      ...defaultPreferences.videoFileName,
      ...input?.videoFileName,
      scheme: input?.videoFileName?.scheme ?? defaultPreferences.videoFileName.scheme,
    },
    videoQuality: input?.videoQuality ?? defaultPreferences.videoQuality,
    enableSubdirectory: input?.enableSubdirectory ?? defaultPreferences.enableSubdirectory,
    subdirectory: input?.subdirectory ?? defaultPreferences.subdirectory,
    snackbarTip: {
      ...defaultPreferences.snackbarTip,
      ...input?.snackbarTip,
    },
  };
}
