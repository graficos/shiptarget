/** Normalize a browser version or version range for keys and comparisons. */
export function normalizeVersion(version: string): string {
  const value = version.trim();
  if (value.includes("-"))
    return value
      .split("-")
      .map((part) => normalizeVersion(part))
      .join("-");
  if (!/^\d+(\.\d+)*$/.test(value)) return value.toLowerCase();
  const parts = value.split(".").map(Number);
  while (parts.length > 1 && parts[parts.length - 1] === 0) parts.pop();
  return parts.join(".");
}

/** The lowest version in a range such as "18.5-18.7". */
export function lowerBoundVersion(version: string): string {
  return normalizeVersion(version).split("-")[0]!;
}

/** web-features sometimes says "≤15" when the exact first supporting version is unknown. */
export function normalizeSupportVersion(version: string): string {
  return normalizeVersion(version.replace(/^≤\s*/, ""));
}

function numericParts(version: string): number[] {
  return lowerBoundVersion(version)
    .split(".")
    .map((part) => (/^\d+$/.test(part) ? Number(part) : Number.NaN));
}

/** Compare numeric dotted versions. Non-numeric labels fall back to string order. */
export function compareVersions(a: string, b: string): number {
  const left = numericParts(a);
  const right = numericParts(b);
  if (left.some(Number.isNaN) || right.some(Number.isNaN)) {
    return lowerBoundVersion(a).localeCompare(lowerBoundVersion(b));
  }
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function roundPct(value: number): number {
  return Math.round(value * 100) / 100;
}
