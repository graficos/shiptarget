export interface OpenApiSchema {
  $ref?: string;
  type?: string | string[];
  format?: string;
  description?: string;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  additionalProperties?: boolean | OpenApiSchema;
  items?: OpenApiSchema;
  enum?: unknown[];
  const?: unknown;
  oneOf?: OpenApiSchema[];
  anyOf?: OpenApiSchema[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  maxLength?: number;
}

export interface OpenApiHeader {
  description?: string;
  schema?: OpenApiSchema;
}

export interface OpenApiMediaType {
  schema?: OpenApiSchema;
}

export interface OpenApiResponse {
  description?: string;
  headers?: Record<string, OpenApiHeader>;
  content?: Record<string, OpenApiMediaType>;
}

export interface OpenApiParameter {
  name: string;
  in: string;
  required?: boolean;
  description?: string;
  schema?: OpenApiSchema;
}

export interface OpenApiRequestBody {
  required?: boolean;
  description?: string;
  content?: Record<string, OpenApiMediaType>;
}

export interface OpenApiOperation {
  operationId?: string;
  tags?: string[];
  summary?: string;
  description?: string;
  parameters?: OpenApiParameter[];
  requestBody?: OpenApiRequestBody;
  responses?: Record<string, OpenApiResponse>;
}

export interface OpenApiTag {
  name: string;
  description?: string;
}

export interface OpenApiDocument {
  openapi: string;
  info: { title: string; version: string; description?: string };
  servers?: Array<{ url: string; description?: string }>;
  tags?: OpenApiTag[];
  paths: Record<string, Record<string, OpenApiOperation>>;
  components?: { schemas?: Record<string, OpenApiSchema> };
}

export interface ApiFieldView {
  name: string;
  type: string;
  ref?: string;
  required: boolean;
  description?: string;
}

export interface ApiMediaView {
  mediaType: string;
  type: string;
  ref?: string;
  description?: string;
}

export interface ApiParameterView {
  name: string;
  location: string;
  type: string;
  required: boolean;
  default?: string;
  description?: string;
}

export interface ApiHeaderView {
  name: string;
  description?: string;
}

export interface ApiResponseView {
  status: string;
  description: string;
  headers: ApiHeaderView[];
  bodies: ApiMediaView[];
}

export interface ApiRequestBodyView {
  required: boolean;
  description?: string;
  bodies: ApiMediaView[];
  fields: ApiFieldView[];
}

export interface ApiOperationView {
  id: string;
  method: string;
  path: string;
  anchor: string;
  tag: string;
  summary: string;
  description: string;
  parameters: ApiParameterView[];
  requestBody?: ApiRequestBodyView;
  responses: ApiResponseView[];
}

export interface ApiTagView {
  name: string;
  description: string;
  anchor: string;
  operations: ApiOperationView[];
}

export interface ApiSchemaView {
  name: string;
  anchor: string;
  description?: string;
  type: string;
  ref?: string;
  fields: ApiFieldView[];
  mapValues?: { type: string; ref?: string };
}

export interface ApiReferenceView {
  tags: ApiTagView[];
  operations: ApiOperationView[];
  schemas: ApiSchemaView[];
}

const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "options", "head"] as const;

function slug(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function refName(ref: string): string {
  const name = ref.split("/").pop() ?? ref;
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

export function schemaAnchor(name: string): string {
  return `schema-${slug(name)}`;
}

export function operationAnchor(
  operationId: string | undefined,
  method: string,
  path: string,
): string {
  return slug(operationId ?? `${method} ${path}`);
}

export function tagAnchor(name: string): string {
  return `tag-${slug(name)}`;
}

export function schemaType(schema: OpenApiSchema | undefined): string {
  if (!schema) return "unknown";
  if (schema.$ref) return refName(schema.$ref);
  if (schema.oneOf) return schema.oneOf.map((entry) => schemaType(entry)).join(" | ");
  if (schema.anyOf) return schema.anyOf.map((entry) => schemaType(entry)).join(" | ");
  if (schema.const !== undefined) return JSON.stringify(schema.const);
  if (schema.enum) {
    return schema.enum
      .map((value) => (typeof value === "string" ? value : JSON.stringify(value)))
      .join(" | ");
  }
  if (Array.isArray(schema.type)) return schema.type.join(" | ");
  if (schema.type === "array") return `${schemaType(schema.items)}[]`;
  if (schema.type === "object" || (schema.type === undefined && schema.properties)) {
    if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
      return `Record<string, ${schemaType(schema.additionalProperties)}>`;
    }
    return "object";
  }
  return schema.type ?? "unknown";
}

export function schemaRefName(schema: OpenApiSchema | undefined): string | undefined {
  if (!schema) return undefined;
  if (schema.$ref) return refName(schema.$ref);
  if (schema.type === "array") return schemaRefName(schema.items);
  if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
    return schemaRefName(schema.additionalProperties);
  }
  return undefined;
}

function resolveSchema(
  doc: OpenApiDocument,
  schema: OpenApiSchema | undefined,
): OpenApiSchema | undefined {
  if (!schema?.$ref) return schema;
  const name = refName(schema.$ref);
  return doc.components?.schemas?.[name];
}

function schemaFields(doc: OpenApiDocument, schema: OpenApiSchema | undefined): ApiFieldView[] {
  const resolved = resolveSchema(doc, schema);
  if (!resolved?.properties) return [];
  const required = new Set(resolved.required ?? []);
  return Object.entries(resolved.properties).map(([name, property]) => {
    const target = resolveSchema(doc, property);
    const ref = schemaRefName(property);
    const description = property.description ?? target?.description;
    return {
      name,
      type: schemaType(property),
      ...(ref ? { ref } : {}),
      required: required.has(name),
      ...(description ? { description } : {}),
    };
  });
}

function mediaView(mediaType: string, media: OpenApiMediaType | undefined): ApiMediaView {
  const schema = media?.schema;
  const ref = schemaRefName(schema);
  return {
    mediaType,
    type: schemaType(schema),
    ...(ref ? { ref } : {}),
    ...(schema?.description ? { description: schema.description } : {}),
  };
}

function defaultValue(schema: OpenApiSchema | undefined): string | undefined {
  if (!schema || schema.default === undefined) return undefined;
  return typeof schema.default === "string" ? schema.default : JSON.stringify(schema.default);
}

function requestBodyView(doc: OpenApiDocument, body: OpenApiRequestBody): ApiRequestBodyView {
  const content = Object.entries(body.content ?? {});
  const firstSchema = content[0]?.[1]?.schema;
  return {
    required: body.required === true,
    ...(body.description ? { description: body.description } : {}),
    bodies: content.map(([mediaType, media]) => mediaView(mediaType, media)),
    fields: schemaFields(doc, firstSchema),
  };
}

export function buildApiReference(doc: OpenApiDocument): ApiReferenceView {
  const operations: ApiOperationView[] = [];
  for (const [path, pathItem] of Object.entries(doc.paths)) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method];
      if (!operation) continue;
      const id = operation.operationId ?? `${method}-${slug(path)}`;
      const responses: ApiResponseView[] = Object.entries(operation.responses ?? {}).map(
        ([status, response]) => ({
          status,
          description: response.description ?? "",
          headers: Object.entries(response.headers ?? {}).map(([name, header]) => ({
            name,
            ...(header.description ? { description: header.description } : {}),
          })),
          bodies: Object.entries(response.content ?? {}).map(([mediaType, media]) =>
            mediaView(mediaType, media),
          ),
        }),
      );
      operations.push({
        id,
        method,
        path,
        anchor: operationAnchor(operation.operationId, method, path),
        tag: operation.tags?.[0] ?? "Other",
        summary: operation.summary ?? "",
        description: operation.description ?? "",
        parameters: (operation.parameters ?? []).map((parameter) => {
          const fallback = defaultValue(parameter.schema);
          return {
            name: parameter.name,
            location: parameter.in,
            type: schemaType(parameter.schema),
            required: parameter.required === true,
            ...(fallback !== undefined ? { default: fallback } : {}),
            ...(parameter.description ? { description: parameter.description } : {}),
          };
        }),
        ...(operation.requestBody
          ? { requestBody: requestBodyView(doc, operation.requestBody) }
          : {}),
        responses,
      });
    }
  }

  const tagNames: string[] = [];
  for (const tag of doc.tags ?? []) tagNames.push(tag.name);
  for (const operation of operations) {
    if (!tagNames.includes(operation.tag)) tagNames.push(operation.tag);
  }
  const tags: ApiTagView[] = tagNames.map((name) => ({
    name,
    description: doc.tags?.find((tag) => tag.name === name)?.description ?? "",
    anchor: tagAnchor(name),
    operations: operations.filter((operation) => operation.tag === name),
  }));

  const schemas: ApiSchemaView[] = Object.entries(doc.components?.schemas ?? {})
    .map(([name, schema]) => {
      const ref = schemaRefName(schema);
      const additional = schema.additionalProperties;
      const mapValues =
        additional && typeof additional === "object"
          ? {
              type: schemaType(additional),
              ...(schemaRefName(additional) ? { ref: schemaRefName(additional) } : {}),
            }
          : undefined;
      return {
        name,
        anchor: schemaAnchor(name),
        ...(schema.description ? { description: schema.description } : {}),
        type: schemaType(schema),
        ...(ref ? { ref } : {}),
        fields: schemaFields(doc, schema),
        ...(mapValues ? { mapValues } : {}),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  return { tags, operations, schemas };
}
