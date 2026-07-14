export type PageType =
  | "discover"
  | "jingxuan"
  | "recommend"
  | "follow"
  | "friend"
  | "user"
  | "video"
  | "activity"
  | "live"
  | "vs"
  | "lvdetail"
  | "series"
  | "search"
  | "unknown";

export const enum MessageType {
  DownloadVideoRequest = "DOWNLOAD_VIDEO_REQ",
  DownloadVideoResponse = "DOWNLOAD_VIDEO_RESP",
  DownloadStatus = "DOWNLOAD_STATUS",
  ErrorFindVidRequest = "ERROR_FIND_VID_REQ",
  FetchAwemeDetailRequest = "FETCH_AWEME_DETAIL_REQ",
  GetCurrentVideoInfoRequest = "GET_CURRENT_VIDEO_INFO_REQ",
  GetCurrentVideoInfoResponse = "GET_CURRENT_VIDEO_INFO_RESP",
  DownloadCurrentVideoRequest = "DOWNLOAD_CURRENT_VIDEO_REQ",
}

export type DownloadVideoRequest = {
  type: MessageType.DownloadVideoRequest;
  data: {
    vid: string;
    page: PageType;
    url: string;
  };
};

export type DownloadVideoResponse = {
  type: MessageType.DownloadVideoResponse;
  success?: boolean;
  error?: string;
};

export type DownloadStatusMessage = {
  type: MessageType.DownloadStatus;
  status: "info" | "success" | "error";
  data: {
    text: string;
    timeout?: number;
  };
};

export type ErrorFindVidRequest = {
  type: MessageType.ErrorFindVidRequest;
  data: {
    page: PageType;
    url: string;
  };
};

export type FetchAwemeDetailRequest = {
  type: MessageType.FetchAwemeDetailRequest;
  data: {
    url: string;
  };
};

export type GetCurrentVideoInfoRequest = {
  type: MessageType.GetCurrentVideoInfoRequest;
};

export type GetCurrentVideoInfoResponse = {
  type: MessageType.GetCurrentVideoInfoResponse;
  data: {
    title: string;
    vid?: string;
    page: PageType;
    url: string;
    canDownload: boolean;
  };
};

export type DownloadCurrentVideoRequest = {
  type: MessageType.DownloadCurrentVideoRequest;
};

export type RuntimeMessage =
  | DownloadVideoRequest
  | DownloadVideoResponse
  | DownloadStatusMessage
  | ErrorFindVidRequest
  | FetchAwemeDetailRequest
  | GetCurrentVideoInfoRequest
  | GetCurrentVideoInfoResponse
  | DownloadCurrentVideoRequest;
