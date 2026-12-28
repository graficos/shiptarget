export const R2_VIRTUAL_HOST = "shiptarget.r2";
export const MARKER_KEY = "state/latest-content-hash";
const SNAPSHOT_KEY = /^snapshots\/v1\/[A-Za-z0-9][A-Za-z0-9._-]*\.json$/;

/** The sync container may only read the marker and write snapshot objects through the gateway. */
export function allowedR2Key(pathname: string): string | null {
  const key = pathname.replace(/^\/+/, "");
  if (key === MARKER_KEY) return key;
  return SNAPSHOT_KEY.test(key) ? key : null;
}
