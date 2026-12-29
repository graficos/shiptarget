import { isMarkdownPage, normalizePathname, rawPathForPage } from "../lib/agent.ts";
import { absoluteUrl } from "../lib/seo.ts";

export default defineNuxtPlugin(() => {
  const route = useRoute();
  useHead(() => {
    const path = normalizePathname(route.path);
    if (!isMarkdownPage(path)) return {};
    return {
      link: [
        {
          rel: "alternate",
          type: "text/markdown",
          title: "Markdown version of this page",
          href: absoluteUrl(rawPathForPage(path)),
        },
      ],
    };
  });
});
