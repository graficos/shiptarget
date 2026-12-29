export type RedirectMap = Record<string, string>;

const STATIC_REDIRECTS: RedirectMap = {
  "/app/fallbacks": "/fallbacks",
};

export function redirectForPath(pathname: string, moved: RedirectMap): string | null {
  const staticTarget = STATIC_REDIRECTS[pathname];
  if (staticTarget) return staticTarget;

  const match = /^\/features\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  let id: string;
  try {
    id = decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
  const target = moved[id];
  if (!target) return null;
  return `/features/${encodeURIComponent(target)}`;
}
