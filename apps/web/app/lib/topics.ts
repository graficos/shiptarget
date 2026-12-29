export interface Topic {
  id: string;
  title: string;
  description: string;
}

export const TOPICS: Topic[] = [
  { id: "css", title: "CSS", description: "Selectors, layout, color, typography and styling." },
  {
    id: "html",
    title: "HTML and components",
    description: "Elements, forms, attributes and web components.",
  },
  {
    id: "javascript",
    title: "JavaScript",
    description: "Language features, built-in objects and modules.",
  },
  {
    id: "web-apis",
    title: "Web APIs",
    description: "DOM, network, workers, devices and browser interfaces.",
  },
  {
    id: "graphics",
    title: "Graphics and media",
    description: "Canvas, SVG, WebGL, images, audio and video.",
  },
  {
    id: "performance",
    title: "Performance",
    description: "Loading hints, scheduling, measurement and responsiveness.",
  },
  {
    id: "security",
    title: "Security and privacy",
    description: "Credentials, policies, cookies and data integrity.",
  },
  {
    id: "pwa",
    title: "PWA and storage",
    description: "Offline behavior, installation, caching and local data.",
  },
  { id: "wasm", title: "WebAssembly", description: "Portable compiled code in the browser." },
];

export const FALLBACK_TOPIC: Topic = {
  id: "other",
  title: "Other features",
  description: "Features that do not fit another area yet.",
};

const GROUP_TOPICS: Record<string, string> = {};

function assign(topic: string, groups: string[]): void {
  for (const group of groups) GROUP_TOPICS[group] = topic;
}

assign("css", [
  "css",
  "selectors",
  "text",
  "fonts",
  "font-features",
  "font-synthesis",
  "text-wrap",
  "white-space",
  "units",
  "color-types",
  "background",
  "clipping-shapes-masking",
  "layout",
  "grid",
  "flexbox",
  "multi-column",
  "animation",
  "transitions",
  "view-transitions",
  "containment",
  "container-queries",
  "anchor-positioning",
  "positioning",
  "transforms",
  "gradients",
  "blend-mode",
  "borders-outlines",
  "counters",
  "lists",
  "media-queries",
  "print",
  "cssom",
  "ruby",
  "scroll-markers",
  "scrolling",
  "environment-variables",
]);

assign("html", [
  "html",
  "html-elements",
  "forms",
  "landmark-elements",
  "web-components",
  "custom-elements",
  "parsing-and-serialization",
  "reading-order",
  "mathml",
  "xml",
]);

assign("javascript", [
  "javascript",
  "typed-arrays",
  "arrays",
  "string",
  "iterators",
  "promises",
  "regexps",
  "maps",
  "sets",
  "json",
  "intl",
  "js-modules",
  "primitive-types",
  "collections",
  "explicit-defaults",
]);

assign("web-apis", [
  "dom",
  "fetch",
  "streams",
  "messaging",
  "navigation",
  "window-management",
  "clipboard",
  "geolocation",
  "gamepad",
  "sensors",
  "payments",
  "reporting",
  "worklets",
  "selection",
  "text-fragments",
  "webdriver",
  "webmcp",
]);

assign("graphics", [
  "canvas",
  "svg",
  "webgl",
  "webgl-extensions",
  "webgpu",
  "webxr",
  "image-formats",
  "images",
  "image-scaling",
]);

assign("performance", ["performance", "resource-hints", "compute-pressure", "workers"]);

assign("security", [
  "security",
  "cookies",
  "credential-management",
  "webauthn",
  "permissions-policy",
  "integrity",
  "http",
]);

assign("pwa", ["progressive-web-app", "storage", "indexeddb", "file-system"]);

assign("wasm", ["webassembly"]);

assign("graphics", ["media-elements", "web-audio", "webrtc", "speech"]);

export function isTopic(id: string): boolean {
  return id === FALLBACK_TOPIC.id || TOPICS.some((topic) => topic.id === id);
}

export function topicById(id: string): Topic {
  return TOPICS.find((topic) => topic.id === id) ?? FALLBACK_TOPIC;
}

export function allTopics(): Topic[] {
  return [...TOPICS, FALLBACK_TOPIC];
}

/** Maps a web-features group to a primary area. Unknown groups fail loudly in the catalog check. */
export function topicForGroup(group: string | undefined): string | null {
  if (!group) return null;
  return GROUP_TOPICS[group] ?? null;
}

function topicFromSpec(spec: string | undefined): string {
  if (!spec) return "web-apis";
  if (/csswg\.org|w3\.org\/TR\/css|w3\.org\/TR\/selectors|w3\.org\/TR\/mediaqueries/.test(spec))
    return "css";
  if (/html\.spec\.whatwg\.org|dom\.spec\.whatwg\.org/.test(spec)) return "html";
  if (/tc39\.es|javascript\.spec\.whatwg\.org/.test(spec)) return "javascript";
  if (/webassembly/.test(spec)) return "wasm";
  if (/webgl|webgpu|svg|png|jpeg|webp|avif|image|canvas/.test(spec)) return "graphics";
  if (/webrtc|media|audio|speech|video/.test(spec)) return "graphics";
  if (/service-worker|appmanifest|storage|indexeddb/.test(spec)) return "pwa";
  if (/permissions|credential|webauthn|secure-contexts|referrer|content-security/.test(spec))
    return "security";
  if (/performance|resource-timing|requestidle/.test(spec)) return "performance";
  return "web-apis";
}

export interface TopicInput {
  group?: string[];
  spec?: string[];
}

export function topicForFeature(feature: TopicInput): string {
  const topGroup = feature.group?.[feature.group.length - 1];
  if (topGroup) {
    const mapped = topicForGroup(topGroup);
    if (!mapped) throw new Error(`Unmapped web-features group: ${topGroup}`);
    return mapped;
  }
  return topicFromSpec(feature.spec?.[0]);
}
