import {
  baselineShort,
  baselineText,
  supportRows,
  type CatalogFeature,
  type SiteCatalog,
} from "./catalog.ts";
import type { DocGroup, DocLike } from "./docs.ts";
import type { Topic } from "./topics.ts";

export interface AgentFallbackPackage {
  name: string;
  url: string;
  license: string;
  note: string;
}

export interface AgentFallback {
  strategy: string;
  packages?: AgentFallbackPackage[];
}

export interface AgentFeatureNote {
  reviewed?: string;
  related?: string[];
  fallbacks?: AgentFallback[];
  body?: string;
}

export interface AgentTopicIntro {
  title: string;
  description: string;
  body: string;
}

export function stripFrontmatter(source: string): string {
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
}

export function leadMarkdown(title: string, description?: string): string {
  const lines = [`# ${title}`];
  if (description) lines.push(``, `> ${description}`);
  return lines.join("\n");
}

function baselineDate(feature: CatalogFeature): string | undefined {
  if (feature.baseline.status === "widely") return feature.baseline.highDate;
  if (feature.baseline.status === "newly") return feature.baseline.lowDate;
  return undefined;
}

export function featureMarkdown(feature: CatalogFeature, note?: AgentFeatureNote): string {
  const blocks: string[] = [leadMarkdown(feature.name, feature.description)];
  const date = baselineDate(feature);
  blocks.push(`**Baseline:** ${baselineText(feature.baseline)}${date ? ` since ${date}` : ""}.`);
  if (feature.discouraged) {
    blocks.push("> **Discouraged.** Prefer a modern alternative when one exists.");
  }

  const rows = supportRows(feature)
    .map((row) => `| ${row.label} | ${row.version ?? "Not supported"} |`)
    .join("\n");
  blocks.push(
    `## Browser support\n\nFirst version with full support in each core browser.\n\n| Browser | Supported since |\n| --- | --- |\n${rows}`,
  );

  const fallbacks = note?.fallbacks ?? [];
  const fallbackLines: string[] = [];
  if (note?.reviewed) fallbackLines.push(`Reviewed ${note.reviewed}.`);
  if (fallbacks.length === 0) {
    fallbackLines.push("No reviewed fallback guidance yet.");
  }
  for (const fallback of fallbacks) {
    fallbackLines.push(`### ${fallback.strategy}`);
    const packages = fallback.packages ?? [];
    if (packages.length === 0) {
      fallbackLines.push("No maintained drop-in polyfill is listed. Use the approach above.");
    } else {
      fallbackLines.push(
        packages
          .map((item) => `- [${item.name}](${item.url}) (${item.license}): ${item.note}`)
          .join("\n"),
      );
    }
  }
  blocks.push(`## Fallback guidance\n\n${fallbackLines.join("\n\n")}`);

  if (note?.body?.trim()) blocks.push(note.body.trim());

  if (feature.spec.length > 0) {
    blocks.push(
      `## Specification and sources\n\n${feature.spec.map((link) => `- ${link}`).join("\n")}`,
    );
  }

  return `${blocks.join("\n\n")}\n`;
}

export function splitAliasMarkdown(id: string, features: CatalogFeature[]): string {
  const lines = features.map(
    (feature) =>
      `- [${feature.name}](/features/${encodeURIComponent(feature.id)}): ${baselineShort(feature.baseline)}. ${feature.description}`,
  );
  return `${leadMarkdown(
    `“${id}” was split into several features`,
    "Choose the feature you meant. The old ID no longer names a single feature.",
  )}\n\n${lines.join("\n")}\n`;
}

export function topicMarkdown(
  topic: Topic,
  intro: AgentTopicIntro,
  features: CatalogFeature[],
): string {
  const sorted = [...features].sort((left, right) => left.name.localeCompare(right.name));
  const lines = sorted.map(
    (feature) =>
      `- [${feature.name}](/features/${encodeURIComponent(feature.id)}): ${baselineShort(feature.baseline)}. ${feature.description}`,
  );
  const blocks = [leadMarkdown(intro.title, intro.description)];
  if (intro.body.trim()) blocks.push(intro.body.trim());
  blocks.push(
    `## Features in ${topic.title}\n\n${sorted.length} features, A to Z.\n\n${lines.join("\n")}`,
  );
  return `${blocks.join("\n\n")}\n`;
}

export function docsIndexMarkdown(groups: DocGroup<DocLike & { path: string }>[]): string {
  const sections = groups.map((group) => {
    const items = group.items
      .map((doc) => `- [${doc.title}](${doc.path}): ${doc.description}`)
      .join("\n");
    return `## ${group.title}\n\n${items}`;
  });
  return `${leadMarkdown(
    "ShipTarget docs",
    "What the words mean, how the math works and where the numbers come from. Written in plain language, with links deeper where it gets technical.",
  )}\n\n${sections.join("\n\n")}\n`;
}

export function topicsIndexMarkdown(topics: { topic: Topic; count: number }[]): string {
  const lines = topics.map(
    ({ topic, count }) =>
      `- [${topic.title}](/topics/${topic.id}): ${topic.description} (${count} ${count === 1 ? "feature" : "features"})`,
  );
  return `${leadMarkdown(
    "Web platform areas",
    "Start with the part of the platform you are working on. Every feature belongs to one area.",
  )}\n\n${lines.join("\n")}\n`;
}

export function featuresIndexMarkdown(
  catalog: SiteCatalog,
  topics: { topic: Topic; count: number; fallbacks: number }[],
): string {
  const lines = topics.map(
    ({ topic, count, fallbacks }) =>
      `- [${topic.title}](/topics/${topic.id}): ${topic.description} (${count} ${count === 1 ? "feature" : "features"}, ${fallbacks} with fallback guidance)`,
  );
  return `${leadMarkdown(
    "Web features, browser support and fallbacks",
    "Every feature in the current snapshot has a support page with browser support, Baseline status and fallback guidance.",
  )}\n\n## Browse by area\n\n${lines.join(
    "\n",
  )}\n\nEach feature page is available as markdown at \`/features/<id>.md\`, and [the sitemap](/sitemap.md) lists every page on the site. The snapshot is ${catalog.snapshot.hash.slice(0, 12)}.\n`;
}

export function fallbacksMarkdown(
  entries: {
    feature: CatalogFeature;
    fallbacks: AgentFallback[];
    reviewed?: string;
  }[],
): string {
  const blocks = [
    leadMarkdown(
      "Fallbacks and polyfills for web features",
      "Reviewed approaches for features that not every browser supports yet. Each entry links to the feature page for full browser support and guidance.",
    ),
    "> This is a static reference. ShipTarget does not test these packages or confirm that they cover every blocker. Read each package page before you use it.",
  ];
  for (const entry of entries) {
    const lines = [
      `## ${entry.feature.name}`,
      "",
      `[Browser support and full guidance](/features/${encodeURIComponent(entry.feature.id)})${entry.reviewed ? ` · Reviewed ${entry.reviewed}` : ""}`,
    ];
    for (const fallback of entry.fallbacks) {
      lines.push("", `### ${fallback.strategy}`);
      const packages = fallback.packages ?? [];
      if (packages.length === 0) {
        lines.push("", "No maintained drop-in polyfill is listed. Use the approach above.");
      } else {
        lines.push(
          "",
          packages
            .map((item) => `- [${item.name}](${item.url}) (${item.license}): ${item.note}`)
            .join("\n"),
        );
      }
    }
    blocks.push(lines.join("\n"));
  }
  return `${blocks.join("\n\n")}\n`;
}
