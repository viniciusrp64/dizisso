export function invitation(
  code: string,
  screen = false,
  hostFingerprint?: string,
) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("sala", code);
  if (screen) url.searchParams.set("screen", "1");
  if (hostFingerprint)
    url.hash = new URLSearchParams({ host: hostFingerprint }).toString();
  // Parâmetro local nunca vai para convites publicados.
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    const test = new URLSearchParams(location.search).get("relay");
    if (test) url.searchParams.set("relay", test);
  }
  return url.href;
}
