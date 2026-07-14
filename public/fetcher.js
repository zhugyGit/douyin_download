window.addEventListener("message", async (event) => {
  if (event.data?.type !== "FETCH_AWEME_DETAIL_REQ") {
    return;
  }

  const url = event.data?.data?.url;
  if (!url) {
    return;
  }

  await fetch(url, { method: "GET" });
});
