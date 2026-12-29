import { expect, test } from "vite-plus/test";
import openapiJson from "../app/data/openapi.json" with { type: "json" };
import {
  buildApiReference,
  refName,
  schemaAnchor,
  schemaType,
  type OpenApiDocument,
} from "../app/lib/openapi.ts";

const spec = openapiJson as unknown as OpenApiDocument;
const api = buildApiReference(spec);

function collectRefs(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const entry of value) collectRefs(entry, found);
  } else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.$ref === "string") found.push(record.$ref);
    for (const entry of Object.values(record)) collectRefs(entry, found);
  }
  return found;
}

test("API reference lists every Worker endpoint and its status codes", () => {
  expect(
    api.operations.map((operation) => `${operation.method.toUpperCase()} ${operation.path}`),
  ).toEqual([
    "GET /api/feed",
    "GET /api/features/{id}",
    "GET /api/health",
    "GET /api/meta",
    "GET /api/catalog",
    "GET /api/usage",
    "POST /api/waitlist",
    "GET /api/waitlist/config",
    "POST /api/waitlist/confirm",
    "POST /api/waitlist/unsubscribe",
  ]);

  const feed = api.operations.find((operation) => operation.id === "getFeed")!;
  expect(feed.parameters.map((parameter) => parameter.name)).toEqual([
    "q",
    "minCoverage",
    "region",
    "device",
    "features",
    "browsers",
    "cadence",
    "format",
  ]);
  expect(feed.responses.map((response) => response.status)).toEqual([
    "200",
    "304",
    "400",
    "405",
    "503",
  ]);

  const waitlist = api.operations.find((operation) => operation.id === "createWaitlistSignup")!;
  expect(waitlist.requestBody?.fields.map((field) => field.name)).toEqual([
    "email",
    "company",
    "consent",
    "turnstileToken",
  ]);
  expect(waitlist.responses.map((response) => response.status)).toEqual([
    "201",
    "400",
    "403",
    "405",
    "409",
    "413",
    "500",
    "502",
    "503",
  ]);
  const waitlistConfig = api.operations.find((operation) => operation.id === "getWaitlistConfig")!;
  expect(waitlistConfig.responses.map((response) => response.status)).toEqual(["200", "405"]);
  const confirm = api.operations.find((operation) => operation.id === "confirmWaitlistSignup")!;
  expect(confirm.requestBody?.fields.map((field) => field.name)).toEqual(["token"]);
  expect(confirm.responses.map((response) => response.status)).toEqual([
    "200",
    "400",
    "404",
    "405",
    "413",
    "500",
    "503",
  ]);
  const unsubscribe = api.operations.find(
    (operation) => operation.id === "unsubscribeWaitlistSignup",
  )!;
  expect(unsubscribe.parameters.map((parameter) => parameter.name)).toEqual(["token"]);
  expect(unsubscribe.responses.map((response) => response.status)).toEqual([
    "200",
    "400",
    "404",
    "405",
    "413",
    "500",
    "503",
  ]);
});

test("OpenAPI references resolve and schema anchors are unique", () => {
  const schemaNames = new Set(Object.keys(spec.components?.schemas ?? {}));
  const missing = collectRefs(spec)
    .map((ref) => refName(ref))
    .filter((name) => !schemaNames.has(name));
  expect(missing).toEqual([]);

  const anchors = api.schemas.map((schema) => schema.anchor);
  expect(new Set(anchors).size).toBe(anchors.length);
  expect(schemaAnchor("FeatureResponse")).toBe("schema-feature-response");
  expect(schemaType({ $ref: "#/components/schemas/JsonFeed" })).toBe("JsonFeed");
  expect(schemaType({ type: "array", items: { $ref: "#/components/schemas/FieldError" } })).toBe(
    "FieldError[]",
  );
  expect(schemaType({ type: ["string", "null"] })).toBe("string | null");
});
