const callbackOrigin = "https://olxex.invalid";

export function getSafeCallbackUrl(callbackUrl?: string): string {
  if (!callbackUrl?.startsWith("/") || callbackUrl.startsWith("//")) return "/";

  try {
    const url = new URL(callbackUrl, callbackOrigin);
    if (url.origin !== callbackOrigin) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
