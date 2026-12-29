import redirects from "./app/data/redirects.json" with { type: "json" };
import { redirectForPath } from "./app/lib/redirects.ts";

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "GET" || request.method === "HEAD") {
      const url = new URL(request.url);
      const target = redirectForPath(url.pathname, redirects as Record<string, string>);
      if (target) {
        return Response.redirect(new URL(`${target}${url.search}`, url), 301);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
