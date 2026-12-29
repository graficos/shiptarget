import { defineCollection, defineContentConfig, z } from "@nuxt/content";

const fallbackPackage = z.object({
  name: z.string(),
  url: z.string().url(),
  license: z.string(),
  note: z.string(),
});

const fallback = z.object({
  strategy: z.string(),
  packages: z.array(fallbackPackage).default([]),
});

// Typed as object so declaration emit does not depend on c12's internal config types.
const config: object = defineContentConfig({
  collections: {
    docs: defineCollection({
      type: "page",
      source: "docs/**/*.md",
      schema: z.object({
        title: z.string(),
        description: z.string(),
        section: z.string(),
        order: z.number(),
      }),
    }),
    topics: defineCollection({
      type: "page",
      source: "topics/**/*.md",
      schema: z.object({
        title: z.string(),
        description: z.string(),
      }),
    }),
    features: defineCollection({
      type: "page",
      source: "features/**/*.md",
      schema: z.object({
        featureId: z.string(),
        reviewed: z.string().optional(),
        related: z.array(z.string()).default([]),
        fallbacks: z.array(fallback).default([]),
      }),
    }),
  },
});

export default config;
