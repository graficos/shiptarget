import type { SupportBrowser } from "./types.ts";

export const BROWSER_LABELS: Record<SupportBrowser, string> = {
  chrome: "Chrome",
  chrome_android: "Chrome Android",
  edge: "Edge",
  firefox: "Firefox",
  firefox_android: "Firefox Android",
  safari: "Safari",
  safari_ios: "Safari iOS",
};

/** Browserslist/caniuse agents that map directly onto web-features support keys. */
export const AGENT_TO_SUPPORT_BROWSER: Record<string, SupportBrowser> = {
  chrome: "chrome",
  and_chr: "chrome_android",
  edge: "edge",
  firefox: "firefox",
  and_ff: "firefox_android",
  safari: "safari",
  ios_saf: "safari_ios",
};

/** Downstream agents evaluated through their rendering-engine version. */
export const AGENT_TO_ENGINE_BROWSER: Record<string, string> = {
  opera: "opera",
  op_mob: "opera_android",
  samsung: "samsunginternet_android",
  android: "webview_android",
};

export const ENGINE_TO_SUPPORT_BROWSER: Record<string, SupportBrowser> = {
  Blink: "chrome",
  Gecko: "firefox",
  WebKit: "safari",
};

/** Browserslist agents that are web browsers. Node, Electron, etc. are rejected. */
export const BROWSER_AGENTS: ReadonlySet<string> = new Set([
  "ie",
  "edge",
  "firefox",
  "chrome",
  "safari",
  "opera",
  "ios_saf",
  "op_mini",
  "android",
  "bb",
  "op_mob",
  "and_chr",
  "and_ff",
  "ie_mob",
  "and_uc",
  "samsung",
  "and_qq",
  "baidu",
  "kaios",
]);
