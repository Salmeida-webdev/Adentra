export function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    const source = new URL(origin);
    if (source.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(source.hostname)) return false;
    const host = source.host;
    const publicHost = request.headers.get("host");
    return host === publicHost || host === new URL(request.url).host;
  } catch {
    return false;
  }
}
