import { queryCollection } from "@nuxt/content/server";
import { useStorage } from "nitropack/runtime";
import type { AgentContentSource, AgentListEntry, AgentPage } from "nuxt-agent-discovery";
import { featurePath, findFeature, type SiteCatalog } from "../../app/lib/catalog.ts";
import {
  docsIndexMarkdown,
  fallbacksMarkdown,
  featureMarkdown,
  featuresIndexMarkdown,
  leadMarkdown,
  splitAliasMarkdown,
  stripFrontmatter,
  topicMarkdown,
  topicsIndexMarkdown,
  type AgentFallback,
  type AgentFeatureNote,
} from "../../app/lib/agent-markdown.ts";
import { groupDocs, sortDocs } from "../../app/lib/docs.ts";
import { allTopics, isTopic, topicById } from "../../app/lib/topics.ts";
import catalogJson from "../../app/data/catalog.json" with { type: "json" };

const catalog = catalogJson as unknown as SiteCatalog;

type AgentRequestEvent = Parameters<AgentContentSource["get"]>[1];

interface DocRecord {
  path: string;
  title: string;
  description: string;
  section: string;
  order: number;
}

interface TopicRecord {
  path: string;
  title: string;
  description: string;
}

interface FeatureNoteRecord {
  path: string;
  featureId: string;
  reviewed?: string;
  related?: string[];
  fallbacks?: AgentFallback[];
}

async function queryAll<T>(event: AgentRequestEvent, collection: string): Promise<T[]> {
  return (await queryCollection(event as never, collection as never).all()) as unknown as T[];
}

async function queryOne<T>(
  event: AgentRequestEvent,
  collection: string,
  path: string,
): Promise<T | null> {
  return (await queryCollection(event as never, collection as never)
    .path(path)
    .first()) as unknown as T | null;
}

async function readContentFile(path: string): Promise<string | null> {
  const value = await useStorage("assets:content").getItem<string>(path);
  return typeof value === "string" ? value : null;
}

async function docsPages(event: AgentRequestEvent): Promise<DocRecord[]> {
  return sortDocs(await queryAll<DocRecord>(event, "docs"));
}

async function docPage(event: AgentRequestEvent, slug: string): Promise<AgentPage | null> {
  const path = `/docs/${slug}`;
  const doc = await queryOne<DocRecord>(event, "docs", path);
  if (!doc) return null;
  const body = stripFrontmatter((await readContentFile(`docs/${slug}.md`)) ?? "");
  return {
    title: doc.title,
    description: doc.description,
    markdown: `${leadMarkdown(doc.title, doc.description)}${body ? `\n\n${body}` : ""}\n`,
  };
}

async function docsIndexPage(event: AgentRequestEvent): Promise<AgentPage> {
  const docs = await docsPages(event);
  const groups = groupDocs(docs);
  return {
    title: "ShipTarget docs",
    description: "What the words mean, how the math works and where the numbers come from.",
    markdown: docsIndexMarkdown(groups),
  };
}

async function topicPage(event: AgentRequestEvent, id: string): Promise<AgentPage | null> {
  if (!isTopic(id)) return null;
  const intro = await queryOne<TopicRecord>(event, "topics", `/topics/${id}`);
  if (!intro) return null;
  const body = stripFrontmatter((await readContentFile(`topics/${id}.md`)) ?? "");
  const features = catalog.features.filter((feature) => feature.topic === id);
  return {
    title: intro.title,
    description: intro.description,
    markdown: topicMarkdown(
      topicById(id),
      { title: intro.title, description: intro.description, body },
      features,
    ),
  };
}

async function featureNote(event: AgentRequestEvent, id: string): Promise<AgentFeatureNote | null> {
  const raw = await readContentFile(`features/${id}.md`);
  if (raw === null) return null;
  const record = await queryOne<FeatureNoteRecord>(event, "features", `/features/${id}`);
  return {
    reviewed: record?.reviewed,
    related: record?.related,
    fallbacks: record?.fallbacks,
    body: stripFrontmatter(raw),
  };
}

async function featurePage(event: AgentRequestEvent, id: string): Promise<AgentPage | null> {
  const feature = findFeature(catalog, id);
  if (feature) {
    const note = (await featureNote(event, feature.id)) ?? undefined;
    return {
      title: feature.name,
      description: feature.description,
      markdown: featureMarkdown(feature, note),
    };
  }
  const alias = catalog.aliases[id];
  if (alias?.kind === "split") {
    const targets = alias.targets
      .map((target) => findFeature(catalog, target))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    return {
      title: `“${id}” was split into several features`,
      description: "Choose the feature you meant. The old ID no longer names a single feature.",
      markdown: splitAliasMarkdown(id, targets),
    };
  }
  return null;
}

async function featuresIndexPage(event: AgentRequestEvent): Promise<AgentPage> {
  const notes = await queryAll<FeatureNoteRecord>(event, "features");
  const fallbackIds = new Set(
    notes.filter((note) => note.fallbacks?.length).map((note) => note.featureId),
  );
  const topics = allTopics().map((topic) => {
    const features = catalog.features.filter((feature) => feature.topic === topic.id);
    return {
      topic,
      count: features.length,
      fallbacks: features.filter((feature) => fallbackIds.has(feature.id)).length,
    };
  });
  return {
    title: "Web features, browser support and fallbacks",
    description:
      "Every feature in the current snapshot has a support page with browser support and fallback guidance.",
    markdown: featuresIndexMarkdown(catalog, topics),
  };
}

async function topicsIndexPage(): Promise<AgentPage> {
  const topics = allTopics().map((topic) => ({
    topic,
    count: catalog.features.filter((feature) => feature.topic === topic.id).length,
  }));
  return {
    title: "Web platform areas",
    description:
      "Browse web features by area, from CSS and HTML to graphics, performance and security.",
    markdown: topicsIndexMarkdown(topics),
  };
}

async function fallbacksPage(event: AgentRequestEvent): Promise<AgentPage> {
  const notes = await queryAll<FeatureNoteRecord>(event, "features");
  const entries = notes
    .filter((note) => (note.fallbacks?.length ?? 0) > 0)
    .map((note) => ({ note, feature: findFeature(catalog, note.featureId) }))
    .filter(
      (entry): entry is { note: FeatureNoteRecord; feature: NonNullable<typeof entry.feature> } =>
        Boolean(entry.feature),
    )
    .sort((left, right) => left.feature.name.localeCompare(right.feature.name))
    .map(({ note, feature }) => ({
      feature,
      fallbacks: note.fallbacks ?? [],
      reviewed: note.reviewed,
    }));
  return {
    title: "Fallbacks and polyfills for web features",
    description:
      "Reviewed fallback approaches and polyfill packages for web platform features, with caveats and licence notes.",
    markdown: fallbacksMarkdown(entries),
  };
}

const docEntries = async (event: AgentRequestEvent): Promise<AgentListEntry[]> => [
  {
    route: "/docs",
    title: "ShipTarget docs",
    description: "Overview of the ShipTarget documentation.",
    section: "Docs",
  },
  ...(await docsPages(event)).map((doc): AgentListEntry => ({
    route: doc.path,
    title: doc.title,
    description: doc.description,
    section: "Docs",
  })),
];

const topicEntries = (): AgentListEntry[] => [
  {
    route: "/topics",
    title: "Web platform areas",
    description: "Browse web features by area.",
    section: "Areas",
  },
  ...allTopics().map((topic): AgentListEntry => ({
    route: `/topics/${topic.id}`,
    title: topic.title,
    description: topic.description,
    section: "Areas",
  })),
];

const featureEntries = (): AgentListEntry[] => [
  {
    route: "/features",
    title: "Web features, browser support and fallbacks",
    description: "Browse all features by area and Baseline status.",
    section: "Features",
  },
  ...catalog.features
    .map((feature): AgentListEntry => ({
      route: featurePath(feature.id),
      title: feature.name,
      description: feature.description,
      section: "Features",
    }))
    .sort((left, right) => (left.title ?? "").localeCompare(right.title ?? "")),
];

const pageEntries = (): AgentListEntry[] => [
  {
    route: "/fallbacks",
    title: "Fallbacks and polyfills for web features",
    description: "Reviewed fallback approaches and polyfill packages for web platform features.",
    section: "Reference",
  },
];

const source: AgentContentSource = {
  async list(selector, event) {
    if (selector) {
      const collection = selector.contentCollection;
      if (collection === "docs") return docEntries(event);
      if (collection === "topics") return topicEntries();
      if (collection === "features") return featureEntries();
      if (collection === "pages") return pageEntries();
      return null;
    }
    return [
      {
        route: "/",
        title: "ShipTarget home",
        description:
          "Check a web feature against your Browserslist target. See which browsers block it, get notified when that changes, and find a fallback until then.",
        section: "Overview",
      },
      ...(await docEntries(event)),
      ...topicEntries(),
      ...featureEntries(),
      ...pageEntries(),
    ];
  },

  async get(route, event) {
    const path = route === "/index" ? "/" : route;
    if (path === "/") return null;
    if (path === "/docs") return await docsIndexPage(event);
    if (path.startsWith("/docs/")) return await docPage(event, path.slice("/docs/".length));
    if (path === "/topics") return await topicsIndexPage();
    if (path.startsWith("/topics/")) return await topicPage(event, path.slice("/topics/".length));
    if (path === "/features") return await featuresIndexPage(event);
    if (path.startsWith("/features/"))
      return await featurePage(event, path.slice("/features/".length));
    if (path === "/fallbacks") return await fallbacksPage(event);
    return null;
  },

  async sectionTitles() {
    return {
      "/docs": "Docs",
      "/features": "Features",
      "/topics": "Areas",
    };
  },
};

export default source;
