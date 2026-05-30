const DEFAULT_SHARE_PATH = "/landing";
const DEFAULT_SHARE_QUERY = "share=true";

export function getShareLink(): string {
  if (typeof window === "undefined") {
    return `https://reuptake.ai${DEFAULT_SHARE_PATH}?${DEFAULT_SHARE_QUERY}`;
  }

  return `${window.location.origin}${DEFAULT_SHARE_PATH}?${DEFAULT_SHARE_QUERY}`;
}

export async function copyShareLink(): Promise<string> {
  const shareLink = getShareLink();

  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareLink);
    return shareLink;
  }

  const textArea = document.createElement("textarea");
  textArea.value = shareLink;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "absolute";
  textArea.style.left = "-9999px";
  document.body.appendChild(textArea);
  textArea.select();
  document.execCommand("copy");
  document.body.removeChild(textArea);

  return shareLink;
}
